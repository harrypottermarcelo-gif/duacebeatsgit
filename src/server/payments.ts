import crypto from "node:crypto";
import { decryptSecret, generateId } from "@/server/crypto";
import { appendAudit, DbOrder, DuaceDatabase, mutateDb, readDb } from "@/server/db";
import { creditOrderToLedger } from "@/server/finance";
import { syncBookingToGoogleCalendar } from "@/server/google-calendar";
import { STORE_PLUGINS_CATALOG } from "@/data/store";

export interface GatewayStatus {
  mercadoPagoConfigured: boolean;
  stripeConfigured: boolean;
  googleCalendarConfigured: boolean;
  resendConfigured: boolean;
}

function safeDecrypt(enc: string | null | undefined): string | null {
  if (!enc) return null;
  try {
    return decryptSecret(enc);
  } catch {
    return null;
  }
}

export async function resolvePaymentGatewaySecrets() {
  const db = await readDb();
  const gw = db.paymentGateways;

  const mpToken =
    process.env.MERCADO_PAGO_ACCESS_TOKEN ||
    (gw?.mercadoPago.enabled ? safeDecrypt(gw.mercadoPago.encryptedAccessToken) : null);
  const mpWebhookSecret =
    process.env.MERCADO_PAGO_WEBHOOK_SECRET ||
    (gw?.mercadoPago.enabled ? safeDecrypt(gw.mercadoPago.encryptedWebhookSecret) : null);

  const stripeKey =
    process.env.STRIPE_SECRET_KEY ||
    (gw?.stripe.enabled ? safeDecrypt(gw.stripe.encryptedSecretKey) : null);
  const stripeWebhookSecret =
    process.env.STRIPE_WEBHOOK_SECRET ||
    (gw?.stripe.enabled ? safeDecrypt(gw.stripe.encryptedWebhookSecret) : null);

  const cryptoKey =
    process.env.CRYPTO_PAYOUT_API_KEY ||
    process.env.NOWPAYMENTS_API_KEY ||
    (gw?.crypto.enabled ? safeDecrypt(gw.crypto.encryptedApiKey) : null);

  return {
    mpToken,
    mpWebhookSecret,
    stripeKey,
    stripeWebhookSecret,
    cryptoKey,
    cryptoWalletAddress: gw?.crypto.enabled ? gw.crypto.walletAddress : "",
  };
}

export function getIntegrationsStatus(): GatewayStatus {
  return {
    mercadoPagoConfigured: Boolean(process.env.MERCADO_PAGO_ACCESS_TOKEN),
    stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
    googleCalendarConfigured: Boolean(
      process.env.GOOGLE_CALENDAR_ID &&
        process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL &&
        process.env.GOOGLE_PRIVATE_KEY
    ),
    resendConfigured: Boolean(process.env.RESEND_API_KEY),
  };
}

export function validateCouponForSubtotal(
  db: DuaceDatabase,
  rawCode: string | null | undefined,
  subtotal: number,
  currency: "BRL" | "USD"
): {
  valid: boolean;
  code: string | null;
  discountAmount: number;
  message: string;
} {
  const code = (rawCode || "").trim().toUpperCase();
  if (!code) {
    return { valid: true, code: null, discountAmount: 0, message: "" };
  }

  const coupon = db.coupons.find((c) => c.code === code);
  if (!coupon || !coupon.active) {
    return { valid: false, code: null, discountAmount: 0, message: "Cupom inválido ou inativo." };
  }

  if (coupon.maxUses !== null && coupon.usageCount >= coupon.maxUses) {
    return { valid: false, code: null, discountAmount: 0, message: "Cupom atingiu o limite de usos." };
  }

  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
    return { valid: false, code: null, discountAmount: 0, message: "Cupom expirado." };
  }

  let discount = 0;
  if (coupon.discountType === "PERCENT") {
    discount = Math.round(((subtotal * coupon.discountValue) / 100) * 100) / 100;
  } else if (coupon.discountType === "FIXED_BRL") {
    if (currency !== "BRL") {
      return {
        valid: false,
        code: null,
        discountAmount: 0,
        message: "Este cupom de valor fixo é válido apenas para pedidos em BRL.",
      };
    }
    discount = Math.min(subtotal, coupon.discountValue);
  }

  discount = Math.max(0, Math.min(subtotal, discount));
  return {
    valid: true,
    code: coupon.code,
    discountAmount: discount,
    message: `Cupom ${coupon.code} aplicado!`,
  };
}

function generatePluginLicenseKey(): string {
  const seg = () => crypto.randomBytes(2).toString("hex").toUpperCase();
  return `DUACE-${seg()}-${seg()}-${seg()}`;
}

export async function createMercadoPagoPreference(
  order: DbOrder,
  origin: string
): Promise<
  | { configured: false; requiredEnv: string[]; instructions: string }
  | { configured: true; ok: true; checkoutUrl: string; preferenceId: string }
  | { configured: true; ok: false; error: string }
