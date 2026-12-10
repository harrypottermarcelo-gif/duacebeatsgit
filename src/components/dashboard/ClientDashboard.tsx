"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowUpRight,
  Calendar,
  Cpu,
  Disc3,
  Download,
  FileText,
  Home,
  KeyRound,
  Monitor,
  Settings,
  ShoppingBag,
  Sliders,
  Trash2,
} from "lucide-react";
import { DashboardShell, DashboardTab } from "@/components/dashboard/DashboardShell";
import {
  EmptyState,
  PillNavigation,
  SectionHeader,
  StatCard,
  StatusBadge,
  ToastBanner,
} from "@/components/dashboard/ui/DashboardPrimitives";
import type { GlobalSearchItem } from "@/components/dashboard/ui/GlobalSearchModal";
import { CURATED_PHOTOS } from "@/data/duace";
import type { AuthUser } from "@/lib/auth-context";
import { useAuth } from "@/lib/auth-context";

interface ClientOverview {
  summary: {
    totalOrders: number;
    completedOrders: number;
    pendingOrders: number;
    acquiredProductsCount: number;
    bookingsCount?: number;
    servicesCount?: number;
  };
  orders: {
    id: string;
    orderNumber: string;
    currency: string;
    totalAmount: number;
    status: string;
    paymentMethod: string;
    createdAt: string;
    items: { title: string; license: string }[];
  }[];
  acquiredProducts: {
    orderId: string;
    orderNumber: string;
    paidAt?: string | null;
    productId: string;
    title: string;
    type: string;
    license: string;
    downloadUrl: string;
    contractUrl?: string;
  }[];
  serviceRequests?: {
    id: string;
    packageName: string;
    projectTitle: string;
    currency: string;
    amount: number;
    status: string;
    createdAt: string;
  }[];
  bookings?: {
    id: string;
    optionName: string;
    modality: string;
    date: string;
    startHour: number;
    endHour: number;
    status: string;
    icsUrl: string;
  }[];
  pluginLicenses?: {
    id: string;
    licenseKey: string;
    pluginName: string;
    maxActivations: number;
    activatedDevices: { deviceHash: string }[];
    status: string;
  }[];
}

