"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bitcoin,
  Building2,
  CheckCircle2,
  Coins,
  CreditCard,
  DollarSign,
  Landmark,
  Plus,
  QrCode,
  RefreshCw,
  Settings2,
  Sparkles,
  Trash2,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { AnimatedWindowModal, WizardStep } from "@/components/dashboard/ui/AnimatedWindowModal";
import {
  EmptyState,
  LoadingState,
  SectionHeader,
  StatCard,
  StatusBadge,
  ToastBanner,
} from "@/components/dashboard/ui/DashboardPrimitives";
import type {
  CryptoAsset,
  CryptoNetwork,
  DbFinanceSettings,
  DbPayoutAccount,
  DbWalletLedgerEntry,
  DbWithdrawalRequest,
  PayoutAccountType,
} from "@/server/db";

interface FinanceApiPayload {
  balances: {
    availableBrl: number;
    availableUsd: number;
    consolidatedAvailableBrl: number;
    pendingWithdrawalBrl: number;
    pendingWithdrawalUsd: number;
    totalWithdrawnBrl: number;
    totalWithdrawnUsd: number;
    lifetimeNetBrl: number;
    lifetimeNetUsd: number;
    usdToBrlRate: number;
    usdtToBrlRate: number;
  };
  analytics: {
    selectedMonth: string;
    availableMonths: string[];
    periodMetrics: {
      revenueBrl: number;
      revenueUsd: number;
      consolidatedRevenueBrl: number;
      previousConsolidatedBrl: number;
      growthPercent: number | null;
      paidOrdersCount: number;
      pendingOrdersCount: number;
      refundedOrdersCount: number;
      avgTicketConsolidatedBrl: number;
      conversionRatePercent: number;
    };
    monthlySeries: {
      month: string;
      label: string;
      brl: number;
      usd: number;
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
    categoryBreakdown: {
      type: string;
      label: string;
      units: number;
      consolidatedBrl: number;
      sharePercent: number;
    }[];
    topLicenses: {
      license: string;
      units: number;
      consolidatedBrl: number;
    }[];
    insights: {
      id: string;
      tone: "positive" | "opportunity" | "info";
      title: string;
      detail: string;
    }[];
    integrations: {
      mercadoPagoConfigured: boolean;
      stripeConfigured: boolean;
      cryptoPayoutConfigured: boolean;
      requiredEnvForLivePayouts: string[];
    };
  };
  financeSettings: DbFinanceSettings;
  payoutAccounts: DbPayoutAccount[];
  withdrawals: DbWithdrawalRequest[];
  ledger: DbWalletLedgerEntry[];
}

const WITHDRAW_STEPS: WizardStep[] = [
  { id: "dest", label: "Destino" },
  { id: "amount", label: "Valor & Moeda" },
  { id: "confirm", label: "Revisão" },
];

const CRYPTO_ASSETS: { asset: CryptoAsset; networks: CryptoNetwork[]; hint: string }[] = [
  { asset: "USDT", networks: ["TRC-20", "POLYGON", "ERC-20", "ARBITRUM", "BASE", "SOLANA"], hint: "Stablecoin 1:1 USD" },
  { asset: "USDC", networks: ["POLYGON", "BASE", "ARBITRUM", "ERC-20", "SOLANA"], hint: "Stablecoin 1:1 USD" },
  { asset: "BTC", networks: ["BITCOIN"], hint: "Rede Bitcoin nativa" },
  { asset: "ETH", networks: ["ERC-20", "BASE", "ARBITRUM"], hint: "Ethereum / L2" },
  { asset: "SOL", networks: ["SOLANA"], hint: "Rede Solana rápida" },
];

function fmtBrl(n: number): string {
  return `R$ ${n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtUsd(n: number): string {
  return `US$ ${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function FinanceWalletPanel({ onBalanceChanged }: { onBalanceChanged?: () => void }) {
  const [data, setData] = useState<FinanceApiPayload | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);

  // Modal: Withdraw Wizard
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawStep, setWithdrawStep] = useState(0);
  const [wdAccountId, setWdAccountId] = useState("");
  const [wdCurrency, setWdCurrency] = useState<"BRL" | "USD">("BRL");
  const [wdAmount, setWdAmount] = useState("");
  const [wdNotes, setWdNotes] = useState("");
  const [submittingWd, setSubmittingWd] = useState(false);

  // Modal: Accounts & Crypto Wallets Manager
  const [accountsOpen, setAccountsOpen] = useState(false);
  const [accTab, setAccTab] = useState<"LIST" | "NEW" | "SETTINGS">("LIST");
  const [newAccType, setNewAccType] = useState<PayoutAccountType>("PIX");
  const [accLabel, setAccLabel] = useState("");
  const [accHolder, setAccHolder] = useState("Marcelo Favilla (DUACE)");
  const [pixKeyType, setPixKeyType] = useState<"CPF" | "CNPJ" | "EMAIL" | "PHONE" | "RANDOM">("CPF");
  const [pixKey, setPixKey] = useState("");
  const [bankName, setBankName] = useState("");
  const [bankBranch, setBankBranch] = useState("");
  const [bankAccount, setBankAccount] = useState("");
  const [bankDoc, setBankDoc] = useState("");
  const [cryptoAsset, setCryptoAsset] = useState<CryptoAsset>("USDT");
  const [cryptoNetwork, setCryptoNetwork] = useState<CryptoNetwork>("TRC-20");
  const [walletAddress, setWalletAddress] = useState("");
  const [savingAcc, setSavingAcc] = useState(false);

  // Settings draft
  const [rateUsdBrl, setRateUsdBrl] = useState("5.80");
  const [rateUsdtBrl, setRateUsdtBrl] = useState("5.80");
  const [minBrl, setMinBrl] = useState("50");
  const [minUsd, setMinUsd] = useState("20");

  // Modal: Settle withdrawal with TX hash / PIX E2E ID
  const [settlingWd, setSettlingWd] = useState<DbWithdrawalRequest | null>(null);
  const [txHashInput, setTxHashInput] = useState("");

  const notify = (ok: boolean, text: string) => {
    setToast({ ok, text });
    setTimeout(() => setToast(null), 5000);
  };

  const loadFinance = useCallback(async (monthOverride?: string) => {
    setLoading(true);
    try {
      const m = monthOverride !== undefined ? monthOverride : selectedMonth;
      const query = m ? `?month=${encodeURIComponent(m)}` : "";
      const res = await fetch(`/api/admin/finance${query}`, { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as FinanceApiPayload;
        setData(json);
        if (!m && json.analytics?.selectedMonth) {
          setSelectedMonth(json.analytics.selectedMonth);
        }
        if (json.financeSettings) {
          setRateUsdBrl(String(json.financeSettings.usdToBrlRate));
          setRateUsdtBrl(String(json.financeSettings.usdtToBrlRate));
          setMinBrl(String(json.financeSettings.minWithdrawalBrl));
          setMinUsd(String(json.financeSettings.minWithdrawalUsd));
        }
      }
    } finally {
      setLoading(false);
    }
  }, [selectedMonth]);

  useEffect(() => {
    loadFinance();
  }, [loadFinance]);

  const openWithdrawWizard = () => {
    const defaultAcc =
      data?.payoutAccounts.find((a) => a.isDefault) || data?.payoutAccounts[0] || null;
    setWdAccountId(defaultAcc?.id || "");
    setWdCurrency(
      (data?.balances.availableBrl || 0) > 0 || (data?.balances.availableUsd || 0) === 0
        ? "BRL"
        : "USD"
    );
    setWdAmount("");
    setWdNotes("");
    setWithdrawStep(0);
    setWithdrawOpen(true);
  };

  const handleAddAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAcc(true);
    try {
      const res = await fetch("/api/admin/finance", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ADD_PAYOUT_ACCOUNT",
          type: newAccType,
          label: accLabel,
          holderName: accHolder,
          pixKeyType,
          pixKey,
          bankName,
          bankBranch,
          bankAccount,
          documentId: bankDoc,
          cryptoAsset,
          cryptoNetwork,
          walletAddress,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(false, json.error || "Erro ao cadastrar conta de saque.");
        return;
      }
      setAccLabel("");
      setPixKey("");
      setBankName("");
      setBankBranch("");
      setBankAccount("");
      setWalletAddress("");
      setAccTab("LIST");
      notify(true, "Conta / carteira cadastrada com segurança.");
      await loadFinance();
    } finally {
      setSavingAcc(false);
    }
  };

  const handleDeleteAccount = async (accountId: string) => {
    const res = await fetch("/api/admin/finance", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "DELETE_PAYOUT_ACCOUNT", accountId }),
    });
    if (res.ok) {
      notify(true, "Conta removida.");
      await loadFinance();
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAcc(true);
    try {
      const res = await fetch("/api/admin/finance", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "UPDATE_SETTINGS",
          usdToBrlRate: Number(rateUsdBrl),
          usdtToBrlRate: Number(rateUsdtBrl),
          minWithdrawalBrl: Number(minBrl),
          minWithdrawalUsd: Number(minUsd),
        }),
      });
      if (res.ok) {
        notify(true, "Parâmetros financeiros e câmbio atualizados.");
        await loadFinance();
      } else {
        const j = await res.json();
        notify(false, j.error || "Erro ao atualizar parâmetros.");
      }
    } finally {
      setSavingAcc(false);
    }
  };

  const handleRequestWithdrawal = async () => {
    setSubmittingWd(true);
    try {
      const res = await fetch("/api/admin/finance/withdrawals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payoutAccountId: wdAccountId,
          currency: wdCurrency,
          amount: Number(wdAmount),
          notes: wdNotes,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(false, json.error || "Erro ao solicitar saque.");
        return;
      }
      setWithdrawOpen(false);
      notify(
        true,
        `Solicitação ${json.withdrawal.referenceCode} criada e debitada do saldo com auditoria.`
      );
      await loadFinance();
      onBalanceChanged?.();
    } finally {
      setSubmittingWd(false);
    }
  };

  const handleSettleWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settlingWd) return;
    const res = await fetch(`/api/admin/finance/withdrawals/${settlingWd.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "MARK_COMPLETED",
        txHashOrReceipt: txHashInput,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(false, json.error || "Erro ao confirmar liquidação.");
      return;
    }
    setSettlingWd(null);
    setTxHashInput("");
    notify(true, `Saque ${settlingWd.referenceCode} marcado como liquidado.`);
    await loadFinance();
  };

  const handleCancelWithdrawal = async (wd: DbWithdrawalRequest) => {
    const res = await fetch(`/api/admin/finance/withdrawals/${wd.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "CANCEL" }),
    });
    if (res.ok) {
      notify(true, `Saque ${wd.referenceCode} cancelado e saldo restaurado.`);
      await loadFinance();
      onBalanceChanged?.();
    }
  };

  if (loading && !data) {
    return <LoadingState label="Carregando saldo, analytics de faturamento e carteiras..." />;
  }

  if (!data) {
    return (
      <EmptyState
        title="Não foi possível carregar o painel financeiro"
        description="Recarregue a página ou tente novamente."
      />
    );
  }

  const { balances, analytics, payoutAccounts, withdrawals, ledger } = data;
  const maxSeriesVal = Math.max(
    1,
    ...analytics.monthlySeries.map((s) => s.consolidatedBrl)
  );
  const selectedAccount = payoutAccounts.find((a) => a.id === wdAccountId) || null;
  const currentAvailable =
    wdCurrency === "BRL" ? balances.availableBrl : balances.availableUsd;
  const numericWdAmount = Number(wdAmount) || 0;
  const estimatedUsdt =
    selectedAccount?.type === "CRYPTO_WALLET" &&
    (selectedAccount.cryptoAsset === "USDT" || selectedAccount.cryptoAsset === "USDC")
      ? wdCurrency === "USD"
        ? numericWdAmount
        : numericWdAmount / (balances.usdtToBrlRate || 5.8)
      : null;

  return (
    <div className="space-y-6">
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

      {/* Header + Month Selector */}
      <SectionHeader
        breadcrumbs={["Comercial", "Financeiro, Saldo & Analytics"]}
        title="Carteira DUACE & Análise de Faturamento"
        description="Recebimentos via PIX, Cartão e Internacional consolidados no seu saldo com analytics real e saque para PIX, Banco ou Crypto Wallet."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedMonth}
              onChange={(e) => {
                setSelectedMonth(e.target.value);
                loadFinance(e.target.value);
              }}
              className="rounded-full border border-white/[0.1] bg-[#19191E] px-4 py-2 font-mono text-xs text-[#F5F5F5] outline-none focus:border-signal"
            >
              {analytics.availableMonths.map((m) => (
                <option key={m} value={m}>
                  Mês: {m}
                </option>
              ))}
              <option value="ALL">Todo o Período</option>
            </select>

            <button
              type="button"
              onClick={() => loadFinance()}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.1] bg-[#19191E] text-[#A1A1AA] hover:text-[#F5F5F5]"
              aria-label="Atualizar dados financeiros"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        }
      />

      {/* HERO WALLET CARD — REAL BALANCE & WITHDRAWAL ACTIONS */}
      <div className="relative overflow-hidden rounded-3xl border border-signal/25 bg-gradient-to-br from-[#19191E] via-[#151519] to-signal/[0.08] p-6 sm:p-7">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-signal/30 bg-signal/10 px-3 py-1 font-mono text-[10px] font-semibold tracking-wider text-signal uppercase">
              <Wallet className="h-3 w-3" /> Saldo Controlado (Super Admin DUACE)
            </div>
            <div className="mt-4 flex flex-wrap items-baseline gap-4">
              <div className="font-display text-3xl font-extrabold tracking-tight text-[#F5F5F5] sm:text-4xl">
                {fmtBrl(balances.consolidatedAvailableBrl)}
              </div>
              <span className="font-mono text-xs text-[#A1A1AA]">
                consolidado (USD/BRL {balances.usdToBrlRate.toFixed(2)})
              </span>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-4 font-mono text-xs">
              <span className="rounded-full border border-white/[0.08] bg-[#121215] px-3 py-1 text-emerald-300">
                Brasil: {fmtBrl(balances.availableBrl)}
              </span>
              <span className="rounded-full border border-white/[0.08] bg-[#121215] px-3 py-1 text-bronze-soft">
                Internacional: {fmtUsd(balances.availableUsd)}
              </span>
              {balances.pendingWithdrawalBrl + balances.pendingWithdrawalUsd > 0 && (
                <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-amber-200">
                  Em saque: {fmtBrl(balances.pendingWithdrawalBrl)} /{" "}
                  {fmtUsd(balances.pendingWithdrawalUsd)}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={openWithdrawWizard}
              className="inline-flex items-center gap-2 rounded-full bg-signal px-5 py-3 text-xs font-semibold text-[#0B0B0C] shadow-[0_10px_30px_-8px_rgba(255,107,0,0.65)] transition-all hover:bg-signal-hover"
            >
              <ArrowUpRight className="h-4 w-4" />
              Sacar / Transferir Crypto
            </button>
            <button
              type="button"
              onClick={() => {
                setAccTab(payoutAccounts.length === 0 ? "NEW" : "LIST");
                setAccountsOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-[#121215] px-5 py-3 text-xs font-medium text-[#F5F5F5] transition-colors hover:border-white/25"
            >
              <Bitcoin className="h-4 w-4 text-bronze-soft" />
              Contas &amp; Wallets ({payoutAccounts.length})
            </button>
          </div>
        </div>
      </div>

      {/* PERIOD REAL KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Faturamento no Período"
          value={fmtBrl(analytics.periodMetrics.consolidatedRevenueBrl)}
          hint={
            analytics.periodMetrics.growthPercent !== null
              ? `${analytics.periodMetrics.growthPercent >= 0 ? "+" : ""}${analytics.periodMetrics.growthPercent}% vs. mês anterior`
              : `${fmtBrl(analytics.periodMetrics.revenueBrl)} + ${fmtUsd(analytics.periodMetrics.revenueUsd)}`
          }
          icon={<TrendingUp className="h-4 w-4" />}
          accent="signal"
        />
        <StatCard
          label="Ticket Médio Real"
          value={fmtBrl(analytics.periodMetrics.avgTicketConsolidatedBrl)}
          hint={`${analytics.periodMetrics.paidOrdersCount} pedido(s) pagos`}
          icon={<DollarSign className="h-4 w-4" />}
          accent="emerald"
        />
        <StatCard
          label="Taxa de Conversão"
          value={`${analytics.periodMetrics.conversionRatePercent}%`}
          hint={`${analytics.periodMetrics.pendingOrdersCount} pendente(s) • ${analytics.periodMetrics.refundedOrdersCount} estorno(s)`}
          icon={<BarChart3 className="h-4 w-4" />}
        />
        <StatCard
          label="Total Já Sacado"
          value={fmtBrl(balances.totalWithdrawnBrl)}
          hint={`Internacional sacado: ${fmtUsd(balances.totalWithdrawnUsd)}`}
          icon={<Coins className="h-4 w-4" />}
          accent="bronze"
        />
      </div>

      {/* CHARTS + INSIGHTS ("O QUE ESTÁ DANDO CERTO") */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* 6-Month Bar Chart */}
        <div className="rounded-3xl border border-white/[0.08] bg-[#19191E] p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-[#F5F5F5]">
                Evolução do Faturamento (6 meses)
              </h3>
              <p className="text-xs text-[#71717A]">
                Receita consolidada em BRL de pedidos confirmados via webhook
              </p>
            </div>
            <StatusBadge status="neutral" label="100% Real" />
          </div>

          <div className="mt-6 flex h-48 items-end justify-between gap-3 px-1">
            {analytics.monthlySeries.map((pt) => {
              const pct = Math.max(4, Math.round((pt.consolidatedBrl / maxSeriesVal) * 100));
              const isSelected = pt.month === selectedMonth;
              return (
                <button
                  key={pt.month}
                  type="button"
                  onClick={() => {
                    setSelectedMonth(pt.month);
                    loadFinance(pt.month);
                  }}
                  className="group flex h-full flex-1 flex-col items-center justify-end gap-2"
                >
                  <span className="font-mono text-[10px] text-[#A1A1AA] opacity-80 group-hover:text-signal">
                    {pt.consolidatedBrl > 0 ? `R$${Math.round(pt.consolidatedBrl)}` : "R$0"}
                  </span>
                  <div className="flex w-full flex-1 items-end">
                    <div
                      style={{ height: `${pt.consolidatedBrl > 0 ? pct : 4}%` }}
                      className={`w-full rounded-t-xl transition-all ${
                        isSelected
                          ? "bg-signal shadow-[0_0_20px_rgba(255,107,0,0.4)]"
                          : pt.consolidatedBrl > 0
                            ? "bg-white/[0.16] group-hover:bg-signal/70"
                            : "bg-white/[0.05]"
                      }`}
                    />
                  </div>
                  <span
                    className={`font-mono text-[10px] ${
                      isSelected ? "font-bold text-signal" : "text-[#71717A]"
                    }`}
                  >
                    {pt.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Real Automated Insights */}
        <div className="rounded-3xl border border-white/[0.08] bg-[#19191E] p-6 lg:col-span-5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-signal" />
            <h3 className="font-display text-base font-bold text-[#F5F5F5]">
              O que está dando certo
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-[#71717A]">
            Diagnóstico automático baseado nas vendas reais da sua loja
          </p>

          <div className="mt-4 space-y-2.5">
            {analytics.insights.map((ins) => (
              <div
                key={ins.id}
                className={`rounded-2xl border p-3.5 text-xs ${
                  ins.tone === "positive"
                    ? "border-emerald-500/25 bg-emerald-500/[0.07]"
                    : ins.tone === "opportunity"
                      ? "border-signal/30 bg-signal/[0.07]"
                      : "border-white/[0.08] bg-[#121215]"
                }`}
              >
                <div className="font-semibold text-[#F5F5F5]">{ins.title}</div>
                <p className="mt-1 leading-relaxed text-[#A1A1AA]">{ins.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* TOP PRODUCTS + PAYMENT METHODS & CATEGORIES */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Top Selling Products */}
        <div className="rounded-3xl border border-white/[0.08] bg-[#19191E] p-6 lg:col-span-7">
          <h3 className="font-display text-base font-bold text-[#F5F5F5]">
            O que está vendendo mais
          </h3>
          <p className="mt-0.5 text-xs text-[#71717A]">
            Ranking real por faturamento gerado no período selecionado
          </p>

          {analytics.topProducts.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="Sem vendas liquidadas no período"
                description="Beats, Plugins, Sound Kits e serviços pagos aparecerão ranqueados aqui automaticamente."
              />
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {analytics.topProducts.map((item, idx) => (
                <div
                  key={item.productId}
                  className="rounded-2xl border border-white/[0.06] bg-[#121215] p-3.5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-signal/15 font-mono text-xs font-bold text-signal">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-[#F5F5F5]">
                          {item.title}
                        </div>
                        <div className="font-mono text-[10px] text-[#71717A]">
                          {item.type} • {item.units} venda(s)
                        </div>
                      </div>
                    </div>
                    <div className="text-right font-mono">
                      <div className="text-xs font-bold text-[#F5F5F5]">
                        {fmtBrl(item.consolidatedBrl)}
                      </div>
                      <div className="text-[10px] text-signal">{item.sharePercent}%</div>
                    </div>
                  </div>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="h-full rounded-full bg-signal"
                      style={{ width: `${Math.max(4, item.sharePercent)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Payment Methods & Gateways Status */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-3xl border border-white/[0.08] bg-[#19191E] p-6">
            <h3 className="font-display text-base font-bold text-[#F5F5F5]">
              Canais de Recebimento
            </h3>
            <p className="mt-0.5 text-xs text-[#71717A]">
              PIX, Cartão de Crédito e Pagamentos Internacionais
            </p>

            {analytics.paymentMethods.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-white/[0.08] bg-[#121215] p-4 text-xs text-[#71717A]">
                Aguardando primeira venda confirmada para exibir distribuição entre PIX, Cartão e Stripe USD.
              </div>
            ) : (
              <div className="mt-4 space-y-2.5">
                {analytics.paymentMethods.map((pm) => (
                  <div
                    key={pm.key}
                    className="flex items-center justify-between rounded-2xl border border-white/[0.06] bg-[#121215] px-4 py-3 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-[#F5F5F5]">{pm.label}</div>
                      <div className="font-mono text-[10px] text-[#71717A]">
                        {pm.orders} pedido(s) • {pm.sharePercent}%
                      </div>
                    </div>
                    <div className="font-mono font-bold text-signal">
                      {fmtBrl(pm.consolidatedBrl)}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Honest Gateway Status Badges */}
            <div className="mt-4 space-y-2 border-t border-white/[0.08] pt-4 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="text-[#A1A1AA]">Mercado Pago (PIX &amp; Cartão BR)</span>
                <StatusBadge
                  status={analytics.integrations.mercadoPagoConfigured ? "success" : "warning"}
                  label={analytics.integrations.mercadoPagoConfigured ? "Ativo" : "Aguardando chave"}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#A1A1AA]">Stripe (Cartão Internacional / USD)</span>
                <StatusBadge
                  status={analytics.integrations.stripeConfigured ? "success" : "warning"}
                  label={analytics.integrations.stripeConfigured ? "Ativo" : "Aguardando chave"}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#A1A1AA]">Liquidação Crypto Automática (API)</span>
                <StatusBadge
                  status={analytics.integrations.cryptoPayoutConfigured ? "success" : "neutral"}
                  label={
                    analytics.integrations.cryptoPayoutConfigured
                      ? "API Conectada"
                      : "Liquidação Manual Auditada"
                  }
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* WITHDRAWALS & LEDGER HISTORY */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Withdrawals */}
        <div className="rounded-3xl border border-white/[0.08] bg-[#19191E] p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-[#F5F5F5]">
                Solicitações de Saque &amp; Crypto
              </h3>
              <p className="text-xs text-[#71717A]">
                Acompanhe retiradas para PIX, Banco e Wallets Crypto
              </p>
            </div>
            <button
              type="button"
              onClick={openWithdrawWizard}
              className="inline-flex items-center gap-1 rounded-full bg-white/[0.08] px-3 py-1.5 text-[11px] font-medium text-[#F5F5F5] hover:bg-signal hover:text-[#0B0B0C]"
            >
              <Plus className="h-3.5 w-3.5" /> Novo Saque
            </button>
          </div>

          <div className="mt-4 space-y-2.5">
            {withdrawals.length === 0 ? (
              <EmptyState
                title="Nenhum saque solicitado ainda"
                description="Cadastre sua chave PIX ou Wallet Crypto e solicite retiradas diretamente do saldo."
              />
            ) : (
              withdrawals.map((wd) => (
                <div
                  key={wd.id}
                  className="rounded-2xl border border-white/[0.06] bg-[#121215] p-4 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[#F5F5F5]">
                        {wd.referenceCode}
                      </span>
                      <StatusBadge
                        status={
                          wd.status === "COMPLETED"
                            ? "success"
                            : wd.status === "CANCELLED"
                              ? "danger"
                              : "warning"
                        }
                        label={
                          wd.status === "COMPLETED"
                            ? "Liquidado"
                            : wd.status === "CANCELLED"
                              ? "Cancelado"
                              : "Pendente"
                        }
                      />
                    </div>
                    <span className="font-mono text-sm font-bold text-signal">
                      {wd.currency === "BRL" ? fmtBrl(wd.amount) : fmtUsd(wd.amount)}
                    </span>
                  </div>

                  <div className="mt-1.5 text-[11px] text-[#A1A1AA]">
                    {wd.destinationLabel} — {wd.destinationDetails}
                  </div>
                  {wd.estimatedCryptoAmount && wd.cryptoAsset && (
                    <div className="mt-1 font-mono text-[10px] text-bronze-soft">
                      Estimativa: ~{wd.estimatedCryptoAmount} {wd.cryptoAsset} ({wd.cryptoNetwork})
                    </div>
                  )}
                  {wd.txHashOrReceipt && (
                    <div className="mt-1 truncate font-mono text-[10px] text-emerald-300">
                      Comprovante/TX: {wd.txHashOrReceipt}
                    </div>
                  )}

                  {wd.status === "PENDING_EXECUTION" && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3">
                      <button
                        type="button"
                        onClick={() => {
                          setSettlingWd(wd);
                          setTxHashInput("");
                        }}
                        className="rounded-full bg-emerald-500/20 px-3 py-1.5 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/30"
                      >
                        Confirmar TX / Comprovante
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCancelWithdrawal(wd)}
                        className="rounded-full border border-red-500/25 bg-red-500/10 px-3 py-1.5 text-[11px] text-red-300 hover:bg-red-500/20"
                      >
                        Cancelar &amp; Estornar Saldo
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Ledger */}
        <div className="rounded-3xl border border-white/[0.08] bg-[#19191E] p-6">
          <h3 className="font-display text-base font-bold text-[#F5F5F5]">
            Extrato da Carteira (Ledger)
          </h3>
          <p className="text-xs text-[#71717A]">
            Movimentações auditadas de vendas, estornos e saques
          </p>

          <div className="mt-4 max-h-[380px] space-y-2 overflow-y-auto pr-1">
            {ledger.length === 0 ? (
              <EmptyState
                title="Extrato vazio"
                description="Cada pagamento confirmado via webhook e cada saque gerará um registro contábil imutável aqui."
              />
            ) : (
              ledger.map((entry) => {
                const isCredit = entry.netAmount >= 0;
                return (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-[#121215] px-4 py-3 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                          isCredit
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-signal/15 text-signal"
                        }`}
                      >
                        {isCredit ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-medium text-[#F5F5F5]">
                          {entry.description}
                        </div>
                        <div className="font-mono text-[10px] text-[#71717A]">
                          {entry.referenceLabel} • {entry.paymentMethod} •{" "}
                          {new Date(entry.createdAt).toLocaleString("pt-BR")}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 font-mono font-bold ${
                        isCredit ? "text-emerald-300" : "text-signal"
                      }`}
                    >
                      {isCredit ? "+" : "-"}
                      {entry.currency === "BRL"
                        ? fmtBrl(Math.abs(entry.netAmount))
                        : fmtUsd(Math.abs(entry.netAmount))}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* ==================== ANIMATED WINDOW 1: 3-STEP WITHDRAWAL / CRYPTO TRANSFER WIZARD ==================== */}
      <AnimatedWindowModal
        open={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        eyebrow={`SAQUE & TRANSFERÊNCIA // PASSO ${withdrawStep + 1} DE 3`}
        title="Retirar Saldo ou Transferir para Crypto Wallet"
        subtitle="Retirada auditada diretamente do seu saldo real acumulado em vendas."
        icon={<Wallet className="h-5 w-5" />}
        size="lg"
        steps={WITHDRAW_STEPS}
        currentStep={withdrawStep}
        onStepClick={(idx) => setWithdrawStep(idx)}
        footer={
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() =>
                withdrawStep === 0 ? setWithdrawOpen(false) : setWithdrawStep((s) => s - 1)
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#121215] px-4 py-2.5 text-xs text-[#A1A1AA] hover:text-[#F5F5F5]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {withdrawStep === 0 ? "Cancelar" : "Voltar"}
            </button>

            {withdrawStep < 2 ? (
              <button
                type="button"
                disabled={
                  (withdrawStep === 0 && !wdAccountId) ||
                  (withdrawStep === 1 && (numericWdAmount <= 0 || numericWdAmount > currentAvailable))
                }
                onClick={() => setWithdrawStep((s) => s + 1)}
                className="inline-flex items-center gap-1.5 rounded-full bg-signal px-6 py-2.5 text-xs font-semibold text-[#0B0B0C] hover:bg-signal-hover disabled:opacity-40"
              >
                Próximo Passo <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submittingWd || !selectedAccount || numericWdAmount <= 0 || numericWdAmount > currentAvailable}
                onClick={handleRequestWithdrawal}
                className="inline-flex items-center gap-1.5 rounded-full bg-signal px-6 py-2.5 text-xs font-semibold text-[#0B0B0C] hover:bg-signal-hover disabled:opacity-40"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {submittingWd ? "Processando..." : "Confirmar Solicitação de Saque"}
              </button>
            )}
          </div>
        }
      >
        {/* STEP 1: DESTINATION */}
        {withdrawStep === 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#F5F5F5]">
                Selecione a conta PIX, Bancária ou Crypto Wallet de destino
              </span>
              <button
                type="button"
                onClick={() => {
                  setWithdrawOpen(false);
                  setAccTab("NEW");
                  setAccountsOpen(true);
                }}
                className="font-mono text-[11px] text-signal hover:underline"
              >
                + Nova Conta / Wallet
              </button>
            </div>

            {payoutAccounts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/[0.14] bg-[#19191E] p-6 text-center">
                <p className="text-sm font-semibold text-[#F5F5F5]">
                  Nenhuma conta ou Crypto Wallet cadastrada ainda
                </p>
                <p className="mt-1 text-xs text-[#71717A]">
                  Cadastre sua chave PIX, conta bancária ou endereço USDT/USDC/BTC/ETH/SOL primeiro.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setWithdrawOpen(false);
                    setAccTab("NEW");
                    setAccountsOpen(true);
                  }}
                  className="mt-4 inline-flex items-center gap-2 rounded-full bg-signal px-5 py-2.5 text-xs font-semibold text-[#0B0B0C]"
                >
                  <Plus className="h-4 w-4" /> Cadastrar Conta ou Wallet
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {payoutAccounts.map((acc) => {
                  const selected = wdAccountId === acc.id;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => setWdAccountId(acc.id)}
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-all ${
                        selected
                          ? "border-signal bg-signal/10"
                          : "border-white/[0.08] bg-[#19191E] hover:border-white/[0.18]"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                            selected
                              ? "bg-signal text-[#0B0B0C]"
                              : "bg-[#121215] text-[#A1A1AA]"
                          }`}
                        >
                          {acc.type === "CRYPTO_WALLET" ? (
                            <Bitcoin className="h-5 w-5" />
                          ) : acc.type === "PIX" ? (
                            <QrCode className="h-5 w-5" />
                          ) : (
                            <Landmark className="h-5 w-5" />
                          )}
                        </span>
                        <div>
                          <div className="text-xs font-bold text-[#F5F5F5]">{acc.label}</div>
                          <div className="font-mono text-[11px] text-[#A1A1AA]">
                            {acc.type === "CRYPTO_WALLET"
                              ? `${acc.cryptoAsset} (${acc.cryptoNetwork}) • ${acc.walletAddress?.slice(0, 10)}...${acc.walletAddress?.slice(-6)}`
                              : acc.type === "PIX"
                                ? `PIX (${acc.pixKeyType}): ${acc.pixKey}`
                                : `${acc.bankName} • Ag ${acc.bankBranch} • CC ${acc.bankAccount}`}
                          </div>
                        </div>
                      </div>
                      {acc.isDefault && <StatusBadge status="signal" label="Padrão" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* STEP 2: AMOUNT & CURRENCY */}
        {withdrawStep === 1 && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setWdCurrency("BRL")}
                className={`rounded-2xl border p-4 text-left transition-all ${
                  wdCurrency === "BRL"
                    ? "border-signal bg-signal/10"
                    : "border-white/[0.08] bg-[#19191E]"
                }`}
              >
                <div className="font-mono text-[10px] text-[#71717A] uppercase">Saldo Brasil</div>
                <div className="mt-1 font-display text-xl font-bold text-[#F5F5F5]">
                  {fmtBrl(balances.availableBrl)}
                </div>
              </button>
              <button
                type="button"
                onClick={() => setWdCurrency("USD")}
                className={`rounded-2xl border p-4 text-left transition-all ${
                  wdCurrency === "USD"
                    ? "border-signal bg-signal/10"
                    : "border-white/[0.08] bg-[#19191E]"
                }`}
              >
                <div className="font-mono text-[10px] text-[#71717A] uppercase">
                  Saldo Internacional
                </div>
                <div className="mt-1 font-display text-xl font-bold text-bronze-soft">
                  {fmtUsd(balances.availableUsd)}
                </div>
              </button>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#19191E] p-4">
              <label className="block font-mono text-[10px] text-[#71717A] uppercase">
                Valor do Saque ({wdCurrency})
              </label>
              <div className="mt-2 flex items-center gap-2">
                <span className="font-mono text-xl font-bold text-signal">
                  {wdCurrency === "BRL" ? "R$" : "US$"}
                </span>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={wdAmount}
                  onChange={(e) => setWdAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full bg-transparent font-display text-3xl font-bold text-[#F5F5F5] outline-none"
                />
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {[0.25, 0.5, 1].map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    disabled={currentAvailable <= 0}
                    onClick={() =>
                      setWdAmount(String(Math.round(currentAvailable * ratio * 100) / 100))
                    }
                    className="rounded-full border border-white/[0.1] bg-[#121215] px-3 py-1 font-mono text-[11px] text-[#A1A1AA] hover:border-signal hover:text-signal disabled:opacity-40"
                  >
                    {ratio === 1 ? "Sacar Tudo (100%)" : `${ratio * 100}%`}
                  </button>
                ))}
              </div>

              {numericWdAmount > currentAvailable && (
                <p className="mt-2.5 text-xs text-red-400">
                  Valor acima do saldo real disponível em {wdCurrency} (
                  {wdCurrency === "BRL" ? fmtBrl(currentAvailable) : fmtUsd(currentAvailable)}).
                </p>
              )}

              {estimatedUsdt !== null && numericWdAmount > 0 && (
                <div className="mt-3 rounded-xl border border-bronze/30 bg-bronze/10 px-3 py-2 font-mono text-xs text-bronze-soft">
                  Conversão estimada: ~{estimatedUsdt.toFixed(2)} {selectedAccount?.cryptoAsset} (rede{" "}
                  {selectedAccount?.cryptoNetwork})
                </div>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-[#A1A1AA]">Observação interna (opcional)</label>
              <input
                value={wdNotes}
                onChange={(e) => setWdNotes(e.target.value)}
                placeholder="Ex.: Retirada mensal de Beats — Dezembro"
                className="w-full rounded-2xl border border-white/[0.1] bg-[#121215] px-4 py-2.5 text-xs text-[#F5F5F5]"
              />
            </div>
          </div>
        )}

        {/* STEP 3: REVIEW & HONEST EXECUTION MODE */}
        {withdrawStep === 2 && selectedAccount && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-white/[0.08] bg-[#19191E] p-5 space-y-3 text-xs">
              <div className="flex justify-between border-b border-white/[0.06] pb-3">
                <span className="text-[#71717A]">Valor solicitado</span>
                <span className="font-mono text-base font-bold text-signal">
                  {wdCurrency === "BRL" ? fmtBrl(numericWdAmount) : fmtUsd(numericWdAmount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#71717A]">Destino</span>
                <span className="font-semibold text-[#F5F5F5]">{selectedAccount.label}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#71717A]">Tipo</span>
                <span className="font-mono text-[#A1A1AA]">{selectedAccount.type}</span>
              </div>
              {selectedAccount.type === "CRYPTO_WALLET" && (
                <div className="flex justify-between gap-4">
                  <span className="text-[#71717A]">Endereço Crypto</span>
                  <span className="break-all text-right font-mono text-[11px] text-bronze-soft">
                    {selectedAccount.walletAddress}
                  </span>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-amber-500/25 bg-amber-500/[0.07] p-4 text-xs text-amber-100/90">
              <div className="font-semibold text-amber-200">
                Transparência de Liquidação
              </div>
              <p className="mt-1 leading-relaxed text-[#A1A1AA]">
                O valor será reservado e debitado imediatamente no seu Ledger auditado.{" "}
                {selectedAccount.type === "CRYPTO_WALLET" && !analytics.integrations.cryptoPayoutConfigured
                  ? "Como nenhuma API de custódia Crypto (CRYPTO_PAYOUT_API_KEY) está conectada no .env, a ordem ficará em 'Pendente' para você liquidar na sua exchange/wallet e registrar o TX Hash on-chain."
                  : "Após a confirmação, você poderá anexar o comprovante PIX ou TX Hash da blockchain para fechar a conciliação contábil."}
              </p>
            </div>
          </div>
        )}
      </AnimatedWindowModal>

      {/* ==================== ANIMATED WINDOW 2: PAYOUT ACCOUNTS, CRYPTO WALLETS & FX SETTINGS ==================== */}
      <AnimatedWindowModal
        open={accountsOpen}
        onClose={() => setAccountsOpen(false)}
        eyebrow="CARTEIRAS & CONTAS DE SAQUE"
        title="Gerenciar PIX, Banco & Crypto Wallets"
        subtitle="Cadastre onde você deseja receber os saques do seu faturamento."
        icon={<CreditCard className="h-5 w-5" />}
        size="lg"
      >
        <div className="mb-5 flex flex-wrap gap-2">
          {[
            { id: "LIST", label: `Minhas Contas (${payoutAccounts.length})`, icon: <Wallet className="h-3.5 w-3.5" /> },
            { id: "NEW", label: "+ Nova Conta / Wallet", icon: <Plus className="h-3.5 w-3.5" /> },
            { id: "SETTINGS", label: "Câmbio & Limites", icon: <Settings2 className="h-3.5 w-3.5" /> },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setAccTab(t.id as "LIST" | "NEW" | "SETTINGS")}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition-colors ${
                accTab === t.id
                  ? "bg-signal text-[#0B0B0C] font-semibold"
                  : "border border-white/[0.08] bg-[#19191E] text-[#A1A1AA] hover:text-[#F5F5F5]"
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {accTab === "LIST" && (
          <div className="space-y-2.5">
            {payoutAccounts.length === 0 ? (
              <EmptyState
                title="Nenhuma conta cadastrada"
                description="Adicione uma chave PIX, conta bancária ou wallet USDT/USDC/BTC/ETH/SOL."
              />
            ) : (
              payoutAccounts.map((acc) => (
                <div
                  key={acc.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#19191E] p-4 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#F5F5F5]">{acc.label}</span>
                      <StatusBadge status="neutral" label={acc.type} />
                      {acc.isDefault && <StatusBadge status="signal" label="Padrão" />}
                    </div>
                    <div className="mt-1 truncate font-mono text-[11px] text-[#A1A1AA]">
                      {acc.type === "CRYPTO_WALLET"
                        ? `${acc.cryptoAsset} (${acc.cryptoNetwork}) — ${acc.walletAddress}`
                        : acc.type === "PIX"
                          ? `PIX (${acc.pixKeyType}): ${acc.pixKey}`
                          : `${acc.bankName} • Ag ${acc.bankBranch} • CC ${acc.bankAccount}`}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteAccount(acc.id)}
                    className="rounded-full border border-red-500/25 bg-red-500/10 p-2 text-red-300 hover:bg-red-500/20"
                    aria-label="Remover conta"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {accTab === "NEW" && (
          <form onSubmit={handleAddAccount} className="space-y-4">
            <div className="grid grid-cols-3 gap-2.5">
              {(
                [
                  { id: "PIX", label: "Chave PIX", icon: <QrCode className="h-4 w-4" /> },
                  { id: "CRYPTO_WALLET", label: "Crypto Wallet", icon: <Bitcoin className="h-4 w-4" /> },
                  { id: "BANK_TRANSFER", label: "Banco TED/DOC", icon: <Building2 className="h-4 w-4" /> },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setNewAccType(opt.id)}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3.5 text-xs font-semibold transition-all ${
                    newAccType === opt.id
                      ? "border-signal bg-signal/12 text-[#F5F5F5]"
                      : "border-white/[0.08] bg-[#19191E] text-[#A1A1AA] hover:border-white/[0.16]"
                  }`}
                >
                  <span className={newAccType === opt.id ? "text-signal" : "text-[#71717A]"}>
                    {opt.icon}
                  </span>
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-[#A1A1AA]">Apelido da Conta *</label>
                <input
                  required
                  value={accLabel}
                  onChange={(e) => setAccLabel(e.target.value)}
                  placeholder={
                    newAccType === "CRYPTO_WALLET"
                      ? "Ex.: Ledger USDT / MetaMask"
                      : "Ex.: Conta PJ DUACE"
                  }
                  className="w-full rounded-xl border border-white/[0.1] bg-[#121215] px-3.5 py-2.5 text-xs text-[#F5F5F5]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#A1A1AA]">Titular</label>
                <input
                  required
                  value={accHolder}
                  onChange={(e) => setAccHolder(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.1] bg-[#121215] px-3.5 py-2.5 text-xs text-[#F5F5F5]"
                />
              </div>
            </div>

            {newAccType === "PIX" && (
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs text-[#A1A1AA]">Tipo da Chave</label>
                  <select
                    value={pixKeyType}
                    onChange={(e) => setPixKeyType(e.target.value as typeof pixKeyType)}
                    className="w-full rounded-xl border border-white/[0.1] bg-[#121215] px-3 py-2.5 text-xs text-[#F5F5F5]"
                  >
                    <option value="CPF">CPF</option>
                    <option value="CNPJ">CNPJ</option>
                    <option value="EMAIL">E-mail</option>
                    <option value="PHONE">Celular</option>
                    <option value="RANDOM">Chave Aleatória</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs text-[#A1A1AA]">Chave PIX *</label>
                  <input
                    required
                    value={pixKey}
                    onChange={(e) => setPixKey(e.target.value)}
                    placeholder="Digite sua chave PIX..."
                    className="w-full rounded-xl border border-white/[0.1] bg-[#121215] px-3.5 py-2.5 font-mono text-xs text-[#F5F5F5]"
                  />
                </div>
              </div>
            )}

            {newAccType === "BANK_TRANSFER" && (
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  required
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="Nome do Banco (ex.: Itaú, Nubank)"
                  className="rounded-xl border border-white/[0.1] bg-[#121215] px-3.5 py-2.5 text-xs text-[#F5F5F5]"
                />
                <input
                  value={bankDoc}
                  onChange={(e) => setBankDoc(e.target.value)}
                  placeholder="CPF / CNPJ"
                  className="rounded-xl border border-white/[0.1] bg-[#121215] px-3.5 py-2.5 font-mono text-xs text-[#F5F5F5]"
                />
                <input
                  required
                  value={bankBranch}
                  onChange={(e) => setBankBranch(e.target.value)}
                  placeholder="Agência"
                  className="rounded-xl border border-white/[0.1] bg-[#121215] px-3.5 py-2.5 font-mono text-xs text-[#F5F5F5]"
                />
                <input
                  required
                  value={bankAccount}
                  onChange={(e) => setBankAccount(e.target.value)}
                  placeholder="Número da Conta com dígito"
                  className="rounded-xl border border-white/[0.1] bg-[#121215] px-3.5 py-2.5 font-mono text-xs text-[#F5F5F5]"
                />
              </div>
            )}

            {newAccType === "CRYPTO_WALLET" && (
              <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs text-[#A1A1AA]">Moeda Crypto</label>
                    <select
                      value={cryptoAsset}
                      onChange={(e) => {
                        const nextAsset = e.target.value as CryptoAsset;
                        setCryptoAsset(nextAsset);
                        const match = CRYPTO_ASSETS.find((c) => c.asset === nextAsset);
                        if (match) setCryptoNetwork(match.networks[0]);
                      }}
                      className="w-full rounded-xl border border-white/[0.1] bg-[#121215] px-3 py-2.5 font-mono text-xs text-[#F5F5F5]"
                    >
                      {CRYPTO_ASSETS.map((c) => (
                        <option key={c.asset} value={c.asset}>
                          {c.asset} — {c.hint}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-[#A1A1AA]">Rede (Network)</label>
                    <select
                      value={cryptoNetwork}
                      onChange={(e) => setCryptoNetwork(e.target.value as CryptoNetwork)}
                      className="w-full rounded-xl border border-white/[0.1] bg-[#121215] px-3 py-2.5 font-mono text-xs text-[#F5F5F5]"
                    >
                      {(
                        CRYPTO_ASSETS.find((c) => c.asset === cryptoAsset)?.networks || ["TRC-20"]
                      ).map((net) => (
                        <option key={net} value={net}>
                          {net}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs text-[#A1A1AA]">
                    Endereço da Wallet ({cryptoAsset} — {cryptoNetwork}) *
                  </label>
                  <input
                    required
                    value={walletAddress}
                    onChange={(e) => setWalletAddress(e.target.value)}
                    placeholder={
                      cryptoNetwork === "TRC-20"
                        ? "T... (34 caracteres TRON)"
                        : cryptoNetwork === "BITCOIN"
                          ? "bc1... (endereço Bitcoin)"
                          : cryptoNetwork === "SOLANA"
                            ? "Endereço Solana Base58"
                            : "0x... (42 caracteres EVM)"
                    }
                    className="w-full rounded-xl border border-white/[0.1] bg-[#121215] px-3.5 py-2.5 font-mono text-xs text-[#F5F5F5]"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={savingAcc}
              className="w-full rounded-full bg-signal py-3 text-xs font-semibold text-[#0B0B0C] hover:bg-signal-hover disabled:opacity-50"
            >
              {savingAcc ? "Validando e salvando..." : "Salvar Conta / Crypto Wallet"}
            </button>
          </form>
        )}

        {accTab === "SETTINGS" && (
          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-[#A1A1AA]">
                  Taxa de Conversão USD → BRL (Visão Consolidada)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  value={rateUsdBrl}
                  onChange={(e) => setRateUsdBrl(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.1] bg-[#121215] px-3.5 py-2.5 font-mono text-xs text-[#F5F5F5]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#A1A1AA]">
                  Cotação USDT/USDC → BRL (Estimativa Crypto)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  value={rateUsdtBrl}
                  onChange={(e) => setRateUsdtBrl(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.1] bg-[#121215] px-3.5 py-2.5 font-mono text-xs text-[#F5F5F5]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#A1A1AA]">Saque Mínimo (BRL)</label>
                <input
                  type="number"
                  min="1"
                  value={minBrl}
                  onChange={(e) => setMinBrl(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.1] bg-[#121215] px-3.5 py-2.5 font-mono text-xs text-[#F5F5F5]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#A1A1AA]">Saque Mínimo (USD)</label>
                <input
                  type="number"
                  min="1"
                  value={minUsd}
                  onChange={(e) => setMinUsd(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.1] bg-[#121215] px-3.5 py-2.5 font-mono text-xs text-[#F5F5F5]"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={savingAcc}
              className="w-full rounded-full bg-signal py-3 text-xs font-semibold text-[#0B0B0C] hover:bg-signal-hover"
            >
              Salvar Parâmetros Financeiros
            </button>
          </form>
        )}
      </AnimatedWindowModal>

      {/* ==================== ANIMATED WINDOW 3: CONFIRM SETTLEMENT TX HASH / PIX RECEIPT ==================== */}
      <AnimatedWindowModal
        open={Boolean(settlingWd)}
        onClose={() => setSettlingWd(null)}
        eyebrow="CONCILIAÇÃO DE SAQUE"
        title={settlingWd ? `Confirmar Liquidação ${settlingWd.referenceCode}` : ""}
        subtitle="Cole o TX Hash da blockchain ou o ID E2E do comprovante PIX/bancário."
        icon={<CheckCircle2 className="h-5 w-5" />}
        size="md"
      >
        {settlingWd && (
          <form onSubmit={handleSettleWithdrawal} className="space-y-4">
            <div className="rounded-2xl border border-white/[0.08] bg-[#19191E] p-4 text-xs">
              <div className="font-semibold text-[#F5F5F5]">
                {settlingWd.currency === "BRL"
                  ? fmtBrl(settlingWd.amount)
                  : fmtUsd(settlingWd.amount)}{" "}
                → {settlingWd.destinationLabel}
              </div>
              <div className="mt-1 font-mono text-[11px] text-[#71717A]">
                {settlingWd.destinationDetails}
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-[#A1A1AA]">
                TX Hash (Blockchain) ou ID Comprovante PIX *
              </label>
              <input
                required
                minLength={4}
                value={txHashInput}
                onChange={(e) => setTxHashInput(e.target.value)}
                placeholder="Ex.: 0x9f3c... ou E123456782026..."
                className="w-full rounded-xl border border-white/[0.1] bg-[#121215] px-3.5 py-2.5 font-mono text-xs text-[#F5F5F5]"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-full bg-emerald-500 py-3 text-xs font-semibold text-[#0B0B0C] hover:bg-emerald-400"
            >
              Marcar como Liquidado
            </button>
          </form>
        )}
      </AnimatedWindowModal>
    </div>
  );
}
