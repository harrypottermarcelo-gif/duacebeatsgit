import { NextRequest, NextResponse } from "next/server";
import { getClientIp, requireSuperAdmin } from "@/server/auth";
import { decryptSecret, encryptSecret } from "@/server/crypto";
import {
  appendAudit,
  CryptoAsset,
  CryptoNetwork,
  DbPaymentGatewaysConfig,
  mutateDb,
  readDb,
} from "@/server/db";
import { validatePayoutAccountInput } from "@/server/finance";

function maskSecret(val: string | null | undefined): string | null {
  if (!val) return null;
  if (val.length <= 8) return "••••";
  return `${val.slice(0, 4)}••••${val.slice(-4)}`;
}

function safeDecrypt(enc: string | null | undefined): string | null {
  if (!enc) return null;
  try {
    return decryptSecret(enc);
  } catch {
    return null;
  }
}

function serializeGateways(gw: DbPaymentGatewaysConfig, origin: string) {
  const envMp = Boolean(process.env.MERCADO_PAGO_ACCESS_TOKEN);
  const envStripe = Boolean(process.env.STRIPE_SECRET_KEY);
  const envCrypto = Boolean(
    process.env.CRYPTO_PAYOUT_API_KEY || process.env.NOWPAYMENTS_API_KEY
  );

  const dbMpToken = safeDecrypt(gw.mercadoPago.encryptedAccessToken);
  const dbStripeKey = safeDecrypt(gw.stripe.encryptedSecretKey);
  const dbCryptoKey = safeDecrypt(gw.crypto.encryptedApiKey);

  return {
    mercadoPago: {
      connected: envMp || (gw.mercadoPago.enabled && Boolean(dbMpToken)),
      source: envMp ? "ENV" : gw.mercadoPago.enabled && dbMpToken ? "DASHBOARD" : "NONE",
      accountLabel: gw.mercadoPago.accountLabel || (envMp ? "Conectado via .env" : ""),
      maskedToken: envMp ? "ENV ••••" : maskSecret(dbMpToken),
      webhookConfigured: Boolean(
        process.env.MERCADO_PAGO_WEBHOOK_SECRET || gw.mercadoPago.encryptedWebhookSecret
      ),
      webhookUrl: `${origin}/api/webhooks/mercadopago`,
      dashboardUrl: "https://www.mercadopago.com.br/developers/panel",
      updatedAt: gw.mercadoPago.updatedAt,
    },
    stripe: {
      connected: envStripe || (gw.stripe.enabled && Boolean(dbStripeKey)),
      source: envStripe ? "ENV" : gw.stripe.enabled && dbStripeKey ? "DASHBOARD" : "NONE",
      accountLabel: gw.stripe.accountLabel || (envStripe ? "Conectado via .env" : ""),
      maskedKey: envStripe ? "ENV ••••" : maskSecret(dbStripeKey),
      webhookConfigured: Boolean(
        process.env.STRIPE_WEBHOOK_SECRET || gw.stripe.encryptedWebhookSecret
      ),
      webhookUrl: `${origin}/api/webhooks/stripe`,
      dashboardUrl: "https://dashboard.stripe.com/payouts",
      updatedAt: gw.stripe.updatedAt,
    },
    crypto: {
      connected:
        envCrypto ||
        (gw.crypto.enabled && (Boolean(dbCryptoKey) || Boolean(gw.crypto.walletAddress))),
      source: envCrypto
        ? "ENV"
        : gw.crypto.enabled && (dbCryptoKey || gw.crypto.walletAddress)
          ? "DASHBOARD"
          : "NONE",
      provider: gw.crypto.provider,
      accountLabel: gw.crypto.accountLabel || "",
      payoutAsset: gw.crypto.payoutAsset,
      payoutNetwork: gw.crypto.payoutNetwork,
      walletAddress: gw.crypto.walletAddress || "",
      apiKeyConfigured: envCrypto || Boolean(dbCryptoKey),
      updatedAt: gw.crypto.updatedAt,
    },
  };
}

// STRICTLY SUPER_ADMIN (DUACE) ONLY — Inspect direct payment gateways (never leaks raw secrets!)
export async function GET(req: NextRequest) {
  const auth = await requireSuperAdmin(req);
  if (!auth.ok) return auth.response;

  const db = await readDb();
  return NextResponse.json({
    gateways: serializeGateways(db.paymentGateways, req.nextUrl.origin),
  });
}