interface SessionItem {
  id: string;
  ip: string;
  userAgent: string;
  createdAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

export function ClientDashboard({ initialUser }: { initialUser: AuthUser }) {
  const { refresh } = useAuth();
  const [user, setUser] = useState<AuthUser>(initialUser);
  const [pillar, setPillar] = useState<"home" | "downloads" | "orders" | "account">("home");
  const [ordersSub, setOrdersSub] = useState<"orders" | "schedule">("orders");

  const [overview, setOverview] = useState<ClientOverview | null>(null);
  const [sessions, setSessions] = useState<SessionItem[]>([]);

  // Profile & password forms
  const [fullName, setFullName] = useState(initialUser.fullName);
  const [artistName, setArtistName] = useState(initialUser.artistName);
  const [phone, setPhone] = useState(initialUser.phone);
  const [email, setEmail] = useState(initialUser.email);
  const [profileMsg, setProfileMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passMsg, setPassMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const loadData = async () => {
    const [ovRes, sesRes] = await Promise.all([
      fetch("/api/account/overview", { cache: "no-store" }),
      fetch("/api/account/sessions", { cache: "no-store" }),
    ]);
    if (ovRes.ok) setOverview(await ovRes.json());
    if (sesRes.ok) {
      const d = await sesRes.json();
      setSessions(d.sessions || []);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    const res = await fetch("/api/account/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName, artistName, phone, email }),
    });
    const data = await res.json();
    if (!res.ok) {
      setProfileMsg({ ok: false, text: data.error || "Erro ao salvar seus dados." });
    } else {
      setUser(data.user);
      setProfileMsg({ ok: true, text: "Seus dados foram atualizados com sucesso." });
      await refresh();
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg(null);
    const res = await fetch("/api/account/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword, revokeOtherSessions: true }),
    });
    const data = await res.json();
    if (!res.ok) {
      setPassMsg({ ok: false, text: data.error || "Erro ao alterar senha." });
    } else {
      setPassMsg({ ok: true, text: data.message });
      setCurrentPassword("");
      setNewPassword("");
      loadData();
    }
  };

  const handleRevokeSession = async (sessionId?: string) => {
    const url = sessionId
      ? `/api/account/sessions?sessionId=${encodeURIComponent(sessionId)}`
      : "/api/account/sessions";
    await fetch(url, { method: "DELETE" });
    loadData();
  };

  // STRICTLY CLIENT-ONLY 4 PILLARS (Zero admin terminology or links!)
  const tabs: DashboardTab[] = [
    { id: "home", label: "Início", icon: <Home className="h-[18px] w-[18px]" /> },
    {
      id: "downloads",
      label: "Meus Downloads",
      icon: <Download className="h-[18px] w-[18px]" />,
      badge: overview?.summary.acquiredProductsCount ?? 0,
    },
    {
      id: "orders",
      label: "Pedidos & Agenda",
      icon: <Calendar className="h-[18px] w-[18px]" />,
      badge:
        (overview?.summary.totalOrders ?? 0) +
        (overview?.summary.bookingsCount ?? 0),
    },
    { id: "account", label: "Minha Conta", icon: <Settings className="h-[18px] w-[18px]" /> },
  ];

  // STRICTLY CLIENT-ONLY GLOBAL SEARCH (Never reveals admin features!)
  const searchItems: GlobalSearchItem[] = useMemo(() => {
    const base: GlobalSearchItem[] = [
      {
        id: "cli-home",
        category: "Minha Área",
        title: "Início",
        subtitle: "Resumo das suas compras e atalhos",
        icon: <Home className="h-4 w-4" />,
        onSelect: () => setPillar("home"),
      },
      {
        id: "cli-dl",
        category: "Minha Área",
        title: "Meus Downloads, Licenças & Chaves",
        subtitle: "Baixar beats, plugins e contratos PDF",
        keywords: ["download", "beat", "plugin", "chave", "contrato", "pdf", "licenca"],
        icon: <Download className="h-4 w-4" />,
        onSelect: () => setPillar("downloads"),
      },
      {
        id: "cli-ord",
        category: "Minha Área",
        title: "Meus Pedidos & Recibos",
        subtitle: "Histórico de pagamentos e recibos",
        keywords: ["pedido", "recibo", "pagamento"],
        icon: <ShoppingBag className="h-4 w-4" />,
        onSelect: () => {
          setPillar("orders");
          setOrdersSub("orders");
        },
      },
      {
        id: "cli-cal",
        category: "Minha Área",
        title: "Meus Agendamentos & Mix/Master",
        subtitle: "Horários de estúdio, mentorias e convite .ICS",
        keywords: ["agenda", "sessao", "mentoria", "mix", "master", "ics"],
        icon: <Calendar className="h-4 w-4" />,
        onSelect: () => {
          setPillar("orders");
          setOrdersSub("schedule");
        },
      },
      {
        id: "cli-acc",
        category: "Minha Área",
        title: "Perfil, Senha & Sessões",
        subtitle: "Atualizar seus dados ou trocar senha",
        keywords: ["perfil", "senha", "conta", "sessao", "email"],
        icon: <Settings className="h-4 w-4" />,
        onSelect: () => setPillar("account"),
      },
    ];

    const myProducts = (overview?.acquiredProducts || []).map((p) => ({
      id: `cli-prd-${p.orderId}-${p.productId}`,
      category: "Meus Downloads",
      title: p.title,
      subtitle: `${p.type} • ${p.license}`,
      icon: <Disc3 className="h-4 w-4" />,
      onSelect: () => setPillar("downloads"),
    }));

    return [...base, ...myProducts];
  }, [overview]);

  const nextBooking = overview?.bookings?.[0] || null;
  const firstName = user.fullName.split(" ")[0];

  // Contextual Client Quick Inspector
  const inspectorNode = (
    <div className="space-y-4">
      <div className="rounded-2xl border border-white/[0.08] bg-[#19191E] p-4">
        <div className="text-xs font-semibold text-[#F5F5F5]">Explorar DUACE</div>
        <p className="mt-1 text-[11px] text-[#71717A]">
          Acesse rapidamente a loja e serviços do estúdio.
        </p>
        <div className="mt-3 space-y-2">
          <Link
            href="/beats"
            className="flex items-center justify-between rounded-xl bg-signal px-3.5 py-2.5 text-xs font-semibold text-[#0B0B0C] hover:bg-signal-hover"
          >
            <span className="flex items-center gap-2">
              <Disc3 className="h-3.5 w-3.5" /> Explorar Beats
            </span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/plugins"
            className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#121215] px-3.5 py-2.5 text-xs font-medium text-[#F5F5F5] hover:border-white/20"
          >
            <span className="flex items-center gap-2">
              <Cpu className="h-3.5 w-3.5 text-bronze-soft" /> Loja de Plugins
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#71717A]" />
          </Link>
          <Link
            href="/services"
            className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#121215] px-3.5 py-2.5 text-xs font-medium text-[#F5F5F5] hover:border-white/20"
          >
            <span className="flex items-center gap-2">
              <Sliders className="h-3.5 w-3.5 text-signal" /> Mix, Master &amp; Estúdio
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#71717A]" />
          </Link>
        </div>
      </div>

      {nextBooking && (
        <div className="rounded-2xl border border-bronze/25 bg-[#19191E] p-4">
          <div className="font-mono text-[10px] text-bronze-soft uppercase">
            Próximo Agendamento
          </div>
          <div className="mt-1.5 font-display text-sm font-bold text-[#F5F5F5]">
            {nextBooking.optionName}
          </div>
          <div className="mt-1 font-mono text-[11px] text-[#A1A1AA]">
            {nextBooking.date} • {String(nextBooking.startHour).padStart(2, "0")}:00–
            {String(nextBooking.endHour).padStart(2, "0")}:00
          </div>
          <a
            href={nextBooking.icsUrl}
            className="mt-3 inline-flex w-full items-center justify-center rounded-full border border-white/[0.1] bg-[#121215] py-2 font-mono text-[10px] text-[#F5F5F5] uppercase hover:border-signal hover:text-signal"
          >
            Salvar no Calendário (.ICS)
          </a>
        </div>
      )}
    </div>
  );

  return (
    <DashboardShell
      user={user}
      tabs={tabs}
      activeTab={pillar}
      onSelectTab={(id) => setPillar(id as typeof pillar)}
      title={`Olá, ${firstName}`}
      subtitle="Seus downloads, pedidos, agendamentos e configurações da conta"
      summaryPill={{
        icon: <Download className="h-3.5 w-3.5" />,
        value: String(overview?.summary.acquiredProductsCount ?? 0),
        label: "Downloads",
        onClick: () => setPillar("downloads"),
      }}
      searchItems={searchItems}
      searchPlaceholder="Buscar seus downloads, pedidos, agenda ou senha..."
      inspector={inspectorNode}
      inspectorTitle="Atalhos"
    >
      {/* ==================== PILAR 1: INÍCIO ==================== */}
      {pillar === "home" && (
        <div className="space-y-6">
          {/* Friendly Hero Card */}
          <div className="rounded-3xl border border-white/[0.08] bg-[#19191E] p-6 sm:p-7">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
              <div>
                <span className="rounded-full bg-signal/15 px-3 py-1 font-mono text-[10px] font-semibold text-signal uppercase">
                  Área do Cliente DUACE
                </span>
                <h2 className="mt-3 font-display text-2xl font-bold text-[#F5F5F5]">
                  Tudo o que você comprou e agendou em um só lugar.
                </h2>
                <p className="mt-1.5 max-w-xl text-sm text-[#A1A1AA]">
                  Baixe seus beats e plugins, acesse seus contratos PDF, acompanhe pedidos de
                  Mix &amp; Master e gerencie suas sessões de estúdio.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <Link
                  href="/beats"
                  className="rounded-full bg-signal px-5 py-2.5 text-xs font-semibold text-[#0B0B0C] hover:bg-signal-hover"
                >
                  Ouvir Beats
                </Link>
                <Link
                  href="/services"
                  className="rounded-full border border-white/[0.12] bg-[#121215] px-5 py-2.5 text-xs font-medium text-[#F5F5F5] hover:border-white/25"
                >
                  Agendar Estúdio
                </Link>
              </div>
            </div>
          </div>

          {/* 4 Simple Stat Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Downloads Liberados"
              value={overview?.summary.acquiredProductsCount ?? 0}
              icon={<Download className="h-4 w-4" />}
              accent="signal"
              onClick={() => setPillar("downloads")}
            />
            <StatCard
              label="Pedidos Realizados"
              value={overview?.summary.totalOrders ?? 0}
              hint={`${overview?.summary.pendingOrders ?? 0} aguardando pagamento`}
              icon={<ShoppingBag className="h-4 w-4" />}
              onClick={() => {
                setPillar("orders");
                setOrdersSub("orders");
              }}
            />
            <StatCard
              label="Agendamentos"
              value={overview?.summary.bookingsCount ?? 0}
              icon={<Calendar className="h-4 w-4" />}
              accent="bronze"
              onClick={() => {
                setPillar("orders");
                setOrdersSub("schedule");
              }}
            />
            <StatCard
              label="Mix & Master"
              value={overview?.summary.servicesCount ?? 0}
              icon={<Sliders className="h-4 w-4" />}
              onClick={() => {
                setPillar("orders");
                setOrdersSub("schedule");
              }}
            />
          </div>
        </div>
      )}

      {/* ==================== PILAR 2: MEUS DOWNLOADS (VISUAL LIBRARY) ==================== */}
      {pillar === "downloads" && (
        <div className="space-y-6">
          <SectionHeader
            breadcrumbs={["Início", "Meus Downloads"]}
            title="Biblioteca de Downloads & Licenças"
            description="Seus beats, plugins, chaves de ativação e contratos PDF liberados após confirmação do pagamento."
          />

          {!overview || overview.acquiredProducts.length === 0 ? (
            <EmptyState
              icon={<Download className="h-5 w-5" />}
              title="Sua biblioteca ainda está vazia"
              description="Assim que um pedido de Beat, Plugin ou Sound Kit for confirmado, os arquivos originais e o contrato PDF ficarão prontos para download aqui."
              action={
                <Link
                  href="/beats"
                  className="inline-flex items-center gap-2 rounded-full bg-signal px-5 py-2.5 text-xs font-semibold text-[#0B0B0C] hover:bg-signal-hover"
                >
                  Explorar Loja de Beats <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {overview.acquiredProducts.map((p) => (
                <div
                  key={`${p.orderId}-${p.productId}`}
                  className="overflow-hidden rounded-3xl border border-white/[0.08] bg-[#19191E] p-3.5"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[#0B0B0C]">
                    <Image
                      src={CURATED_PHOTOS.heroLedMono}
                      alt={p.title}
                      fill
                      sizes="320px"
                      className="object-cover"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-black/75 px-2.5 py-0.5 font-mono text-[9px] font-semibold text-signal">
                      {p.type}
                    </span>
                  </div>

                  <div className="mt-3.5 px-1">
                    <h3 className="truncate font-display text-base font-bold text-[#F5F5F5]">
                      {p.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#A1A1AA]">{p.license}</p>
                    <p className="mt-0.5 font-mono text-[10px] text-[#71717A]">
                      Pedido {p.orderNumber}
                    </p>

                    <div className="mt-4 flex gap-2">
                      <a
                        href={p.downloadUrl}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-signal py-2 text-xs font-semibold text-[#0B0B0C] hover:bg-signal-hover"
                      >
                        <Download className="h-3.5 w-3.5" /> Baixar
                      </a>
                      {p.contractUrl && (
                        <a
                          href={p.contractUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center justify-center gap-1 rounded-full border border-white/[0.12] bg-[#121215] px-3.5 py-2 text-xs text-[#F5F5F5] hover:border-signal hover:text-signal"
                        >
                          <FileText className="h-3.5 w-3.5" /> PDF
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Plugin Activation Keys */}
          {Boolean(overview?.pluginLicenses?.length) && (
            <div className="rounded-3xl border border-white/[0.08] bg-[#19191E] p-6">
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#F5F5F5]">
                <KeyRound className="h-4 w-4 text-signal" /> Chaves de Ativação dos seus Plugins
              </h3>
              <div className="mt-4 space-y-2.5">
                {overview!.pluginLicenses!.map((l) => (
                  <div
                    key={l.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-[#121215] px-4 py-3"
                  >
                    <div>
                      <div className="text-sm font-semibold text-[#F5F5F5]">{l.pluginName}</div>
                      <code className="font-mono text-xs text-signal">{l.licenseKey}</code>
                    </div>
                    <StatusBadge
                      status={l.status === "ACTIVE" ? "success" : "danger"}
                      label={`${l.activatedDevices.length}/${l.maxActivations} dispositivos • ${l.status}`}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== PILAR 3: PEDIDOS & AGENDA ==================== */}
      {pillar === "orders" && (
        <div className="space-y-6">
          <PillNavigation
            activeId={ordersSub}
            onChange={(id) => setOrdersSub(id as "orders" | "schedule")}
            items={[
              {
                id: "orders",
                label: "Meus Pedidos & Recibos",
                icon: <ShoppingBag className="h-3.5 w-3.5" />,
                badge: overview?.orders.length ?? 0,
              },
              {
                id: "schedule",
                label: "Agenda & Mix/Master",
                icon: <Calendar className="h-3.5 w-3.5" />,
                badge:
                  (overview?.bookings?.length ?? 0) +
                  (overview?.serviceRequests?.length ?? 0),
              },
            ]}
          />

          {ordersSub === "orders" && (
            <div className="rounded-3xl border border-white/[0.08] bg-[#19191E] p-6">
              <SectionHeader
                title="Histórico de Pedidos"
                description="Acompanhe seus pagamentos, finalize pedidos pendentes e baixe recibos em PDF."
              />
              <div className="mt-5">
                {!overview || overview.orders.length === 0 ? (
                  <EmptyState
                    title="Nenhum pedido encontrado"
                    description="Quando você comprar beats, plugins ou serviços, o histórico aparecerá aqui."
                  />
                ) : (
                  <div className="space-y-3">
                    {overview.orders.map((o) => (
                      <div
                        key={o.id}
                        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/[0.06] bg-[#121215] p-4"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[#F5F5F5]">
                              {o.orderNumber}
                            </span>
                            <span className="text-[11px] text-[#71717A]">
                              {new Date(o.createdAt).toLocaleDateString("pt-BR")}
                            </span>
                          </div>
                          <div className="mt-1 text-xs text-[#A1A1AA]">
                            {o.items.map((i) => i.title).join(", ")}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono text-sm font-bold text-[#F5F5F5]">
                            {o.currency} {o.totalAmount}
                          </span>
                          <StatusBadge
                            status={
                              o.status === "PAID"
                                ? "success"
                                : o.status === "REFUNDED"
                                  ? "danger"
                                  : "signal"
                            }
                            label={o.status}
                          />
                          {o.status === "PAID" && (
                            <a
                              href={`/api/contracts/order/${o.id}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-full border border-white/[0.12] bg-[#19191E] px-3 py-1 text-[11px] text-[#F5F5F5] hover:border-signal hover:text-signal"
                            >
                              <FileText className="h-3 w-3" /> Recibo PDF
                            </a>
                          )}
                          {o.status === "PENDING" && (
                            <Link
                              href={`/checkout?order=${o.id}`}
                              className="rounded-full bg-signal px-3.5 py-1 text-[11px] font-semibold text-[#0B0B0C]"
                            >
                              Finalizar Pagamento
                            </Link>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {ordersSub === "schedule" && (
            <div className="space-y-6">
              <div className="rounded-3xl border border-white/[0.08] bg-[#19191E] p-6">
                <SectionHeader
                  title="Sessões de Estúdio & Mentorias"
                  actions={
                    <Link
                      href="/services#sessions"
                      className="rounded-full bg-signal px-4 py-2 text-xs font-semibold text-[#0B0B0C] hover:bg-signal-hover"
                    >
                      Novo Agendamento
                    </Link>
                  }
                />
                <div className="mt-5">
                  {!overview?.bookings?.length ? (
                    <EmptyState
                      icon={<Calendar className="h-5 w-5" />}
                      title="Nenhum agendamento marcado"
                      description="Reserve sua sessão presencial de estúdio ou mentoria 1:1 com DUACE."
                    />
                  ) : (
                    <div className="space-y-3">
                      {overview.bookings.map((b) => (
                        <div
                          key={b.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-[#121215] p-4"
                        >
                          <div>
                            <div className="font-mono text-[10px] text-signal uppercase">
                              {b.date} • {String(b.startHour).padStart(2, "0")}:00–
                              {String(b.endHour).padStart(2, "0")}:00 • {b.modality}
                            </div>
                            <div className="mt-1 font-display text-sm font-bold text-[#F5F5F5]">
                              {b.optionName}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <StatusBadge status="neutral" label={b.status} />
                            <a
                              href={b.icsUrl}
                              className="rounded-full border border-white/[0.12] bg-[#19191E] px-3 py-1 font-mono text-[10px] text-bronze-soft uppercase hover:border-signal hover:text-signal"
                            >
                              Baixar .ICS
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-3xl border border-white/[0.08] bg-[#19191E] p-6">
                <SectionHeader
                  title="Projetos de Mix & Master"
                  actions={
                    <Link
                      href="/services#mix-master"
                      className="rounded-full border border-white/[0.12] bg-[#121215] px-4 py-2 text-xs font-medium text-[#F5F5F5] hover:border-signal"
                    >
                      Enviar Projeto
                    </Link>
                  }
                />
                <div className="mt-5">
                  {!overview?.serviceRequests?.length ? (
                    <EmptyState
                      icon={<Sliders className="h-5 w-5" />}
                      title="Nenhum projeto de Mix & Master ativo"
                      description="Envie seus stems pela página de Serviços para acompanhar cada etapa aqui."
                    />
                  ) : (
                    <div className="space-y-3">
                      {overview.serviceRequests.map((s) => (
                        <div
                          key={s.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-[#121215] p-4"
                        >
                          <div>
                            <div className="font-mono text-[10px] text-signal uppercase">
                              {s.packageName}
                            </div>
                            <div className="mt-0.5 text-sm font-bold text-[#F5F5F5]">
                              {s.projectTitle}
                            </div>
                          </div>
                          <StatusBadge status="signal" label={s.status} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== PILAR 4: MINHA CONTA ==================== */}
      {pillar === "account" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleSaveProfile}
            className="space-y-4 rounded-3xl border border-white/[0.08] bg-[#19191E] p-6"
          >
            <h2 className="font-display text-lg font-bold text-[#F5F5F5]">Dados Pessoais</h2>
            <ToastBanner toast={profileMsg} onDismiss={() => setProfileMsg(null)} />

            <div>
              <label className="mb-1 block text-xs text-[#A1A1AA]">Nome Completo</label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full rounded-xl border border-white/[0.1] bg-[#121215] px-3.5 py-2.5 text-sm text-[#F5F5F5] outline-none focus:border-signal"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#A1A1AA]">Nome Artístico</label>
              <input
                value={artistName}
                onChange={(e) => setArtistName(e.target.value)}
                className="w-full rounded-xl border border-white/[0.1] bg-[#121215] px-3.5 py-2.5 text-sm text-[#F5F5F5] outline-none focus:border-signal"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#A1A1AA]">E-mail</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full rounded-xl border border-white/[0.1] bg-[#121215] px-3.5 py-2.5 text-sm text-[#F5F5F5] outline-none focus:border-signal"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#A1A1AA]">WhatsApp / Telefone</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-white/[0.1] bg-[#121215] px-3.5 py-2.5 text-sm text-[#F5F5F5] outline-none focus:border-signal"
              />
            </div>
            <button
              type="submit"
              className="rounded-full bg-signal px-6 py-2.5 text-xs font-semibold text-[#0B0B0C] hover:bg-signal-hover"
            >
              Salvar Alterações
            </button>
          </form>

          <div className="space-y-6">
            <form
              onSubmit={handleChangePassword}
              className="space-y-4 rounded-3xl border border-white/[0.08] bg-[#19191E] p-6"
            >
              <div className="flex items-center gap-2 font-display text-lg font-bold text-[#F5F5F5]">
                <KeyRound className="h-4 w-4 text-signal" /> Alterar Senha
              </div>
              <ToastBanner toast={passMsg} onDismiss={() => setPassMsg(null)} />

              <div>
                <label className="mb-1 block text-xs text-[#A1A1AA]">Senha Atual</label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.1] bg-[#121215] px-3.5 py-2.5 text-sm text-[#F5F5F5] outline-none focus:border-signal"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#A1A1AA]">
                  Nova Senha (mín. 8 caracteres)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.1] bg-[#121215] px-3.5 py-2.5 text-sm text-[#F5F5F5] outline-none focus:border-signal"
                />
              </div>
              <button
                type="submit"
                className="rounded-full bg-[#F5F5F5] px-6 py-2.5 text-xs font-semibold text-[#0B0B0C] hover:bg-white"
              >
                Atualizar Senha
              </button>
            </form>

            <div className="rounded-3xl border border-white/[0.08] bg-[#19191E] p-6">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-display text-base font-bold text-[#F5F5F5]">
                  <Monitor className="h-4 w-4 text-signal" /> Sessões Ativas ({sessions.length})
                </div>
                {sessions.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRevokeSession()}
                    className="font-mono text-[10px] text-red-300 hover:underline"
                  >
                    Encerrar outras
                  </button>
                )}
              </div>
              <div className="mt-4 space-y-2">
                {sessions.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-[#121215] px-4 py-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-mono text-[11px] text-[#F5F5F5]">
                        {s.isCurrent ? "Este dispositivo" : "Outra sessão"} • {s.ip}
                      </div>
                      <div className="truncate text-[10px] text-[#71717A]">{s.userAgent}</div>
                    </div>
                    {!s.isCurrent && (
                      <button
                        type="button"
                        onClick={() => handleRevokeSession(s.id)}
                        className="rounded-lg p-1.5 text-[#71717A] hover:text-red-300"
                        aria-label="Encerrar sessão"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
