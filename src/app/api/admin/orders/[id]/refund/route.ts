import { NextRequest, NextResponse } from "next/server";
import { getClientIp, requireSuperAdmin } from "@/server/auth";
import { appendAudit, mutateDb } from "@/server/db";
import { debitRefundFromLedger } from "@/server/finance";

// STRICTLY SUPER_ADMIN (DUACE) ONLY — Refund order & revoke digital entitlements
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSuperAdmin(req);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const body = (await req.json().catch(() => ({}))) as { reason?: string };
  const reason = (body.reason || "Reembolso aprovado pelo Super Administrador DUACE").slice(0, 240);

  const outcome = await mutateDb(async (db) => {
    const order = db.orders.find((o) => o.id === id);
    if (!order) return { error: "Pedido não encontrado." as const, status: 404 };
    if (order.status === "REFUNDED") {
      return { error: "Pedido já reembolsado anteriormente." as const, status: 409 };
    }

    // Attempt real gateway refund if providerPaymentId & credentials exist
    let gatewayRefundNote = "Status atualizado internamente (sem pagamento externo liquidado).";
    if (order.status === "PAID" && order.providerPaymentId) {
      if (order.provider === "MERCADO_PAGO" && process.env.MERCADO_PAGO_ACCESS_TOKEN) {
        const res = await fetch(
          `https://api.mercadopago.com/v1/payments/${encodeURIComponent(order.providerPaymentId)}/refunds`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${process.env.MERCADO_PAGO_ACCESS_TOKEN}`,
              "Content-Type": "application/json",
            },
          }
        );
        if (!res.ok) {
          return {
            error: `Falha ao estornar no Mercado Pago (HTTP ${res.status}). Estorne manualmente antes de concluir.` as const,
            status: 502,
          };
        }
        gatewayRefundNote = "Estorno confirmado na API do Mercado Pago.";
      } else if (order.provider === "STRIPE" && process.env.STRIPE_SECRET_KEY) {
        const params = new URLSearchParams({ payment_intent: order.providerPaymentId });
        const res = await fetch("https://api.stripe.com/v1/refunds", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: params,
        });
        if (!res.ok) {
          return {
            error: `Falha ao estornar no Stripe (HTTP ${res.status}).` as const,
            status: 502,
          };
        }
        gatewayRefundNote = "Estorno confirmado na API do Stripe.";
      }
    }

    const now = new Date().toISOString();
    const wasPaid = order.status === "PAID";
    order.status = "REFUNDED";
    order.refundedAt = now;

    if (wasPaid) {
      debitRefundFromLedger(db, order, reason);
    }

    // Immediately revoke any plugin activation keys issued for this order
    for (const lic of db.pluginLicenses) {
      if (lic.orderId === order.id) {
        lic.status = "REVOKED";
      }
    }

    // Cancel linked booking / service request so slot is freed immediately
    if (order.relatedBookingId) {
      const bk = db.bookings.find((b) => b.id === order.relatedBookingId);
      if (bk) {
        bk.status = "CANCELLED";
        bk.updatedAt = now;
      }
    }
    if (order.relatedServiceId) {
      const svc = db.serviceRequests.find((s) => s.id === order.relatedServiceId);
      if (svc) {
        svc.status = "CANCELLED";
        svc.updatedAt = now;
      }
    }

    appendAudit(db, {
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      actorRole: auth.user.role,
      action: "ORDER_REFUNDED",
      entityType: "ORDER",
      entityId: order.id,
      details: `Pedido ${order.orderNumber} marcado como REFUNDED. Motivo: ${reason}. ${gatewayRefundNote}`,
      ip: getClientIp(req),
    });

    return { ok: true as const, order, gatewayRefundNote };
  });

  if ("error" in outcome) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  }

  return NextResponse.json(outcome);
}