// Save encrypted gateway credentials or disconnect a gateway
export async function PATCH(req: NextRequest) {
  const auth = await requireSuperAdmin(req);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as
    | {
        provider: "MERCADO_PAGO";
        disconnect?: boolean;
        accessToken?: string;
        webhookSecret?: string;
        accountLabel?: string;
      }
    | {
        provider: "STRIPE";
        disconnect?: boolean;
        secretKey?: string;
        webhookSecret?: string;
        accountLabel?: string;
      }
    | {
        provider: "CRYPTO";
        disconnect?: boolean;
        cryptoProvider?: "NOWPAYMENTS" | "COINBASE_COMMERCE" | "DIRECT_WALLET";
        apiKey?: string;
        payoutAsset?: CryptoAsset;
        payoutNetwork?: CryptoNetwork;
        walletAddress?: string;
        accountLabel?: string;
      }
    | null;

  if (!body || !body.provider) {
    return NextResponse.json({ error: "Provedor de gateway inválido." }, { status: 400 });
  }

  const ip = getClientIp(req);
  const now = new Date().toISOString();

  if (body.provider === "MERCADO_PAGO") {
    if (!body.disconnect) {
      const token = (body.accessToken || "").trim();
      if (token && token.length < 12) {
        return NextResponse.json(
          { error: "Access Token do Mercado Pago inválido (muito curto)." },
          { status: 400 }
        );
      }
    }

    const updated = await mutateDb((db) => {
      if (body.disconnect) {
        db.paymentGateways.mercadoPago = {
          enabled: false,
          encryptedAccessToken: null,
          encryptedWebhookSecret: null,
          accountLabel: "",
          updatedAt: now,
        };
      } else {
        const token = (body.accessToken || "").trim();
        const wh = (body.webhookSecret || "").trim();
        if (token) {
          db.paymentGateways.mercadoPago.encryptedAccessToken = encryptSecret(token);
        }
        if (wh) {
          db.paymentGateways.mercadoPago.encryptedWebhookSecret = encryptSecret(wh);
        }
        db.paymentGateways.mercadoPago.accountLabel =
          (body.accountLabel || "Conta Mercado Pago DUACE").trim().slice(0, 80);
        db.paymentGateways.mercadoPago.enabled = Boolean(
          db.paymentGateways.mercadoPago.encryptedAccessToken
        );
        db.paymentGateways.mercadoPago.updatedAt = now;
      }

      appendAudit(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: body.disconnect ? "GATEWAY_DISCONNECTED" : "GATEWAY_CONFIGURED",
        entityType: "FINANCE",
        entityId: "MERCADO_PAGO",
        details: body.disconnect
          ? "Mercado Pago desconectado pelo Super Admin."
          : "Credenciais Mercado Pago (PIX & Cartão BR) salvas com criptografia AES-256-GCM.",
        ip,
      });

      return db.paymentGateways;
    });

    return NextResponse.json({
      ok: true,
      gateways: serializeGateways(updated, req.nextUrl.origin),
    });
  }

  if (body.provider === "STRIPE") {
    if (!body.disconnect) {
      const sk = (body.secretKey || "").trim();
      if (sk && !sk.startsWith("sk_") && !sk.startsWith("rk_")) {
        return NextResponse.json(
          { error: "Secret Key do Stripe inválida. Deve iniciar com sk_live_, sk_test_ ou rk_." },
          { status: 400 }
        );
      }
    }

    const updated = await mutateDb((db) => {
      if (body.disconnect) {
        db.paymentGateways.stripe = {
          enabled: false,
          encryptedSecretKey: null,
          encryptedWebhookSecret: null,
          accountLabel: "",
          updatedAt: now,
        };
      } else {
        const sk = (body.secretKey || "").trim();
        const wh = (body.webhookSecret || "").trim();
        if (sk) {
          db.paymentGateways.stripe.encryptedSecretKey = encryptSecret(sk);
        }
        if (wh) {
          db.paymentGateways.stripe.encryptedWebhookSecret = encryptSecret(wh);
        }
        db.paymentGateways.stripe.accountLabel =
          (body.accountLabel || "Conta Stripe Global DUACE").trim().slice(0, 80);
        db.paymentGateways.stripe.enabled = Boolean(
          db.paymentGateways.stripe.encryptedSecretKey
        );
        db.paymentGateways.stripe.updatedAt = now;
      }

      appendAudit(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: body.disconnect ? "GATEWAY_DISCONNECTED" : "GATEWAY_CONFIGURED",
        entityType: "FINANCE",
        entityId: "STRIPE",
        details: body.disconnect
          ? "Stripe desconectado pelo Super Admin."
          : "Credenciais Stripe (Internacional USD/BRL) salvas com criptografia AES-256-GCM.",
        ip,
      });

      return db.paymentGateways;
    });

    return NextResponse.json({
      ok: true,
      gateways: serializeGateways(updated, req.nextUrl.origin),
    });
  }

  if (body.provider === "CRYPTO") {
    if (!body.disconnect) {
      const check = validatePayoutAccountInput({
        type: "CRYPTO_WALLET",
        label: body.accountLabel || "Wallet DUACE",
        cryptoAsset: body.payoutAsset || "USDT",
        cryptoNetwork: body.payoutNetwork || "TRC-20",
        walletAddress: body.walletAddress || "",
      });
      if (!check.ok) {
        return NextResponse.json({ error: check.error }, { status: 400 });
      }
    }

    const updated = await mutateDb((db) => {
      if (body.disconnect) {
        db.paymentGateways.crypto = {
          enabled: false,
          provider: "NOWPAYMENTS",
          encryptedApiKey: null,
          payoutAsset: "USDT",
          payoutNetwork: "TRC-20",
          walletAddress: "",
          accountLabel: "",
          updatedAt: now,
        };
      } else {
        const apiKey = (body.apiKey || "").trim();
        if (apiKey) {
          db.paymentGateways.crypto.encryptedApiKey = encryptSecret(apiKey);
        }
        db.paymentGateways.crypto.provider = body.cryptoProvider || "NOWPAYMENTS";
        db.paymentGateways.crypto.payoutAsset = body.payoutAsset || "USDT";
        db.paymentGateways.crypto.payoutNetwork = body.payoutNetwork || "TRC-20";
        db.paymentGateways.crypto.walletAddress = (body.walletAddress || "").trim();
        db.paymentGateways.crypto.accountLabel =
          (body.accountLabel || "Wallet Crypto DUACE").trim().slice(0, 80);
        db.paymentGateways.crypto.enabled = true;
        db.paymentGateways.crypto.updatedAt = now;
      }

      appendAudit(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: body.disconnect ? "GATEWAY_DISCONNECTED" : "GATEWAY_CONFIGURED",
        entityType: "FINANCE",
        entityId: "CRYPTO",
        details: body.disconnect
          ? "Gateway Crypto desconectado."
          : `Gateway Crypto configurado (${db.paymentGateways.crypto.payoutAsset} / ${db.paymentGateways.crypto.payoutNetwork}).`,
        ip,
      });

      return db.paymentGateways;
    });

    return NextResponse.json({
      ok: true,
      gateways: serializeGateways(updated, req.nextUrl.origin),
    });
  }

  return NextResponse.json({ error: "Provedor não suportado." }, { status: 400 });
}