> {
  const { mpToken: token } = await resolvePaymentGatewaySecrets();
  if (!token) {
    return {
      configured: false,
      requiredEnv: ["MERCADO_PAGO_ACCESS_TOKEN", "MERCADO_PAGO_WEBHOOK_SECRET"],
      instructions:
        "Configure MERCADO_PAGO_ACCESS_TOKEN e MERCADO_PAGO_WEBHOOK_SECRET no .env.local e cadastre o webhook POST /api/webhooks/mercadopago no painel Mercado Pago Developers para habilitar PIX e Cartão ao vivo.",
    };
  }

  try {
    const res = await fetch("https://api.mercadopago.com/checkout/preferences", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        external_reference: order.id,
        payer: {
          name: order.buyerName,
          email: order.buyerEmail,
        },
        items: [
          {
            id: order.orderNumber,
            title:
              order.items.length === 1
                ? order.items[0].title
                : `DUACE Order ${order.orderNumber} (${order.items.length} itens)`,
            quantity: 1,
            currency_id: "BRL",
            unit_price: Number(order.totalAmount.toFixed(2)),
          },
        ],
        back_urls: {
          success: `${origin}/checkout?order=${order.id}&status=success`,
          pending: `${origin}/checkout?order=${order.id}&status=pending`,
          failure: `${origin}/checkout?order=${order.id}&status=failure`,
        },
        auto_return: "approved",
        notification_url: `${origin}/api/webhooks/mercadopago`,
      }),
    });

    const data = (await res.json()) as {
      id?: string;
      init_point?: string;
      sandbox_init_point?: string;
      message?: string;
    };

    if (!res.ok || !data.id || !(data.init_point || data.sandbox_init_point)) {
      return {
        configured: true,
        ok: false,
        error: data.message || `Mercado Pago HTTP ${res.status}`,
      };
    }

    return {
      configured: true,
      ok: true,
      preferenceId: data.id,
      checkoutUrl: data.init_point || data.sandbox_init_point!,
    };
  } catch (err) {
    return {
      configured: true,
      ok: false,
      error: err instanceof Error ? err.message : "Erro ao conectar ao Mercado Pago.",
    };
  }
}

export async function createStripeCheckoutSession(
  order: DbOrder,
  origin: string
): Promise<
  | { configured: false; requiredEnv: string[]; instructions: string }
  | { configured: true; ok: true; checkoutUrl: string; sessionId: string }
  | { configured: true; ok: false; error: string }
> {
  const { stripeKey: key } = await resolvePaymentGatewaySecrets();
  if (!key) {
    return {
      configured: false,
      requiredEnv: ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET"],
      instructions:
        "Configure STRIPE_SECRET_KEY e STRIPE_WEBHOOK_SECRET no .env.local e registre o endpoint POST /api/webhooks/stripe no Stripe Dashboard para ativar pagamentos internacionais em USD/BRL.",
    };
  }

  try {
    const params = new URLSearchParams();
    params.set("mode", "payment");
    params.set("client_reference_id", order.id);
    params.set("customer_email", order.buyerEmail);
    params.set("success_url", `${origin}/checkout?order=${order.id}&status=success`);
    params.set("cancel_url", `${origin}/checkout?order=${order.id}&status=cancelled`);
    params.set("metadata[orderId]", order.id);
    params.set("metadata[orderNumber]", order.orderNumber);
    params.set("line_items[0][quantity]", "1");
    params.set("line_items[0][price_data][currency]", order.currency.toLowerCase());
    params.set(
      "line_items[0][price_data][unit_amount]",
      String(Math.round(order.totalAmount * 100))
    );
    params.set(
      "line_items[0][price_data][product_data][name]",
      order.items.length === 1
        ? `${order.items[0].title} — ${order.items[0].license}`
        : `DUACE Order ${order.orderNumber} (${order.items.length} items)`
    );

    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params,
    });

    const data = (await res.json()) as {
      id?: string;
      url?: string;
      error?: { message?: string };
    };

    if (!res.ok || !data.id || !data.url) {
      return {
        configured: true,
        ok: false,
        error: data.error?.message || `Stripe HTTP ${res.status}`,
      };
    }

    return {
      configured: true,
      ok: true,
      sessionId: data.id,
      checkoutUrl: data.url,
    };
  } catch (err) {
    return {
      configured: true,
      ok: false,
      error: err instanceof Error ? err.message : "Erro ao conectar ao Stripe.",
    };
  }
}

