"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Download,
  Home,
  Lock,
  Megaphone,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { DashboardShell, DashboardTab } from "@/components/dashboard/DashboardShell";
import {
  EmptyState,
  SectionHeader,
  StatCard,
  StatusBadge,
} from "@/components/dashboard/ui/DashboardPrimitives";
import type { GlobalSearchItem } from "@/components/dashboard/ui/GlobalSearchModal";
import type { AuthUser } from "@/lib/auth-context";

export function SalesMarketingDashboard({ initialUser }: { initialUser: AuthUser }) {
  const canEditMarketing =
    initialUser.role === "SUPER_ADMIN" ||
    initialUser.permissions.includes("marketing.manage");

  const [tab, setTab] = useState("home");
  const [overview, setOverview] = useState<{
    metrics: Record<string, number>;
    topProducts: { id: string; title: string; type: string; priceBrl: number; salesCount: number }[];
    recentOrders: {
      id: string;
      orderNumber: string;
      buyerEmail: string;
      currency: string;
      totalAmount: number;
      status: string;
    }[];
  } | null>(null);
  const [marketing, setMarketing] = useState<{
    coupons: {
      id: string;
      code: string;
      discountType: string;
      discountValue: number;
      active: boolean;
      usageCount: number;
    }[];
    banners: { id: string; title: string; subtitle: string; active: boolean }[];
  } | null>(null);

  useEffect(() => {
    fetch("/api/admin/overview", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(setOverview);
    fetch("/api/admin/marketing", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(setMarketing);
  }, []);

  // 3 Focused Commercial Pillars
  const tabs: DashboardTab[] = [
    { id: "home", label: "Início", icon: <Home className="h-[18px] w-[18px]" /> },
    {
      id: "orders",
      label: "Vendas & Pedidos",
      icon: <ShoppingBag className="h-[18px] w-[18px]" />,
      badge: overview?.metrics.completedOrdersCount ?? 0,
    },
    {
      id: "campaigns",
      label: "Campanhas & Cupons",
      icon: <Megaphone className="h-[18px] w-[18px]" />,
      badge: marketing?.coupons.length ?? 0,
    },
  ];

  const searchItems: GlobalSearchItem[] = useMemo(
    () => [
      {
        id: "sm-home",
        category: "Navegação",
        title: "Início — Resumo Comercial",
        subtitle: "Faturamento BRL/USD e produtos em destaque",
        keywords: ["venda", "faturamento", "metrica"],
        icon: <TrendingUp className="h-4 w-4" />,
        onSelect: () => setTab("home"),
      },
      {
        id: "sm-orders",
        category: "Navegação",
        title: "Vendas, Pedidos & Exportação CSV",
        subtitle: "Relatório comercial de pedidos",
        keywords: ["pedido", "csv", "relatorio"],
        icon: <ShoppingBag className="h-4 w-4" />,
        onSelect: () => setTab("orders"),
      },
      {
        id: "sm-campaigns",
        category: "Navegação",
        title: "Campanhas, Cupons & Banners",
        subtitle: "Descontos ativos e desempenho",
        keywords: ["cupom", "campanha", "desconto", "banner"],
        icon: <Megaphone className="h-4 w-4" />,
        onSelect: () => setTab("campaigns"),
      },
      ...(marketing?.coupons || []).map((c) => ({
        id: `sm-cpn-${c.id}`,
        category: "Cupons",
        title: c.code,
        subtitle: `${c.discountType === "PERCENT" ? `${c.discountValue}%` : `R$ ${c.discountValue}`} • ${c.usageCount} usos`,
        icon: <Megaphone className="h-4 w-4" />,
        onSelect: () => setTab("campaigns"),
      })),
    ],
    [marketing]
  );

  const m = overview?.metrics;

  const inspectorNode = (
    <div className="space-y-4">
      <div className="rounded-2xl border border-white/[0.08] bg-[#19191E] p-4 space-y-3">
        <div className="text-xs font-semibold text-[#F5F5F5]">Ações Comerciais</div>
        <a
          href="/api/admin/orders/export"
          className="flex w-full items-center justify-center gap-2 rounded-full bg-signal py-2.5 text-xs font-semibold text-[#0B0B0C] hover:bg-signal-hover"
        >
          <Download className="h-3.5 w-3.5" /> Exportar Pedidos CSV
        </a>
        <button
          type="button"
          onClick={() => setTab("campaigns")}
          className="w-full rounded-full border border-white/[0.1] bg-[#121215] py-2 text-xs text-[#F5F5F5] hover:border-white/25"
        >
          Ver Cupons ({marketing?.coupons.length ?? 0})
        </button>
      </div>

      <div className="rounded-2xl border border-white/[0.08] bg-[#19191E] p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-bronze-soft">
          <Lock className="h-4 w-4" /> Escopo Comercial Nível 3
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[#A1A1AA]">
          {canEditMarketing
            ? "Acompanhamento comercial + gestão de campanhas autorizada por DUACE."
            : "Acesso comercial somente leitura. Arquivos digitais, usuários, publicação e reembolsos permanecem bloqueados no backend."}
        </p>
      </div>
    </div>
  );

  return (
    <DashboardShell
      user={initialUser}
      tabs={tabs}
      activeTab={tab}
      onSelectTab={setTab}
      title="Vendas & Marketing"
      subtitle="Acompanhamento de receita, pedidos, conversão e campanhas"
      summaryPill={{
        icon: <Wallet className="h-3.5 w-3.5" />,
        value: `R$ ${(m?.revenueBrl ?? 0).toLocaleString("pt-BR")}`,
        label: "Receita",
        onClick: () => setTab("orders"),
      }}
      searchItems={searchItems}
      searchPlaceholder="Buscar pedidos, CSV, cupons ou campanhas..."
      inspector={inspectorNode}
      inspectorTitle="Resumo Comercial"
    >
      {tab === "home" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Faturamento BRL"
              value={`R$ ${(m?.revenueBrl ?? 0).toLocaleString("pt-BR")}`}
              icon={<Wallet className="h-4 w-4" />}
              accent="signal"
            />
            <StatCard
              label="Faturamento USD"
              value={`$ ${(m?.revenueUsd ?? 0).toLocaleString("en-US")}`}
              icon={<TrendingUp className="h-4 w-4" />}
              accent="bronze"
            />
            <StatCard
              label="Vendas Concluídas"
              value={m?.completedOrdersCount ?? 0}
              hint={`${m?.pendingOrdersCount ?? 0} pendentes`}
              icon={<ShoppingBag className="h-4 w-4" />}
              onClick={() => setTab("orders")}
            />
            <StatCard
              label="Cupons Ativos"
              value={m?.activeCoupons ?? 0}
              icon={<Megaphone className="h-4 w-4" />}
              onClick={() => setTab("campaigns")}
            />
          </div>

          <div className="rounded-3xl border border-white/[0.08] bg-[#19191E] p-6">
            <div className="flex items-center gap-2 font-display text-base font-bold text-[#F5F5F5]">
              <BarChart3 className="h-4 w-4 text-signal" /> Desempenho dos Produtos
            </div>
            <div className="mt-4 divide-y divide-white/[0.06]">
              {(overview?.topProducts || []).map((p) => (
                <div key={p.id} className="flex items-center justify-between py-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <StatusBadge status="signal" label={p.type} />
                    <span className="font-semibold text-[#F5F5F5]">{p.title}</span>
                  </div>
                  <span className="font-mono text-[#A1A1AA]">
                    R$ {p.priceBrl} • {p.salesCount} vendas
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "orders" && (
        <div className="rounded-3xl border border-white/[0.08] bg-[#19191E] p-6">
          <SectionHeader
            breadcrumbs={["Comercial", "Pedidos"]}
            title="Pedidos & Relatórios"
            description="Acompanhe transações e exporte relatórios em CSV."
            actions={
              <a
                href="/api/admin/orders/export"
                className="inline-flex items-center gap-2 rounded-full bg-[#F5F5F5] px-4 py-2 text-xs font-semibold text-[#0B0B0C] hover:bg-white"
              >
                <Download className="h-3.5 w-3.5" /> Exportar CSV
              </a>
            }
          />
          <div className="mt-6">
            {!overview?.recentOrders?.length ? (
              <EmptyState
                title="Nenhum pedido registrado ainda"
                description="Quando vendas forem concluídas na loja, os pedidos aparecerão aqui."
              />
            ) : (
              <div className="space-y-2">
                {overview.recentOrders.map((o) => (
                  <div
                    key={o.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/[0.06] bg-[#121215] px-4 py-3 text-xs"
                  >
                    <div>
                      <span className="font-mono font-semibold text-[#F5F5F5]">{o.orderNumber}</span>
                      <span className="ml-2 text-[#A1A1AA]">{o.buyerEmail}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[#F5F5F5]">
                        {o.currency} {o.totalAmount}
                      </span>
                      <StatusBadge status="signal" label={o.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "campaigns" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-white/[0.08] bg-[#19191E] p-6">
            <h2 className="font-display text-base font-bold text-[#F5F5F5]">
              Cupons ({canEditMarketing ? "Autorizado" : "Leitura"})
            </h2>
            <div className="mt-4 space-y-2">
              {(marketing?.coupons || []).length === 0 ? (
                <EmptyState
                  title="Nenhum cupom cadastrado"
                  description="Cupons ativos criados pelo DUACE aparecerão aqui com contagem de usos."
                />
              ) : (
                marketing?.coupons.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-2xl border border-white/[0.06] bg-[#121215] px-4 py-3 text-xs"
                  >
                    <div>
                      <strong className="font-mono text-signal">{c.code}</strong>
                      <span className="ml-2 text-[#A1A1AA]">
                        {c.discountType === "PERCENT" ? `${c.discountValue}%` : `R$ ${c.discountValue}`}
                      </span>
                    </div>
                    <span className="font-mono text-[10px] text-[#71717A]">
                      {c.usageCount} usos
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-3xl border border-white/[0.08] bg-[#19191E] p-6">
            <h2 className="font-display text-base font-bold text-[#F5F5F5]">Banners Ativos</h2>
            <div className="mt-4 space-y-2">
              {(marketing?.banners || []).length === 0 ? (
                <EmptyState
                  title="Nenhum banner ativo"
                  description="Banners promocionais da loja aparecem aqui."
                />
              ) : (
                marketing?.banners.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between rounded-2xl border border-white/[0.06] bg-[#121215] px-4 py-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-[#F5F5F5]">{b.title}</div>
                      <div className="truncate text-[11px] text-[#71717A]">{b.subtitle}</div>
                    </div>
                    <StatusBadge
                      status={b.active ? "success" : "neutral"}
                      label={b.active ? "Ativo" : "Inativo"}
                    />
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
