"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  CreditCard,
  FileText,
  Globe,
  Loader2,
  Lock,
  QrCode,
  ShieldCheck,
  Tag,
} from "lucide-react";
import { useAppPreferences } from "@/lib/i18n";
import { IS_PANEL_ENABLED } from "@/lib/demo-mode";
import { useStore } from "@/lib/store-context";
import { useAuth } from "@/lib/auth-context";

interface LoadedOrder {
  id: string;
  orderNumber: string;
  buyerName: string;
  buyerEmail: string;
  currency: "BRL" | "USD";
  subtotalAmount: number;
  discountAmount: number;
  couponCode: string | null;
  totalAmount: number;
  status: string;
  paymentMethod: string;
  items: { productId: string; title: string; type: string; license: string; price: number }[];
}

interface LoadedBooking {
  id: string;
  optionName: string;
  date: string;
  startHour: number;
  endHour: number;
  modality: string;
  status: string;
  icsUrl: string;
}

export function CheckoutView() {
  const searchParams = useSearchParams();
  const orderIdParam = searchParams.get("order");
  const { locale, currency, setCurrency, formatPrice } = useAppPreferences();
  const { cart, cartTotalBrl, cartTotalUsd, clearCart } = useStore();
  const { user } = useAuth();

  const [existingOrder, setExistingOrder] = useState<LoadedOrder | null>(null);
  const [linkedBooking, setLinkedBooking] = useState<LoadedBooking | null>(null);
  const [loadingOrder, setLoadingOrder] = useState(Boolean(orderIdParam));

  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [provider, setProvider] = useState<"MERCADO_PAGO" | "STRIPE">(
    currency === "BRL" ? "MERCADO_PAGO" : "STRIPE"
  );

  // Coupon state
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number } | null>(
    null
  );
  const [couponMsg, setCouponMsg] = useState<string | null>(null);

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingNotice, setPendingNotice] = useState<{
    orderNumber: string;
    orderId: string;
    message: string;
    requiredEnv: string[];
    instructions: string;
  } | null>(null);

  useEffect(() => {
    setProvider(currency === "BRL" ? "MERCADO_PAGO" : "STRIPE");
  }, [currency]);

  useEffect(() => {
    if (!user) return;
    setBuyerName((prev) => prev || user.fullName);
    setBuyerEmail((prev) => prev || user.email);
  }, [user]);

  useEffect(() => {
    if (!orderIdParam) {
      setLoadingOrder(false);
      return;
    }
    let alive = true;
    fetch(`/api/checkout/order/${orderIdParam}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (!alive) return;
        if (data.order) {
          setExistingOrder(data.order);
          setBuyerName(data.order.buyerName);
          setBuyerEmail(data.order.buyerEmail);
          setCurrency(data.order.currency);
          setProvider(data.order.currency === "BRL" ? "MERCADO_PAGO" : "STRIPE");
        }
        if (data.booking) setLinkedBooking(data.booking);
      })
      .finally(() => {
        if (alive) setLoadingOrder(false);
      });
    return () => {
      alive = false;
    };
  }, [orderIdParam, setCurrency]);

  const activeCurrency: "BRL" | "USD" = existingOrder ? existingOrder.currency : currency;
  const subtotal = existingOrder
    ? existingOrder.subtotalAmount
    : activeCurrency === "BRL"
      ? cartTotalBrl
      : cartTotalUsd;

  const discount = appliedCoupon ? appliedCoupon.discount : existingOrder?.discountAmount || 0;
  const finalTotal = Math.max(0, Math.round((subtotal - discount) * 100) / 100);

  const fmtSingle = (val: number) =>
    activeCurrency === "BRL"
      ? `R$ ${val.toFixed(2).replace(".", ",")}`
      : `US$ ${val.toFixed(2)}`;

  const handleApplyCoupon = async () => {
    setCouponMsg(null);
    if (!couponInput.trim()) return;
    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: couponInput, subtotal, currency: activeCurrency }),
    });
    const data = await res.json();
    if (!res.ok || !data.valid) {
      setAppliedCoupon(null);
      setCouponMsg(data.message || "Cupom inválido.");
      return;
    }
    setAppliedCoupon({ code: data.code, discount: data.discountAmount });
    setCouponMsg(data.message);
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setPendingNotice(null);

    try {
      const res = await fetch("/api/checkout/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          existingOrderId: existingOrder?.id,
          items: existingOrder
            ? undefined
            : cart.map((i) => ({ type: i.type, id: i.id, licenseCode: i.licenseCode })),
          buyerName,
          buyerEmail,
          currency: activeCurrency,
          provider,
          couponCode: appliedCoupon?.code || "",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Não foi possível iniciar o pagamento.");
        return;
      }

      if (!existingOrder) clearCart();

      if (data.gatewayConfigured && data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }

      // Gateway not yet configured — honest PENDING order state + exact env setup instructions
      setPendingNotice({
        orderNumber: data.order.orderNumber,
        orderId: data.order.id,
        message: data.message,
        requiredEnv: data.requiredEnv || [],
        instructions: data.instructions || "",
      });
      setExistingOrder(data.order);
    } catch {
      setErrorMsg("Erro de rede ao processar checkout.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingOrder) {
    return (
      <div className="py-36 text-center font-mono text-xs text-muted-dark">
        Carregando pedido...
      </div>
    );
  }

  const hasItems = Boolean(existingOrder) || cart.length > 0;

  return (
    <div className="bg-obsidian pb-28 pt-28 text-silver">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <div className="inline-flex items-center gap-2 font-mono text-[10px] font-semibold tracking-[0.22em] text-signal uppercase">
              <Lock className="h-3.5 w-3.5" />
              <span>DUACE SECURE CHECKOUT // BRL &amp; USD</span>
            </div>
            <h1 className="mt-2 font-display text-3xl font-bold text-alabaster sm:text-4xl">
              {locale === "pt" ? "Finalizar Pedido" : "Complete Your Order"}
            </h1>
          </div>
          <div className="flex items-center gap-2 font-mono text-[11px] text-muted-dark">
            <ShieldCheck className="h-4 w-4 text-bronze-soft" />
            <span>
              {locale === "pt"
                ? "Entrega digital liberada somente após webhook validado"
                : "Digital delivery unlocks strictly after verified webhook"}
            </span>
          </div>
        </div>

        {!hasItems ? (
          <div className="mt-12 rounded-3xl border border-white/10 bg-graphite p-12 text-center">
            <p className="text-sm text-muted-dark">
              {locale === "pt"
                ? "Nenhum item no carrinho ou pedido selecionado."
                : "No items in cart or active order selected."}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3 font-mono text-xs uppercase">
              <Link
                href="/beats"
                className="rounded-full bg-signal px-5 py-2.5 font-bold text-obsidian"
              >
                Beats Store
              </Link>
              <Link
                href="/plugins"
                className="rounded-full border border-white/15 bg-obsidian px-5 py-2.5 text-alabaster"
              >
                Plugins
              </Link>
              <Link
                href="/services"
                className="rounded-full border border-white/15 bg-obsidian px-5 py-2.5 text-alabaster"
              >
                {locale === "pt" ? "Serviços" : "Services"}
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            {/* Left: Buyer Details + Payment Method */}
            <form onSubmit={handleCheckout} className="space-y-6 lg:col-span-7">
              {existingOrder?.status === "PAID" && (
                <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/15 p-5 text-emerald-100">
                  <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase">
                    <CheckCircle2 className="h-4 w-4" />
                    Pedido {existingOrder.orderNumber} Confirmado (PAID)
                  </div>
                  <p className="mt-2 text-xs">
                    Seus downloads digitais, licenças e recibo oficial já estão liberados na sua Minha Conta.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {IS_PANEL_ENABLED && (
                      <Link
                        href="/minha-conta"
                        className="rounded-full bg-emerald-400 px-4 py-2 font-mono text-[11px] font-bold text-obsidian uppercase"
                      >
                        Acessar Minha Conta
                      </Link>
                    )}
                    <a
                      href={`/api/contracts/order/${existingOrder.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/50 px-4 py-2 font-mono text-[11px] uppercase"
                    >
                      <FileText className="h-3.5 w-3.5" /> Baixar Contrato PDF
                    </a>
                  </div>
                </div>
              )}

              {pendingNotice && (
                <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 text-amber-100">
                  <div className="flex items-center gap-2 font-mono text-xs font-bold text-amber-300 uppercase">
                    <AlertTriangle className="h-4 w-4" />
                    Pedido {pendingNotice.orderNumber} Registrado (Status: PENDING)
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-silver/90">
                    {pendingNotice.message}
                  </p>
                  <p className="mt-2 font-mono text-[11px] text-amber-200">
                    {pendingNotice.instructions}
                  </p>
                  {pendingNotice.requiredEnv.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {pendingNotice.requiredEnv.map((envKey) => (
                        <code
                          key={envKey}
                          className="rounded bg-obsidian px-2 py-0.5 font-mono text-[10px] text-signal"
                        >
                          {envKey}
                        </code>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {linkedBooking && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-bronze/35 bg-bronze/10 p-4">
                  <div className="flex items-center gap-3">
                    <Calendar className="h-5 w-5 text-bronze-soft" />
                    <div>
                      <div className="text-xs font-bold text-alabaster">
                        {linkedBooking.optionName}
                      </div>
                      <div className="font-mono text-[11px] text-bronze-soft">
                        {linkedBooking.date} • {String(linkedBooking.startHour).padStart(2, "0")}:00–
                        {String(linkedBooking.endHour).padStart(2, "0")}:00 ({linkedBooking.modality})
                      </div>
                    </div>
                  </div>
                  <a
                    href={linkedBooking.icsUrl}
                    className="rounded-full border border-bronze/40 bg-obsidian px-3.5 py-1.5 font-mono text-[10px] text-alabaster uppercase hover:border-signal hover:text-signal"
                  >
                    Baixar Convite .ICS
                  </a>
                </div>
              )}

              {errorMsg && (
                <div className="rounded-xl border border-red-500/35 bg-red-500/15 px-4 py-3 text-xs text-red-200">
                  {errorMsg}
                </div>
              )}

              {/* Buyer Identity */}
              <div className="rounded-2xl border border-white/10 bg-graphite p-6">
                <h2 className="font-display text-lg font-bold text-alabaster">
                  1. {locale === "pt" ? "Dados do Titular da Licença" : "Licensee Details"}
                </h2>
                <p className="mt-1 text-xs text-muted-dark">
                  {locale === "pt"
                    ? "Este nome constará no contrato PDF e no recibo da compra."
                    : "This legal name will appear on your PDF license agreement and receipt."}
                </p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                      {locale === "pt" ? "Nome Completo *" : "Full Legal Name *"}
                    </label>
                    <input
                      required
                      value={buyerName}
                      onChange={(e) => setBuyerName(e.target.value)}
                      className="w-full rounded-xl border border-white/12 bg-obsidian px-3.5 py-2.5 text-sm text-alabaster outline-none focus:border-signal"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                      E-mail *
                    </label>
                    <input
                      type="email"
                      required
                      value={buyerEmail}
                      onChange={(e) => setBuyerEmail(e.target.value)}
                      className="w-full rounded-xl border border-white/12 bg-obsidian px-3.5 py-2.5 text-sm text-alabaster outline-none focus:border-signal"
                    />
                  </div>
                </div>
              </div>

              {/* Payment Gateway Selection */}
              <div className="rounded-2xl border border-white/10 bg-graphite p-6">
                <h2 className="font-display text-lg font-bold text-alabaster">
                  2. {locale === "pt" ? "Método de Pagamento & Região" : "Payment Gateway & Region"}
                </h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={Boolean(existingOrder && existingOrder.currency !== "BRL")}
                    onClick={() => {
                      if (!existingOrder) setCurrency("BRL");
                      setProvider("MERCADO_PAGO");
                    }}
                    className={`rounded-2xl border p-4 text-left transition-all disabled:opacity-40 ${
                      provider === "MERCADO_PAGO"
                        ? "border-signal bg-obsidian shadow-[0_0_0_1px_rgba(255,107,0,0.4)]"
                        : "border-white/10 bg-obsidian/50 hover:border-white/25"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <QrCode className="h-5 w-5 text-signal" />
                      <span className="rounded bg-signal/15 px-2 py-0.5 font-mono text-[10px] font-bold text-signal">
                        BRL • BRASIL
                      </span>
                    </div>
                    <div className="mt-3 font-display text-base font-bold text-alabaster">
                      PIX &amp; Cartão Nacional
                    </div>
                    <p className="mt-1 text-xs text-muted-dark">
                      Processado via Mercado Pago com validação instantânea por webhook.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!existingOrder) setCurrency("USD");
                      setProvider("STRIPE");
                    }}
                    className={`rounded-2xl border p-4 text-left transition-all ${
                      provider === "STRIPE"
                        ? "border-signal bg-obsidian shadow-[0_0_0_1px_rgba(255,107,0,0.4)]"
                        : "border-white/10 bg-obsidian/50 hover:border-white/25"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Globe className="h-5 w-5 text-bronze-soft" />
                      <span className="rounded bg-bronze/20 px-2 py-0.5 font-mono text-[10px] font-bold text-bronze-soft">
                        USD / GLOBAL
                      </span>
                    </div>
                    <div className="mt-3 font-display text-base font-bold text-alabaster">
                      International Card (Stripe)
                    </div>
                    <p className="mt-1 text-xs text-muted-dark">
                      Cartão internacional Visa, Mastercard, Amex &amp; Apple Pay via Stripe.
                    </p>
                  </button>
                </div>

                {existingOrder?.status !== "PAID" && (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-signal py-3.5 font-mono text-xs font-bold tracking-wider text-obsidian uppercase hover:bg-signal-hover disabled:opacity-50"
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CreditCard className="h-4 w-4" />
                    )}
                    {provider === "MERCADO_PAGO"
                      ? `Pagar ${fmtSingle(finalTotal)} via Mercado Pago (PIX / Cartão)`
                      : `Pay ${fmtSingle(finalTotal)} with Stripe`}
                  </button>
                )}
              </div>
            </form>

            {/* Right: Order Summary + Promo Coupon */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-white/12 bg-graphite p-6">
                <h2 className="font-display text-lg font-bold text-alabaster">
                  {locale === "pt" ? "Resumo do Pedido" : "Order Summary"}
                </h2>

                <div className="mt-4 divide-y divide-white/8">
                  {existingOrder
                    ? existingOrder.items.map((item, idx) => (
                        <div key={`${item.productId}-${idx}`} className="flex justify-between gap-3 py-3">
                          <div>
                            <div className="text-sm font-semibold text-alabaster">{item.title}</div>
                            <div className="font-mono text-[10px] text-muted-dark">
                              {item.type} • {item.license}
                            </div>
                          </div>
                          <div className="font-mono text-sm font-bold text-alabaster">
                            {fmtSingle(item.price)}
                          </div>
                        </div>
                      ))
                    : cart.map((item) => (
                        <div key={item.key} className="flex justify-between gap-3 py-3">
                          <div>
                            <div className="text-sm font-semibold text-alabaster">{item.title}</div>
                            <div className="font-mono text-[10px] text-muted-dark">
                              {item.type} • {item.subtitle}
                            </div>
                          </div>
                          <div className="font-mono text-sm font-bold text-alabaster">
                            {formatPrice(item.priceBrl, item.priceUsd)}
                          </div>
                        </div>
                      ))}
                </div>

                {/* Coupon Input */}
                {existingOrder?.status !== "PAID" && (
                  <div className="mt-4 border-t border-white/10 pt-4">
                    <label className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] text-muted-dark uppercase">
                      <Tag className="h-3 w-3 text-signal" />
                      {locale === "pt" ? "Cupom Promocional" : "Promo Coupon"}
                    </label>
                    <div className="flex gap-2">
                      <input
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        placeholder="EX: DUACE15"
                        className="min-w-0 flex-1 rounded-xl border border-white/12 bg-obsidian px-3 py-2 font-mono text-xs text-alabaster uppercase outline-none focus:border-signal"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        className="rounded-xl border border-white/15 bg-obsidian px-4 py-2 font-mono text-[11px] text-alabaster uppercase hover:border-signal hover:text-signal"
                      >
                        {locale === "pt" ? "Aplicar" : "Apply"}
                      </button>
                    </div>
                    {couponMsg && (
                      <p
                        className={`mt-1.5 font-mono text-[10px] ${
                          appliedCoupon ? "text-emerald-300" : "text-red-300"
                        }`}
                      >
                        {couponMsg}
                      </p>
                    )}
                  </div>
                )}

                {/* Totals */}
                <div className="mt-5 space-y-2 border-t border-white/10 pt-4 font-mono text-xs">
                  <div className="flex justify-between text-muted-dark">
                    <span>Subtotal</span>
                    <span>{fmtSingle(subtotal)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-emerald-300">
                      <span>Desconto {appliedCoupon?.code || existingOrder?.couponCode}</span>
                      <span>- {fmtSingle(discount)}</span>
                    </div>
                  )}
                  <div className="flex items-baseline justify-between border-t border-white/10 pt-3">
                    <span className="text-alabaster uppercase">Total ({activeCurrency})</span>
                    <span className="text-2xl font-bold text-signal">{fmtSingle(finalTotal)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