export function verifyStripeWebhookSignature(
  rawBody: string,
  sigHeader: string | null,
  webhookSecret: string
): boolean {
  if (!sigHeader) return false;
  const parts = Object.fromEntries(
    sigHeader.split(",").map((kv) => {
      const [k, v] = kv.split("=");
      return [k?.trim(), v?.trim()];
    })
  );
  const timestamp = parts["t"];
  const v1 = parts["v1"];
  if (!timestamp || !v1) return false;

  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(`${timestamp}.${rawBody}`, "utf8")
    .digest("hex");

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(v1, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifyMercadoPagoWebhookSignature(
  xSignature: string | null,
  xRequestId: string | null,
  dataId: string,
  secret: string
): boolean {
  if (!xSignature || !xRequestId || !dataId) return false;
  const parts = Object.fromEntries(
    xSignature.split(",").map((kv) => {
      const [k, v] = kv.split("=");
      return [k?.trim(), v?.trim()];
    })
  );
  const ts = parts["ts"];
  const v1 = parts["v1"];
  if (!ts || !v1) return false;

  const manifest = `id:${dataId};request-id:${xRequestId};ts:${ts};`;
  const expected = crypto.createHmac("sha256", secret).update(manifest, "utf8").digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(v1, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Transactional fulfillment executed ONLY after a verified payment webhook.
 * Unlocks digital downloads, issues plugin license keys, confirms bookings & service orders.
 */
export async function finalizeOrderAsPaid(params: {
  orderId: string;
  provider: "MERCADO_PAGO" | "STRIPE";
  providerPaymentId: string;
  ip: string;
}): Promise<{ ok: boolean; alreadyPaid?: boolean; error?: string }> {
  let bookingToSyncId: string | null = null;

  const outcome = await mutateDb((db) => {
    const order = db.orders.find((o) => o.id === params.orderId);
    if (!order) return { ok: false, error: "Pedido não encontrado." };
    if (order.status === "PAID") return { ok: true, alreadyPaid: true };

    const now = new Date().toISOString();
    order.status = "PAID";
    order.paidAt = now;
    order.provider = params.provider;
    order.providerPaymentId = params.providerPaymentId;

    // Automatically credit verified order revenue into Super Admin wallet ledger
    creditOrderToLedger(db, order);

    // Increment coupon usage
    if (order.couponCode) {
      const c = db.coupons.find((cp) => cp.code === order.couponCode);
      if (c) c.usageCount += 1;
    }

    // Increment product sales + issue real plugin activation keys
    for (const item of order.items) {
      const prod = db.products.find((p) => p.id === item.productId);
      if (prod) {
        prod.salesCount += 1;
      }
      if (item.type === "PLUGIN") {
        const staticPlugin = STORE_PLUGINS_CATALOG.find(
          (sp) => sp.id === item.productId || sp.slug === item.productId
        );
        db.pluginLicenses.unshift({
          id: generateId("lic"),
          licenseKey: generatePluginLicenseKey(),
          orderId: order.id,
          userId: order.userId,
          buyerEmail: order.buyerEmail,
          pluginId: item.productId,
          pluginSlug: staticPlugin?.slug || item.productId,
          pluginName: item.title,
          maxActivations: staticPlugin?.maxActivations ?? 3,
          activatedDevices: [],
          status: "ACTIVE",
          createdAt: now,
        });
      }
    }

    // Confirm linked Mix & Master service request
    if (order.relatedServiceId) {
      const svc = db.serviceRequests.find((s) => s.id === order.relatedServiceId);
      if (svc && svc.status === "AWAITING_PAYMENT") {
        svc.status = "IN_PROGRESS";
        svc.updatedAt = now;
      }
    }

    // Confirm linked studio/mentorship booking
    if (order.relatedBookingId) {
      const bk = db.bookings.find((b) => b.id === order.relatedBookingId);
      if (bk && bk.status === "PENDING_PAYMENT") {
        bk.status = "CONFIRMED";
        bk.updatedAt = now;
        if (!bk.googleCalendarEventId) {
          bookingToSyncId = bk.id;
        }
      }
    }

    appendAudit(db, {
      actorId: order.userId,
      actorEmail: order.buyerEmail,
      actorRole: "WEBHOOK",
      action: "ORDER_PAID_WEBHOOK_VERIFIED",
      entityType: "ORDER",
      entityId: order.id,
      details: `Pedido ${order.orderNumber} confirmado via ${params.provider} (paymentId=${params.providerPaymentId}, total=${order.currency} ${order.totalAmount}). Entregas digitais liberadas.`,
      ip: params.ip,
    });

    return { ok: true };
  });

  // Sync confirmed booking to Google Calendar if configured
  if (outcome.ok && bookingToSyncId) {
    await mutateDb(async (db) => {
      const bk = db.bookings.find((b) => b.id === bookingToSyncId);
      if (!bk) return;
      const sync = await syncBookingToGoogleCalendar(bk);
      bk.calendarSyncStatus = sync.status;
      bk.googleCalendarEventId = sync.eventId;
      bk.googleCalendarHtmlLink = sync.htmlLink;
      bk.updatedAt = new Date().toISOString();
    });
  }

  return outcome;
}

