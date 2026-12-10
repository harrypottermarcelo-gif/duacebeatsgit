import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getBeatPriceForTier,
  LicenseCode,
  STORE_BEATS_CATALOG,
  STORE_PLUGINS_CATALOG,
} from "@/data/store";
import { getClientIp, getCurrentSessionFromRequest } from "@/server/auth";
import { generateId } from "@/server/crypto";
import { appendAudit, DbOrder, mutateDb } from "@/server/db";
import {
  createMercadoPagoPreference,
  createStripeCheckoutSession,
  validateCouponForSubtotal,
} from "@/server/payments";

const cartItemSchema = z.object({
  type: z.enum(["BEAT", "PLUGIN", "DIGITAL"]),
  id: z.string().min(2),
  licenseCode: z.enum(["BASIC", "PREMIUM", "UNLIMITED", "EXCLUSIVE"]).optional(),
});

const checkoutSchema = z.object({
  existingOrderId: z.string().optional(),
  items: z.array(cartItemSchema).optional(),
  buyerName: z.string().trim().min(2).max(120),
  buyerEmail: z.string().trim().email().max(180),
  currency: z.enum(["BRL", "USD"]),
  provider: z.enum(["MERCADO_PAGO", "STRIPE"]),
  couponCode: z.string().trim().max(32).optional().default(""),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSessionFromRequest(req);
    const body = await req.json();
    const parsed = checkoutSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Verifique os dados do comprador e itens do checkout.", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { existingOrderId, items, buyerName, buyerEmail, currency, provider, couponCode } =
      parsed.data;

    // Mercado Pago operates in BRL; Stripe supports USD (and BRL internationally)
    if (provider === "MERCADO_PAGO" && currency !== "BRL") {
      return NextResponse.json(
        { error: "Mercado Pago (PIX e Cartão nacional) opera em BRL. Para USD utilize Stripe." },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();

    const orderOutcome = await mutateDb((db) => {
      // Case A: Checkout for an existing PENDING service or booking order
      if (existingOrderId) {
        const existing = db.orders.find((o) => o.id === existingOrderId);
        if (!existing) {
          return { error: "Pedido não encontrado." as const, status: 404 };
        }
        if (existing.status === "PAID") {
          return { error: "Este pedido já foi pago e confirmado." as const, status: 409 };
        }
        const subtotal = existing.subtotalAmount ?? existing.totalAmount;
        const couponRes = validateCouponForSubtotal(db, couponCode, subtotal, existing.currency);
        if (!couponRes.valid) {
          return { error: couponRes.message, status: 400 };
        }
        existing.buyerName = buyerName;
        existing.buyerEmail = buyerEmail.toLowerCase();
        existing.couponCode = couponRes.code;
        existing.discountAmount = couponRes.discountAmount;
        existing.totalAmount = Math.max(0, Math.round((subtotal - couponRes.discountAmount) * 100) / 100);
        existing.provider = provider;
        existing.paymentMethod =
          provider === "MERCADO_PAGO" ? "PIX / Cartão (Mercado Pago)" : `Card (${existing.currency} • Stripe)`;

        return { order: existing };
      }

      // Case B: New Store Cart Order — STRICTLY compute every price on the backend!
      if (!items || items.length === 0) {
        return { error: "Seu carrinho está vazio." as const, status: 400 };
      }

      const resolvedItems: DbOrder["items"] = [];
      for (const reqItem of items) {
        if (reqItem.type === "BEAT") {
          const beat = STORE_BEATS_CATALOG.find((b) => b.id === reqItem.id);
          if (!beat) return { error: `Beat ${reqItem.id} não encontrado.` as const, status: 404 };
          if (beat.isExclusiveSold) {
            return { error: `Beat "${beat.title}" já foi vendido com exclusividade.` as const, status: 409 };
          }
          const tierCode: LicenseCode = reqItem.licenseCode || "PREMIUM";
          const priceObj = getBeatPriceForTier(beat, tierCode, db.licenseTiers);
          const price = currency === "BRL" ? priceObj.brl : priceObj.usd;
          const tierMeta = db.licenseTiers.find((t) => t.code === tierCode);
          resolvedItems.push({
            productId: beat.id,
            title: beat.title,
            type: "BEAT",
            license: tierMeta?.namePt || tierCode,
            price,
          });
        } else if (reqItem.type === "PLUGIN") {
          const plugin = STORE_PLUGINS_CATALOG.find((p) => p.id === reqItem.id);
          if (!plugin) return { error: `Plugin ${reqItem.id} não encontrado.` as const, status: 404 };
          resolvedItems.push({
            productId: plugin.id,
            title: plugin.name,
            type: "PLUGIN",
            license: `Perpetual • ${plugin.maxActivations} devices`,
            price: currency === "BRL" ? plugin.priceBrl : plugin.priceUsd,
          });
        } else {
          const prod = db.products.find((p) => p.id === reqItem.id && p.published);
          if (!prod) return { error: `Produto digital ${reqItem.id} não disponível.` as const, status: 404 };
          const price =
            currency === "BRL"
              ? (prod.promoPriceBrl ?? prod.priceBrl)
              : (prod.promoPriceUsd ?? prod.priceUsd);
          resolvedItems.push({
            productId: prod.id,
            title: prod.title,
            type: prod.type,
            license: prod.licenseSummary || "Licença Digital DUACE",
            price,
          });
        }
      }

      const subtotal = resolvedItems.reduce((acc, i) => acc + i.price, 0);
      const couponRes = validateCouponForSubtotal(db, couponCode, subtotal, currency);
      if (!couponRes.valid) {
        return { error: couponRes.message, status: 400 };
      }

      const totalAmount = Math.max(0, Math.round((subtotal - couponRes.discountAmount) * 100) / 100);
      const orderId = generateId("ord");
      const orderNumber = `DUACE-${new Date().getFullYear()}-${String(db.orders.length + 1).padStart(4, "0")}`;

      const createdOrder: DbOrder = {
        id: orderId,
        orderNumber,
        userId: session?.user.id ?? null,
        buyerName,
        buyerEmail: buyerEmail.toLowerCase(),
        currency,
        subtotalAmount: subtotal,
        discountAmount: couponRes.discountAmount,
        couponCode: couponRes.code,
        totalAmount,
        status: "PENDING", // NEVER marked PAID before verified gateway webhook!
        paymentMethod:
          provider === "MERCADO_PAGO" ? "PIX / Cartão (Mercado Pago)" : `Card (${currency} • Stripe)`,
        provider,
        providerPaymentId: null,
        providerCheckoutUrl: null,
        relatedServiceId: null,
        relatedBookingId: null,
        items: resolvedItems,
        createdAt: now,
        paidAt: null,
      };

      db.orders.unshift(createdOrder);

      appendAudit(db, {
        actorId: session?.user.id ?? null,
        actorEmail: buyerEmail.toLowerCase(),
        actorRole: session?.user.role ?? "GUEST",
        action: "CHECKOUT_ORDER_CREATED",
        entityType: "ORDER",
        entityId: orderId,
        details: `Pedido ${orderNumber} criado como PENDING (${currency} ${totalAmount}, gateway=${provider}).`,
        ip: getClientIp(req),
      });

      return { order: createdOrder };
    });

    if ("error" in orderOutcome) {
      return NextResponse.json({ error: orderOutcome.error }, { status: orderOutcome.status });
    }

    const order = orderOutcome.order;
    const origin = req.nextUrl.origin;

    // Call real gateway API (never simulate payment approval!)
    const gatewayRes =
      provider === "MERCADO_PAGO"
        ? await createMercadoPagoPreference(order, origin)
        : await createStripeCheckoutSession(order, origin);

    if (!gatewayRes.configured) {
      return NextResponse.json(
        {
          ok: true,
          gatewayConfigured: false,
          order,
          requiredEnv: gatewayRes.requiredEnv,
          instructions: gatewayRes.instructions,
          message:
            "Pedido registrado como PENDENTE no banco. Nenhum download é liberado sem confirmação de pagamento via webhook oficial. Configure as chaves do gateway no .env.local para redirecionamento ao vivo.",
        },
        { status: 201 }
      );
    }

    if (!gatewayRes.ok) {
      return NextResponse.json(
        { error: `Erro no gateway ${provider}: ${gatewayRes.error}`, order },
        { status: 502 }
      );
    }

    // Store real checkoutUrl on the pending order
    await mutateDb((db) => {
      const target = db.orders.find((o) => o.id === order.id);
      if (target) target.providerCheckoutUrl = gatewayRes.checkoutUrl;
    });

    return NextResponse.json(
      {
        ok: true,
        gatewayConfigured: true,
        order,
        checkoutUrl: gatewayRes.checkoutUrl,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Erro ao iniciar checkout." }, { status: 500 });
  }
}
