import { NextRequest, NextResponse } from "next/server";
import { getClientIp } from "@/server/auth";
import {
  finalizeOrderAsPaid,
  resolvePaymentGatewaySecrets,
  verifyStripeWebhookSignature,
} from "@/server/payments";

export async function POST(req: NextRequest) {
  const { stripeWebhookSecret: webhookSecret } = await resolvePaymentGatewaySecrets();
  if (!webhookSecret) {
    return NextResponse.json(
      { error: "Stripe webhook não configurado no servidor (STRIPE_WEBHOOK_SECRET)." },
      { status: 503 }
    );
  }

  try {
    const rawBody = await req.text();
    const sigHeader = req.headers.get("stripe-signature");

    if (!verifyStripeWebhookSignature(rawBody, sigHeader, webhookSecret)) {
      return NextResponse.json({ error: "Assinatura Stripe inválida." }, { status: 401 });
    }

    const event = JSON.parse(rawBody) as {
      type?: string;
      data?: {
        object?: {
          id?: string;
          payment_status?: string;
          client_reference_id?: string;
          payment_intent?: string;
          metadata?: { orderId?: string };
        };
      };
    };

    if (event.type !== "checkout.session.completed") {
      return NextResponse.json({ received: true, ignored: true });
    }

    const sessionObj = event.data?.object;
    const orderId = sessionObj?.metadata?.orderId || sessionObj?.client_reference_id;
    if (!orderId || sessionObj?.payment_status !== "paid") {
      return NextResponse.json({ received: true, fulfilled: false });
    }

    const outcome = await finalizeOrderAsPaid({
      orderId,
      provider: "STRIPE",
      providerPaymentId: sessionObj.payment_intent || sessionObj.id || "stripe_session",
      ip: getClientIp(req),
    });

    if (!outcome.ok) {
      return NextResponse.json({ error: outcome.error }, { status: 404 });
    }

    return NextResponse.json({ received: true, fulfilled: true, alreadyPaid: Boolean(outcome.alreadyPaid) });
  } catch {
    return NextResponse.json({ error: "Erro interno no webhook Stripe." }, { status: 500 });
  }
}

