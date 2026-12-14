import { NextRequest, NextResponse } from "next/server";
import { getClientIp } from "@/server/auth";
import {
  finalizeOrderAsPaid,
  resolvePaymentGatewaySecrets,
  verifyMercadoPagoWebhookSignature,
} from "@/server/payments";

export async function POST(req: NextRequest) {
  const { mpToken: accessToken, mpWebhookSecret: webhookSecret } =
    await resolvePaymentGatewaySecrets();

  if (!accessToken || !webhookSecret) {
    return NextResponse.json(
      { error: "Mercado Pago webhook não configurado no servidor (MERCADO_PAGO_ACCESS_TOKEN / MERCADO_PAGO_WEBHOOK_SECRET)." },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json().catch(() => ({}))) as {
      type?: string;
      action?: string;
      data?: { id?: string | number };
    };

    const dataId =
      req.nextUrl.searchParams.get("data.id") ||
      (body.data?.id !== undefined ? String(body.data.id) : "");

    // Verify official Mercado Pago HMAC signature
    const sigOk = verifyMercadoPagoWebhookSignature(
      req.headers.get("x-signature"),
      req.headers.get("x-request-id"),
      dataId,
      webhookSecret
    );
    if (!sigOk) {
      return NextResponse.json({ error: "Assinatura Mercado Pago inválida." }, { status: 401 });
    }

    if (!dataId || (body.type && body.type !== "payment")) {
      return NextResponse.json({ received: true, ignored: true });
    }

    // Fetch authoritative payment state directly from Mercado Pago API (never trust webhook body alone)
    const mpRes = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(dataId)}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });

    if (!mpRes.ok) {
      return NextResponse.json(
        { error: `Falha ao consultar pagamento ${dataId} no Mercado Pago (HTTP ${mpRes.status}).` },
        { status: 502 }
      );
    }

    const payment = (await mpRes.json()) as {
      id?: string | number;
      status?: string;
      external_reference?: string;
    };

    if (payment.status !== "approved" || !payment.external_reference) {
      return NextResponse.json({
        received: true,
        paymentStatus: payment.status || "unknown",
        fulfilled: false,
      });
    }

    const outcome = await finalizeOrderAsPaid({
      orderId: payment.external_reference,
      provider: "MERCADO_PAGO",
      providerPaymentId: String(payment.id ?? dataId),
      ip: getClientIp(req),
    });

    if (!outcome.ok) {
      return NextResponse.json({ error: outcome.error }, { status: 404 });
    }

    return NextResponse.json({ received: true, fulfilled: true, alreadyPaid: Boolean(outcome.alreadyPaid) });
  } catch {
    return NextResponse.json({ error: "Erro interno no webhook Mercado Pago." }, { status: 500 });
  }
}

