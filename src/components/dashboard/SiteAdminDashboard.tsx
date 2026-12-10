"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  FileText,
  Home,
  Lock,
  Megaphone,
  ShieldCheck,
  ShoppingBag,
  Users,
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
import { PERMISSION_LABELS } from "@/server/rbac";

export function SiteAdminDashboard({ initialUser }: { initialUser: AuthUser }) {
  const perms = initialUser.permissions;
  const can = (p: (typeof perms)[number]) =>
    initialUser.role === "SUPER_ADMIN" || perms.includes(p);

  const [tab, setTab] = useState("home");
  const [overview, setOverview] = useState<{
    metrics: Record<string, number>;
    recentOrders: {
      id: string;
      orderNumber: string;
      buyerEmail: string;
      totalAmount: number;
      currency: string;
      status: string;
    }[];
  } | null>(null);
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [marketing, setMarketing] = useState<{
    coupons: { id: string; code: string; discountType: string; discountValue: number; active: boolean }[];
    banners: { id: string; title: string; subtitle: string; active: boolean }[];
  } | null>(null);
  const [selectedUser, setSelectedUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    fetch("/api/admin/overview", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(setOverview);
    if (can("users.view")) {
      fetch("/api/admin/users", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => setUsers(d?.users || []));
    }
    if (can("marketing.view") || can("marketing.manage")) {
      fetch("/api/admin/marketing", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then(setMarketing);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Navigation strictly derived from backend-authorized permissions
  const tabs: DashboardTab[] = [
    { id: "home", label: "Início", icon: <Home className="h-[18px] w-[18px]" /> },
    ...(can("content.manage")
      ? [{ id: "content", label: "Site & Editorial", icon: <FileText className="h-[18px] w-[18px]" /> }]
      : []),
    ...(can("orders.view") || can("sales.view")
      ? [
          {
            id: "orders",
            label: "Pedidos & Vendas",
            icon: <ShoppingBag className="h-[18px] w-[18px]" />,
            badge: overview?.metrics.totalSalesCount ?? 0,
          },
        ]
      : []),
    ...(can("marketing.view") || can("marketing.manage")
      ? [{ id: "marketing", label: "Campanhas", icon: <Megaphone className="h-[18px] w-[18px]" /> }]
      : []),
    ...(can("users.view")
      ? [
          {
            id: "users",
            label: "Usuários",
            icon: <Users className="h-[18px] w-[18px]" />,
            badge: users.length,
          },
        ]
      : []),
  ];

  // RBAC-restricted Global Search
  const searchItems: GlobalSearchItem[] = useMemo(() => {
    const items: GlobalSearchItem[] = [
      {
        id: "sa-home",
        category: "Navegação",
        title: "Início — Painel do Site",
        subtitle: "Resumo operacional e permissões",
        icon: <Home className="h-4 w-4" />,
        onSelect: () => setTab("home"),
      },
    ];
    if (can("content.manage")) {
      items.push({
        id: "sa-content",
        category: "Navegação",
        title: "Site & Editorial",
        subtitle: "Páginas oficiais, Press Kit e lançamentos",
        keywords: ["editorial", "press kit", "conteudo", "site"],
        icon: <FileText className="h-4 w-4" />,
        onSelect: () => setTab("content"),
      });
    }
    if (can("orders.view") || can("sales.view")) {
      items.push({
        id: "sa-orders",
        category: "Navegação",
        title: "Pedidos & Vendas",
        subtitle: "Acompanhamento comercial autorizado",
        keywords: ["pedido", "venda"],
        icon: <ShoppingBag className="h-4 w-4" />,
        onSelect: () => setTab("orders"),
      });
    }
    if (can("marketing.view") || can("marketing.manage")) {
      items.push({
        id: "sa-mkt",
        category: "Navegação",
        title: "Campanhas & Cupons",
        subtitle: "Cupons e banners promocionais",
        keywords: ["cupom", "banner", "campanha"],
        icon: <Megaphone className="h-4 w-4" />,
        onSelect: () => setTab("marketing"),
      });
    }
    if (can("users.view")) {
      items.push({
        id: "sa-users",
        category: "Navegação",
        title: "Usuários Cadastrados (Leitura)",
        subtitle: `${users.length} contas registradas`,
        keywords: ["usuario", "conta"],
        icon: <Users className="h-4 w-4" />,
        onSelect: () => setTab("users"),
      });
      for (const u of users) {
        items.push({
          id: `sa-usr-${u.id}`,
          category: "Usuários (Leitura)",
          title: u.fullName,
          subtitle: `${u.email} • ${u.role}`,
          icon: <Users className="h-4 w-4" />,
          onSelect: () => {
            setSelectedUser(u);
            setTab("users");
          },
        });
      }
    }
    return items;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [users, perms]);

  const inspectorNode = selectedUser ? (
    <div className="space-y-4">
      <div className="rounded-2xl border border-white/[0.08] bg-[#19191E] p-4">
        <div className="font-display text-sm font-bold text-[#F5F5F5]">{selectedUser.fullName}</div>
        <div className="mt-0.5 font-mono text-[10px] text-[#71717A]">{selectedUser.email}</div>
        <div className="mt-3 flex gap-2">
          <StatusBadge status="signal" label={selectedUser.role} />
          <StatusBadge
            status={selectedUser.status === "ACTIVE" ? "success" : "danger"}
            label={selectedUser.status}
          />
        </div>
        <p className="mt-3 text-[11px] text-[#71717A]">
          Visualização somente leitura. Alteração de papéis e bloqueio são exclusivos do Super Admin DUACE.
        </p>
      </div>
      <button
        type="button"
        onClick={() => setSelectedUser(null)}
        className="w-full text-center font-mono text-[10px] text-[#71717A] hover:text-[#F5F5F5]"
      >
        Limpar seleção
      </button>
    </div>
  ) : (
    <div className="space-y-4">
      <div className="rounded-2xl border border-white/[0.08] bg-[#19191E] p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#F5F5F5]">
          <ShieldCheck className="h-4 w-4 text-signal" /> Permissões Ativas ({perms.length})
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {perms.map((p) => (
            <span
              key={p}
              className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] text-emerald-300"
            >
              {PERMISSION_LABELS[p]?.pt || p}
            </span>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-white/[0.08] bg-[#19191E] p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-bronze-soft">
          <Lock className="h-4 w-4" /> Escopo Protegido
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[#A1A1AA]">
          {can("marketplace.manage")
            ? "Você recebeu delegação individual do DUACE para operar produtos digitais."
            : "Publicação de Beats/Plugins, gestão de usuários e backups permanecem exclusivos do Super Administrador DUACE."}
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
      title="Administração do Site"
      subtitle="Painel operacional configurado pelas permissões concedidas por DUACE"
      summaryPill={{
        value: String(overview?.metrics.publishedProducts ?? 0),
        label: "Produtos Ativos",
      }}
      searchItems={searchItems}
      searchPlaceholder="Buscar usuários, pedidos, campanhas ou páginas..."
      inspector={inspectorNode}
      inspectorTitle={selectedUser ? "Usuário (Leitura)" : "Suas Permissões"}
    >
      {tab === "home" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Usuários"
              value={overview?.metrics.totalUsers ?? 0}
              icon={<Users className="h-4 w-4" />}
              onClick={can("users.view") ? () => setTab("users") : undefined}
            />
            <StatCard
              label="Pedidos Concluídos"
              value={overview?.metrics.totalSalesCount ?? 0}
              icon={<ShoppingBag className="h-4 w-4" />}
              accent="signal"
              onClick={can("orders.view") || can("sales.view") ? () => setTab("orders") : undefined}
            />
            <StatCard
              label="Produtos no Ar"
              value={overview?.metrics.publishedProducts ?? 0}
              icon={<FileText className="h-4 w-4" />}
            />
            <StatCard
              label="Cupons Ativos"
              value={overview?.metrics.activeCoupons ?? 0}
              icon={<Megaphone className="h-4 w-4" />}
              accent="bronze"
              onClick={can("marketing.view") ? () => setTab("marketing") : undefined}
            />
          </div>

          <div className="rounded-3xl border border-white/[0.08] bg-[#19191E] p-6">
            <h2 className="font-display text-lg font-bold text-[#F5F5F5]">Atalhos do Site Oficial</h2>
            <p className="mt-1 text-xs text-[#A1A1AA]">
              Revise rapidamente as páginas públicas da plataforma DUACE.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {[
                { label: "Press Kit & PDF", href: "/press-kit" },
                { label: "Loja de Beats", href: "/beats" },
                { label: "Serviços & Agenda", href: "/services" },
              ].map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-[#121215] px-4 py-3 text-xs font-medium text-[#F5F5F5] hover:border-signal/50"
                >
                  <span>{l.label}</span>
                  <ArrowUpRight className="h-4 w-4 text-signal" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "content" && can("content.manage") && (
        <div className="rounded-3xl border border-white/[0.08] bg-[#19191E] p-6 space-y-5">
          <SectionHeader
            breadcrumbs={["Admin Site", "Editorial"]}
            title="Gestão Editorial do Site"
            description="Acompanhe páginas oficiais, lançamentos, press kit e identidade visual."
          />
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { title: "Home & Hero Orbital", href: "/" },
              { title: "Biografia & Trajetória", href: "/about" },
              { title: "Portfólio & Lançamentos", href: "/portfolio" },
              { title: "Press Kit Oficial (PT/EN)", href: "/press-kit" },
            ].map((pg) => (
              <Link
                key={pg.href}
                href={pg.href}
                className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-[#121215] p-4 text-xs font-semibold text-[#F5F5F5] hover:border-signal/40"
              >
                <span>{pg.title}</span>
                <ArrowUpRight className="h-4 w-4 text-[#71717A]" />
              </Link>
            ))}
          </div>
        </div>
      )}

      {tab === "users" && can("users.view") && (
        <div className="rounded-3xl border border-white/[0.08] bg-[#19191E] p-6">
          <SectionHeader
            breadcrumbs={["Admin Site", "Usuários"]}
            title={`Usuários Cadastrados (${users.length})`}
            description="Acesso de consulta (somente leitura)."
          />
          <div className="mt-5 divide-y divide-white/[0.06]">
            {users.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => setSelectedUser(u)}
                className="flex w-full items-center justify-between py-3 text-left text-xs transition-colors hover:bg-white/[0.02]"
              >
                <div>
                  <div className="font-semibold text-[#F5F5F5]">{u.fullName}</div>
                  <div className="font-mono text-[10px] text-[#71717A]">{u.email}</div>
                </div>
                <StatusBadge status="neutral" label={u.role} />
              </button>
            ))}
          </div>
        </div>
      )}

      {tab === "orders" && (can("orders.view") || can("sales.view")) && (
        <div className="rounded-3xl border border-white/[0.08] bg-[#19191E] p-6">
          <SectionHeader
            breadcrumbs={["Admin Site", "Pedidos"]}
            title="Acompanhamento de Pedidos"
          />
          <div className="mt-5">
            {!overview?.recentOrders?.length ? (
              <EmptyState
                title="Nenhum pedido registrado ainda"
                description="Os pedidos confirmados aparecerão aqui em tempo real."
              />
            ) : (
              <div className="space-y-2">
                {overview.recentOrders.map((o) => (
                  <div
                    key={o.id}
                    className="flex items-center justify-between rounded-2xl border border-white/[0.06] bg-[#121215] px-4 py-3 text-xs"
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

      {tab === "marketing" && (can("marketing.view") || can("marketing.manage")) && (
        <div className="rounded-3xl border border-white/[0.08] bg-[#19191E] p-6">
          <SectionHeader
            breadcrumbs={["Admin Site", "Campanhas"]}
            title={`Campanhas & Cupons (${can("marketing.manage") ? "Editável" : "Leitura"})`}
          />
          <div className="mt-5 space-y-2">
            {(marketing?.coupons || []).length === 0 ? (
              <EmptyState
                title="Nenhum cupom cadastrado"
                description="Quando cupons forem criados pelo DUACE, eles serão listados aqui."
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
                  <StatusBadge
                    status={c.active ? "success" : "neutral"}
                    label={c.active ? "Ativo" : "Inativo"}
                  />
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
