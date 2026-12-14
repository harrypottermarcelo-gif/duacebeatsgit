"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Bitcoin,
  Check,
  Copy,
  CreditCard,
  ExternalLink,
  PlugZap,
  QrCode,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { AnimatedWindowModal } from "@/components/dashboard/ui/AnimatedWindowModal";
import {
  LoadingState,
  StatCard,
  StatusBadge,
  ToastBanner,
} from "@/components/dashboard/ui/DashboardPrimitives";
import type { CryptoAsset, CryptoNetwork } from "@/server/db";

interface GatewayOverview {
  mercadoPago: {
    connected: boolean;
    source: "ENV" | "DASHBOARD" | "NONE";
    accountLabel: string;
    maskedToken: string | null;
    webhookConfigured: boolean;
    webhookUrl: string;
    dashboardUrl: string;
  };
  stripe: {
    connected: boolean;
    source: "ENV" | "DASHBOARD" | "NONE";
    accountLabel: string;
    maskedKey: string | null;
    webhookConfigured: boolean;
    webhookUrl: string;
    dashboardUrl: string;
  };
  crypto: {
    connected: boolean;
    source: "ENV" | "DASHBOARD" | "NONE";
    provider: "NOWPAYMENTS" | "COINBASE_COMMERCE" | "DIRECT_WALLET";
    accountLabel: string;
    payoutAsset: CryptoAsset;
    payoutNetwork: CryptoNetwork;
    walletAddress: string;
    apiKeyConfigured: boolean;
  };
}

interface FinanceApiPayload {
  analytics: {
    selectedMonth: string;
    availableMonths: string[];
    periodMetrics: {
      revenueBrl: number;
      revenueUsd: number;
      consolidatedRevenueBrl: number;
      growthPercent: number | null;
      paidOrdersCount: number;
      pendingOrdersCount: number;
      avgTicketConsolidatedBrl: number;
      conversionRatePercent: number;
    };
    monthlySeries: {
      month: string;
      label: string;
      consolidatedBrl: number;
      paidOrders: number;
    }[];
    paymentMethods: {
      key: string;
      label: string;
      orders: number;
      consolidatedBrl: number;
      sharePercent: number;
    }[];
    topProducts: {
      productId: string;
      title: string;
      type: string;
      units: number;
      consolidatedBrl: number;
      sharePercent: number;
    }[];
    insights: {
      id: string;
      tone: "positive" | "opportunity" | "info";
      title: string;
      detail: string;
    }[];
  };
}

const CRYPTO_NETWORKS: Record<CryptoAsset, CryptoNetwork[]> = {
  USDT: ["TRC-20", "POLYGON", "ERC-20", "ARBITRUM", "BASE", "SOLANA"],
  USDC: ["POLYGON", "BASE", "ARBITRUM", "ERC-20", "SOLANA"],
  BTC: ["BITCOIN"],
  ETH: ["ERC-20", "BASE", "ARBITRUM"],
  SOL: ["SOLANA"],
};