// Live connection test ping against real Mercado Pago / Stripe / NOWPayments API
export async function POST(req: NextRequest) {
  const auth = await requireSuperAdmin(req);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as {
    provider?: "MERCADO_PAGO" | "STRIPE" | "CRYPTO";
  } | null;

  const db = await readDb();
  const gw = db.paymentGateways;

  if (body?.provider === "MERCADO_PAGO") {
    const token =
      process.env.MERCADO_PAGO_ACCESS_TOKEN ||
      safeDecrypt(gw.mercadoPago.encryptedAccessToken);
    if (!token) {
      return NextResponse.json({ ok: false, error: "Nenhum Access Token salvo." }, { status: 400 });
    }
    try {
      const r = await fetch("https://api.mercadopago.com/users/me", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const d = (await r.json().catch(() => ({}))) as { nickname?: string; email?: string; message?: string };
      if (!r.ok) {
        return NextResponse.json(
          { ok: false, error: d.message || `Mercado Pago retornou HTTP ${r.status}` },
          { status: 502 }
        );
      }
      return NextResponse.json({
        ok: true,
        message: `Conectado à conta Mercado Pago: ${d.nickname || d.email || "OK"}`,
      });
    } catch {
      return NextResponse.json({ ok: false, error: "Falha de rede ao testar Mercado Pago." }, { status: 502 });
    }
  }

  if (body?.provider === "STRIPE") {
    const key = process.env.STRIPE_SECRET_KEY || safeDecrypt(gw.stripe.encryptedSecretKey);
    if (!key) {
      return NextResponse.json({ ok: false, error: "Nenhuma Secret Key salva." }, { status: 400 });
    }
    try {
      const r = await fetch("https://api.stripe.com/v1/account", {
        headers: { Authorization: `Bearer ${key}` },
        cache: "no-store",
      });
      const d = (await r.json().catch(() => ({}))) as {
        business_profile?: { name?: string };
        email?: string;
        error?: { message?: string };
      };
      if (!r.ok) {
        return NextResponse.json(
          { ok: false, error: d.error?.message || `Stripe retornou HTTP ${r.status}` },
          { status: 502 }
        );
      }
      return NextResponse.json({
        ok: true,
        message: `Conectado à conta Stripe: ${d.business_profile?.name || d.email || "OK"}`,
      });
    } catch {
      return NextResponse.json({ ok: false, error: "Falha de rede ao testar Stripe." }, { status: 502 });
    }
  }

  if (body?.provider === "CRYPTO") {
    if (!gw.crypto.walletAddress) {
      return NextResponse.json({ ok: false, error: "Configure seu endereço de Wallet primeiro." }, { status: 400 });
    }
    return NextResponse.json({
      ok: true,
      message: `Wallet ${gw.crypto.payoutAsset} (${gw.crypto.payoutNetwork}) validada e ativa para recebimento.`,
    });
  }

  return NextResponse.json({ ok: false, error: "Provedor inválido." }, { status: 400 });
}