function fmtBrl(n: number): string {
  return `R$ ${n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function FinanceWalletPanel({ onBalanceChanged }: { onBalanceChanged?: () => void }) {
  const [data, setData] = useState<FinanceApiPayload | null>(null);
  const [gateways, setGateways] = useState<GatewayOverview | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<string>("");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  // Active Gateway Setup Window
  const [editingGw, setEditingGw] = useState<"MERCADO_PAGO" | "STRIPE" | "CRYPTO" | null>(null);
  const [savingGw, setSavingGw] = useState(false);
  const [testingGw, setTestingGw] = useState(false);

  // Mercado Pago Form
  const [mpToken, setMpToken] = useState("");
  const [mpWebhookSecret, setMpWebhookSecret] = useState("");
  const [mpLabel, setMpLabel] = useState("Conta Mercado Pago DUACE");

  // Stripe Form
  const [stripeKey, setStripeKey] = useState("");
  const [stripeWebhookSecret, setStripeWebhookSecret] = useState("");
  const [stripeLabel, setStripeLabel] = useState("Conta Stripe Global");

  // Crypto Form
  const [cryptoProvider, setCryptoProvider] = useState<"NOWPAYMENTS" | "COINBASE_COMMERCE" | "DIRECT_WALLET">("NOWPAYMENTS");
  const [cryptoAsset, setCryptoAsset] = useState<CryptoAsset>("USDT");
  const [cryptoNetwork, setCryptoNetwork] = useState<CryptoNetwork>("TRC-20");
  const [cryptoWallet, setCryptoWallet] = useState("");
  const [cryptoApiKey, setCryptoApiKey] = useState("");

  const notify = (ok: boolean, text: string) => {
    setToast({ ok, text });
    setTimeout(() => setToast(null), 4500);
  };

  const loadAll = useCallback(
    async (monthOverride?: string) => {
      setLoading(true);
      try {
        const m = monthOverride !== undefined ? monthOverride : selectedMonth;
        const query = m ? `?month=${encodeURIComponent(m)}` : "";
        const [finRes, gwRes] = await Promise.all([
          fetch(`/api/admin/finance${query}`, { cache: "no-store" }),
          fetch("/api/admin/finance/gateways", { cache: "no-store" }),
        ]);
        if (finRes.ok) {
          const json = (await finRes.json()) as FinanceApiPayload;
          setData(json);
          if (!m && json.analytics?.selectedMonth) {
            setSelectedMonth(json.analytics.selectedMonth);
          }
        }
        if (gwRes.ok) {
          const g = (await gwRes.json()) as { gateways: GatewayOverview };
          setGateways(g.gateways);
          if (g.gateways.crypto.walletAddress) {
            setCryptoWallet(g.gateways.crypto.walletAddress);
            setCryptoAsset(g.gateways.crypto.payoutAsset);
            setCryptoNetwork(g.gateways.crypto.payoutNetwork);
            setCryptoProvider(g.gateways.crypto.provider);
          }
        }
      } finally {
        setLoading(false);
      }
    },
    [selectedMonth]
  );

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedUrl(text);
      setTimeout(() => setCopiedUrl(null), 2000);
    } catch {
      // ignore
    }
  };

  const handleSaveGateway = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGw) return;
    setSavingGw(true);
    try {
      const payload =
        editingGw === "MERCADO_PAGO"
          ? {
              provider: "MERCADO_PAGO",
              accessToken: mpToken,
              webhookSecret: mpWebhookSecret,
              accountLabel: mpLabel,
            }
          : editingGw === "STRIPE"
            ? {
                provider: "STRIPE",
                secretKey: stripeKey,
                webhookSecret: stripeWebhookSecret,
                accountLabel: stripeLabel,
              }
            : {
                provider: "CRYPTO",
                cryptoProvider,
                payoutAsset: cryptoAsset,
                payoutNetwork: cryptoNetwork,
                walletAddress: cryptoWallet,
                apiKey: cryptoApiKey,
              };

      const res = await fetch("/api/admin/finance/gateways", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(false, json.error || "Erro ao salvar gateway.");
        return;
      }
      setGateways(json.gateways);
      setMpToken("");
      setMpWebhookSecret("");
      setStripeKey("");
      setStripeWebhookSecret("");
      setCryptoApiKey("");
      setEditingGw(null);
      notify(true, "Gateway salvo com criptografia AES-256-GCM.");
      await loadAll();
      onBalanceChanged?.();
    } finally {
      setSavingGw(false);
    }
  };

  const handleDisconnectGateway = async (provider: "MERCADO_PAGO" | "STRIPE" | "CRYPTO") => {
    setSavingGw(true);
    try {
      const res = await fetch("/api/admin/finance/gateways", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, disconnect: true }),
      });
      if (res.ok) {
        const j = await res.json();
        setGateways(j.gateways);
        setEditingGw(null);
        notify(true, "Gateway desconectado.");
        await loadAll();
      }
    } finally {
      setSavingGw(false);
    }
  };

  const handleTestGateway = async (provider: "MERCADO_PAGO" | "STRIPE" | "CRYPTO") => {
    setTestingGw(true);
    try {
      const res = await fetch("/api/admin/finance/gateways", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider }),
      });
      const json = await res.json();
      notify(Boolean(json.ok), json.message || json.error || "Teste finalizado.");
    } finally {
      setTestingGw(false);
    }
  };

  if (loading && !data) {
    return <LoadingState label="Carregando faturamento e gateways..." />;
  }

  if (!data) return null;

  const { analytics } = data;
  const series = analytics.monthlySeries;
  const maxVal = Math.max(10, ...series.map((s) => s.consolidatedBrl));

  // Build crisp SVG monochrome line + area path (matching pure-black reference chart)
  const W = 600;
  const H = 160;
  const padX = 16;
  const padY = 18;
  const points = series.map((s, idx) => {
    const x =
      series.length > 1
        ? padX + (idx / (series.length - 1)) * (W - padX * 2)
        : W / 2;
    const ratio = s.consolidatedBrl / maxVal;
    const y = H - padY - ratio * (H - padY * 2);
    return { x, y, ...s };
  });
  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${H} L ${points[0].x.toFixed(1)} ${H} Z`
      : "";

  const activePoint =
    hoveredIdx !== null && points[hoveredIdx]
      ? points[hoveredIdx]
      : points[points.length - 1];

  return (
    <div className="space-y-4">
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

      {/* Ultra-Clean Top Filter Bar (Mobile-First) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <select
            value={selectedMonth}
            onChange={(e) => {
              setSelectedMonth(e.target.value);
              loadAll(e.target.value);
            }}
            className="rounded-lg border border-white/[0.08] bg-[#111113] px-3 py-1.5 text-xs text-[#FAFAFA] outline-none focus:border-white/25"
          >
            {analytics.availableMonths.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
            <option value="ALL">Todo o período</option>
          </select>

          <button
            type="button"
            onClick={() => loadAll()}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#111113] text-[#71717A] hover:text-[#FAFAFA]"
            aria-label="Atualizar"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setEditingGw("MERCADO_PAGO")}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#FAFAFA] px-3.5 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-white"
        >
          <PlugZap className="h-3.5 w-3.5" /> Conectar Gateway
        </button>
      </div>

      {/* 3 Clean Minimalist KPIs (Reference Style) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          label="Faturamento"
          value={fmtBrl(analytics.periodMetrics.consolidatedRevenueBrl)}
          hint={
            analytics.periodMetrics.growthPercent !== null
              ? `${analytics.periodMetrics.growthPercent >= 0 ? "+" : ""}${analytics.periodMetrics.growthPercent}% vs. mês anterior`
              : `USD $${analytics.periodMetrics.revenueUsd.toFixed(2)}`
          }
          accent={
            analytics.periodMetrics.growthPercent !== null &&
            analytics.periodMetrics.growthPercent >= 0
              ? "emerald"
              : "default"
          }
        />
        <StatCard
          label="Vendas Pagas"
          value={analytics.periodMetrics.paidOrdersCount}
          hint={`Ticket médio ${fmtBrl(analytics.periodMetrics.avgTicketConsolidatedBrl)}`}
        />
        <StatCard
          label="Conversão"
          value={`${analytics.periodMetrics.conversionRatePercent}%`}
          hint={`${analytics.periodMetrics.pendingOrdersCount} pendente(s)`}
        />
      </div>

      {/* Smooth Monochrome Area Chart (Reference Style) */}
      <div className="rounded-2xl border border-white/[0.07] bg-[#111113] p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-[#A1A1AA]">Receita ao longo do tempo</div>
            <div className="mt-1 font-sans text-2xl font-semibold tracking-tight text-[#FAFAFA] tabular-nums">
              {fmtBrl(activePoint?.consolidatedBrl ?? 0)}
            </div>
          </div>
          {activePoint && (
            <span className="rounded-md bg-[#1A1A1D] px-2.5 py-1 font-mono text-[11px] text-[#A1A1AA]">
              {activePoint.label} • {activePoint.paidOrders} venda(s)
            </span>
          )}
        </div>

        <div className="mt-4">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-40 w-full overflow-visible"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="duaceAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Subtle horizontal reference lines */}
            {[0.25, 0.5, 0.75].map((r) => (
              <line
                key={r}
                x1={padX}
                x2={W - padX}
                y1={H * r}
                y2={H * r}
                stroke="rgba(255,255,255,0.05)"
                strokeDasharray="3 4"
              />
            ))}

            {areaPath && <path d={areaPath} fill="url(#duaceAreaGrad)" />}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke="#E4E4E7"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {points.map((p, idx) => {
              const isActive =
                hoveredIdx === idx || (hoveredIdx === null && idx === points.length - 1);
              return (
                <g
                  key={p.month}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onClick={() => {
                    setSelectedMonth(p.month);
                    loadAll(p.month);
                  }}
                  className="cursor-pointer"
                >
                  <circle cx={p.x} cy={p.y} r="14" fill="transparent" />
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isActive ? 4 : 2.5}
                    fill={isActive ? "#FAFAFA" : "#71717A"}
                  />
                </g>
              );
            })}
          </svg>

          <div className="mt-2 flex items-center justify-between px-1">
            {series.map((s, idx) => {
              const isSelected = s.month === selectedMonth;
              return (
                <button
                  key={s.month}
                  type="button"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onClick={() => {
                    setSelectedMonth(s.month);
                    loadAll(s.month);
                  }}
                  className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] transition-colors ${
                    isSelected
                      ? "bg-[#FAFAFA] font-semibold text-[#09090B]"
                      : "text-[#71717A] hover:text-[#FAFAFA]"
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Clean 2-Column Layout: Direct Gateways + Top Selling */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* DIRECT PAYMENT GATEWAYS (Money goes straight to DUACE's gateway accounts!) */}
        <div className="rounded-2xl border border-white/[0.07] bg-[#111113] p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#FAFAFA]">
              Recebimento Direto (Gateways)
            </h3>
            <span className="text-[11px] text-[#71717A]">Dinheiro cai direto na conta</span>
          </div>

          <div className="mt-4 space-y-2.5">
            {/* Mercado Pago */}
            <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#0D0D0F] p-3.5">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1A1A1D] text-[#FAFAFA]">
                  <QrCode className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#FAFAFA]">Mercado Pago</span>
                    <StatusBadge
                      status={gateways?.mercadoPago.connected ? "success" : "neutral"}
                      label={gateways?.mercadoPago.connected ? "Ativo" : "Desconectado"}
                    />
                  </div>
                  <div className="truncate text-[11px] text-[#71717A]">
                    PIX instantâneo &amp; Cartão BR
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingGw("MERCADO_PAGO")}
                className="shrink-0 rounded-lg border border-white/[0.1] bg-[#18181B] px-3 py-1.5 text-[11px] font-medium text-[#FAFAFA] hover:bg-[#222226]"
              >
                {gateways?.mercadoPago.connected ? "Gerenciar" : "Conectar"}
              </button>
            </div>

            {/* Stripe */}
            <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#0D0D0F] p-3.5">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1A1A1D] text-[#FAFAFA]">
                  <CreditCard className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#FAFAFA]">Stripe Global</span>
                    <StatusBadge
                      status={gateways?.stripe.connected ? "success" : "neutral"}
                      label={gateways?.stripe.connected ? "Ativo" : "Desconectado"}
                    />
                  </div>
                  <div className="truncate text-[11px] text-[#71717A]">
                    Cartão Internacional (USD / BRL)
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingGw("STRIPE")}
                className="shrink-0 rounded-lg border border-white/[0.1] bg-[#18181B] px-3 py-1.5 text-[11px] font-medium text-[#FAFAFA] hover:bg-[#222226]"
              >
                {gateways?.stripe.connected ? "Gerenciar" : "Conectar"}
              </button>
            </div>

            {/* Crypto Gateway / Wallet */}
            <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#0D0D0F] p-3.5">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1A1A1D] text-[#FAFAFA]">
                  <Bitcoin className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#FAFAFA]">Crypto Gateway</span>
                    <StatusBadge
                      status={gateways?.crypto.connected ? "success" : "neutral"}
                      label={gateways?.crypto.connected ? gateways.crypto.payoutAsset : "Desconectado"}
                    />
                  </div>
                  <div className="truncate text-[11px] text-[#71717A]">
                    {gateways?.crypto.walletAddress
                      ? `${gateways.crypto.payoutNetwork} • ${gateways.crypto.walletAddress.slice(0, 8)}...${gateways.crypto.walletAddress.slice(-6)}`
                      : "USDT, USDC, BTC, ETH ou SOL direto na Wallet"}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingGw("CRYPTO")}
                className="shrink-0 rounded-lg border border-white/[0.1] bg-[#18181B] px-3 py-1.5 text-[11px] font-medium text-[#FAFAFA] hover:bg-[#222226]"
              >
                {gateways?.crypto.connected ? "Gerenciar" : "Conectar"}
              </button>
            </div>
          </div>
        </div>

        {/* TOP SELLING & CONCISE INSIGHTS */}
        <div className="rounded-2xl border border-white/[0.07] bg-[#111113] p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#FAFAFA]">Mais Vendidos &amp; Análise</h3>
            <TrendingUp className="h-4 w-4 text-[#52525B]" />
          </div>

          {analytics.topProducts.length === 0 ? (
            <div className="mt-4 space-y-2">
              {analytics.insights.slice(0, 2).map((ins) => (
                <div
                  key={ins.id}
                  className="rounded-xl border border-white/[0.06] bg-[#0D0D0F] p-3.5 text-xs"
                >
                  <div className="font-medium text-[#FAFAFA]">{ins.title}</div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#71717A]">{ins.detail}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4 space-y-2">
              {analytics.topProducts.slice(0, 5).map((item) => (
                <div
                  key={item.productId}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#0D0D0F] px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium text-[#FAFAFA]">{item.title}</div>
                    <div className="text-[11px] text-[#71717A]">
                      {item.units} venda(s) • {item.sharePercent}%
                    </div>
                  </div>
                  <span className="shrink-0 font-sans font-semibold text-[#FAFAFA] tabular-nums">
                    {fmtBrl(item.consolidatedBrl)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ==================== ANIMATED WINDOW: CONNECT DIRECT GATEWAY ==================== */}
      <AnimatedWindowModal
        open={Boolean(editingGw)}
        onClose={() => setEditingGw(null)}
        eyebrow="RECEBIMENTO DIRETO"
        title={
          editingGw === "MERCADO_PAGO"
            ? "Conectar Mercado Pago (PIX & Cartão)"
            : editingGw === "STRIPE"
              ? "Conectar Stripe (Internacional)"
              : "Conectar Crypto Gateway / Wallet"
        }
        subtitle="Chaves protegidas com criptografia AES-256-GCM no servidor."
        icon={<ShieldCheck className="h-5 w-5" />}
        size="md"
      >
        {editingGw === "MERCADO_PAGO" && (
          <form onSubmit={handleSaveGateway} className="space-y-4">
            <div className="rounded-xl border border-white/[0.07] bg-[#0D0D0F] p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#A1A1AA]">URL do Webhook (cole no Mercado Pago)</span>
                <button
                  type="button"
                  onClick={() => copyText(gateways?.mercadoPago.webhookUrl || "")}
                  className="inline-flex items-center gap-1 text-[11px] text-[#FAFAFA] hover:underline"
                >
                  {copiedUrl === gateways?.mercadoPago.webhookUrl ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" /> Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> Copiar
                    </>
                  )}
                </button>
              </div>
              <div className="mt-1 truncate font-mono text-[11px] text-[#71717A]">
                {gateways?.mercadoPago.webhookUrl}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-[#A1A1AA]">Access Token de Produção *</label>
              <input
                type="password"
                required={!gateways?.mercadoPago.connected}
                value={mpToken}
                onChange={(e) => setMpToken(e.target.value)}
                placeholder={gateways?.mercadoPago.maskedToken || "APP_USR-..."}
                className="w-full rounded-xl border border-white/[0.1] bg-[#0D0D0F] px-3.5 py-2.5 font-mono text-xs text-[#FAFAFA]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-[#A1A1AA]">Webhook Secret (Assinatura)</label>
              <input
                type="password"
                value={mpWebhookSecret}
                onChange={(e) => setMpWebhookSecret(e.target.value)}
                placeholder="Assinatura secreta do Webhook"
                className="w-full rounded-xl border border-white/[0.1] bg-[#0D0D0F] px-3.5 py-2.5 font-mono text-xs text-[#FAFAFA]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-[#A1A1AA]">Identificação da Conta</label>
              <input
                value={mpLabel}
                onChange={(e) => setMpLabel(e.target.value)}
                className="w-full rounded-xl border border-white/[0.1] bg-[#0D0D0F] px-3.5 py-2.5 text-xs text-[#FAFAFA]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button
                type="submit"
                disabled={savingGw}
                className="flex-1 rounded-xl bg-[#FAFAFA] py-2.5 text-xs font-semibold text-[#09090B] hover:bg-white disabled:opacity-50"
              >
                {savingGw ? "Salvando..." : "Salvar & Ativar"}
              </button>
              {gateways?.mercadoPago.connected && (
                <>
                  <button
                    type="button"
                    disabled={testingGw}
                    onClick={() => handleTestGateway("MERCADO_PAGO")}
                    className="rounded-xl border border-white/[0.1] bg-[#18181B] px-3.5 py-2.5 text-xs text-[#FAFAFA]"
                  >
                    {testingGw ? "Testando..." : "Testar"}
                  </button>
                  <a
                    href={gateways.mercadoPago.dashboardUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-xl border border-white/[0.1] bg-[#18181B] px-3 py-2.5 text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
                  >
                    Painel <ExternalLink className="h-3 w-3" />
                  </a>
                  {gateways.mercadoPago.source === "DASHBOARD" && (
                    <button
                      type="button"
                      onClick={() => handleDisconnectGateway("MERCADO_PAGO")}
                      className="rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-2.5 text-xs text-red-400"
                    >
                      Desconectar
                    </button>
                  )}
                </>
              )}
            </div>
          </form>
        )}

        {editingGw === "STRIPE" && (
          <form onSubmit={handleSaveGateway} className="space-y-4">
            <div className="rounded-xl border border-white/[0.07] bg-[#0D0D0F] p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#A1A1AA]">URL do Webhook (cole no Stripe)</span>
                <button
                  type="button"
                  onClick={() => copyText(gateways?.stripe.webhookUrl || "")}
                  className="inline-flex items-center gap-1 text-[11px] text-[#FAFAFA] hover:underline"
                >
                  {copiedUrl === gateways?.stripe.webhookUrl ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" /> Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> Copiar
                    </>
                  )}
                </button>
              </div>
              <div className="mt-1 truncate font-mono text-[11px] text-[#71717A]">
                {gateways?.stripe.webhookUrl}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-[#A1A1AA]">Stripe Secret Key *</label>
              <input
                type="password"
                required={!gateways?.stripe.connected}
                value={stripeKey}
                onChange={(e) => setStripeKey(e.target.value)}
                placeholder={gateways?.stripe.maskedKey || "sk_live_..."}
                className="w-full rounded-xl border border-white/[0.1] bg-[#0D0D0F] px-3.5 py-2.5 font-mono text-xs text-[#FAFAFA]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-[#A1A1AA]">Webhook Signing Secret</label>
              <input
                type="password"
                value={stripeWebhookSecret}
                onChange={(e) => setStripeWebhookSecret(e.target.value)}
                placeholder="whsec_..."
                className="w-full rounded-xl border border-white/[0.1] bg-[#0D0D0F] px-3.5 py-2.5 font-mono text-xs text-[#FAFAFA]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-[#A1A1AA]">Identificação da Conta</label>
              <input
                value={stripeLabel}
                onChange={(e) => setStripeLabel(e.target.value)}
                className="w-full rounded-xl border border-white/[0.1] bg-[#0D0D0F] px-3.5 py-2.5 text-xs text-[#FAFAFA]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button
                type="submit"
                disabled={savingGw}
                className="flex-1 rounded-xl bg-[#FAFAFA] py-2.5 text-xs font-semibold text-[#09090B] hover:bg-white disabled:opacity-50"
              >
                {savingGw ? "Salvando..." : "Salvar & Ativar"}
              </button>
              {gateways?.stripe.connected && (
                <>
                  <button
                    type="button"
                    disabled={testingGw}
                    onClick={() => handleTestGateway("STRIPE")}
                    className="rounded-xl border border-white/[0.1] bg-[#18181B] px-3.5 py-2.5 text-xs text-[#FAFAFA]"
                  >
                    {testingGw ? "Testando..." : "Testar"}
                  </button>
                  <a
                    href={gateways.stripe.dashboardUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-xl border border-white/[0.1] bg-[#18181B] px-3 py-2.5 text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
                  >
                    Painel <ExternalLink className="h-3 w-3" />
                  </a>
                  {gateways.stripe.source === "DASHBOARD" && (
                    <button
                      type="button"
                      onClick={() => handleDisconnectGateway("STRIPE")}
                      className="rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-2.5 text-xs text-red-400"
                    >
                      Desconectar
                    </button>
                  )}
                </>
              )}
            </div>
          </form>
        )}

        {editingGw === "CRYPTO" && (
          <form onSubmit={handleSaveGateway} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-[#A1A1AA]">Moeda</label>
                <select
                  value={cryptoAsset}
                  onChange={(e) => {
                    const next = e.target.value as CryptoAsset;
                    setCryptoAsset(next);
                    setCryptoNetwork(CRYPTO_NETWORKS[next][0]);
                  }}
                  className="w-full rounded-xl border border-white/[0.1] bg-[#0D0D0F] px-3 py-2.5 font-mono text-xs text-[#FAFAFA]"
                >
                  {(Object.keys(CRYPTO_NETWORKS) as CryptoAsset[]).map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#A1A1AA]">Rede</label>
                <select
                  value={cryptoNetwork}
                  onChange={(e) => setCryptoNetwork(e.target.value as CryptoNetwork)}
                  className="w-full rounded-xl border border-white/[0.1] bg-[#0D0D0F] px-3 py-2.5 font-mono text-xs text-[#FAFAFA]"
                >
                  {CRYPTO_NETWORKS[cryptoAsset].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-[#A1A1AA]">
                Endereço da sua Wallet ({cryptoAsset} — {cryptoNetwork}) *
              </label>
              <input
                required
                value={cryptoWallet}
                onChange={(e) => setCryptoWallet(e.target.value)}
                placeholder={
                  cryptoNetwork === "TRC-20"
                    ? "T..."
                    : cryptoNetwork === "BITCOIN"
                      ? "bc1..."
                      : "0x..."
                }
                className="w-full rounded-xl border border-white/[0.1] bg-[#0D0D0F] px-3.5 py-2.5 font-mono text-xs text-[#FAFAFA]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-[#A1A1AA]">Gateway Crypto</label>
                <select
                  value={cryptoProvider}
                  onChange={(e) => setCryptoProvider(e.target.value as typeof cryptoProvider)}
                  className="w-full rounded-xl border border-white/[0.1] bg-[#0D0D0F] px-3 py-2.5 text-xs text-[#FAFAFA]"
                >
                  <option value="NOWPAYMENTS">NOWPayments</option>
                  <option value="COINBASE_COMMERCE">Coinbase Commerce</option>
                  <option value="DIRECT_WALLET">Wallet Direta</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#A1A1AA]">API Key (opcional)</label>
                <input
                  type="password"
                  value={cryptoApiKey}
                  onChange={(e) => setCryptoApiKey(e.target.value)}
                  placeholder="Chave do gateway"
                  className="w-full rounded-xl border border-white/[0.1] bg-[#0D0D0F] px-3 py-2.5 font-mono text-xs text-[#FAFAFA]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button
                type="submit"
                disabled={savingGw}
                className="flex-1 rounded-xl bg-[#FAFAFA] py-2.5 text-xs font-semibold text-[#09090B] hover:bg-white disabled:opacity-50"
              >
                {savingGw ? "Validando..." : "Salvar Wallet"}
              </button>
              {gateways?.crypto.connected && (
                <button
                  type="button"
                  onClick={() => handleDisconnectGateway("CRYPTO")}
                  className="rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-2.5 text-xs text-red-400"
                >
                  Remover
                </button>
              )}
            </div>
          </form>
        )}
      </AnimatedWindowModal>
    </div>
  );
}
