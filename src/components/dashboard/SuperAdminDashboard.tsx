"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Check,
  Cpu,
  Disc3,
  DollarSign,
  Download,
  FileCheck2,
  Home,
  Megaphone,
  Music2,
  Package,
  Plus,
  Radio,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Sliders,
  Sparkles,
  Store,
  Ticket,
  Trash2,
  Upload,
  Users,
  Wallet,
} from "lucide-react";
import {
  DashboardNotification,
  DashboardShell,
  DashboardTab,
} from "@/components/dashboard/DashboardShell";
import { AnimatedWindowModal, WizardStep } from "@/components/dashboard/ui/AnimatedWindowModal";
import {
  ConfirmDialog,
  EmptyState,
  PillNavigation,
  SectionHeader,
  StatCard,
  StatusBadge,
  ToastBanner,
} from "@/components/dashboard/ui/DashboardPrimitives";
import type { GlobalSearchItem } from "@/components/dashboard/ui/GlobalSearchModal";
import { LicenseTiersEditor } from "@/components/dashboard/LicenseTiersEditor";
import { AdminServicesPanel } from "@/components/dashboard/AdminServicesPanel";
import { AiBeatManagerPanel } from "@/components/dashboard/AiBeatManagerPanel";
import { MultichannelPublishingPanel } from "@/components/dashboard/MultichannelPublishingPanel";
import { FinanceWalletPanel } from "@/components/dashboard/FinanceWalletPanel";
import { CURATED_PHOTOS } from "@/data/duace";
import type { AuthUser } from "@/lib/auth-context";
import {
  ALL_PERMISSIONS,
  Permission,
  PERMISSION_LABELS,
  ROLE_META,
  UserRole,
} from "@/server/rbac";

type PillarId = "home" | "studio" | "store" | "commercial" | "system";
type StudioSub = "ai-manager" | "publishing" | "ai-costs";
type StoreSub = "catalog" | "licenses" | "marketing";
type CommercialSub = "finance" | "orders" | "mix-master" | "schedule";
type SystemSub = "users" | "audit";

const PRODUCT_WIZARD_STEPS: WizardStep[] = [
  { id: "identity", label: "Tipo & Identidade" },
  { id: "pricing", label: "Preços & Descrição" },
  { id: "media", label: "Mídia & Publicação" },
];

const USER_WIZARD_STEPS: WizardStep[] = [
  { id: "account", label: "Dados de Acesso" },
  { id: "role", label: "Nível RBAC" },
];

const PRODUCT_TYPE_CARDS = [
  { id: "BEAT", label: "Beat", desc: "Instrumental com licenças" },
  { id: "INSTRUMENTAL", label: "Instrumental", desc: "Faixa exclusiva / trilha" },
  { id: "PLUGIN", label: "Plugin VST/AU", desc: "Software de áudio + licença" },
  { id: "SOUND_KIT", label: "Sound Kit", desc: "Drums, 808s & one-shots" },
  { id: "SAMPLE_PACK", label: "Sample Pack", desc: "Loops & composições" },
  { id: "PRESET", label: "Preset Bank", desc: "Timbres e presets de synth" },
];

interface OverviewData {
  metrics: {
    totalSalesCount: number;
    monthSalesCount: number;
    revenueBrl: number;
    revenueUsd: number;
    monthRevenueBrl: number;
    pendingOrdersCount: number;
    completedOrdersCount: number;
    totalUsers: number;
    activeUsers: number;
    totalProducts: number;
    publishedProducts: number;
    activeCoupons: number;
    activeBanners: number;
  };
  roleBreakdown: Record<UserRole, number>;
  topProducts: {
    id: string;
    title: string;
    type: string;
    category: string;
    priceBrl: number;
    salesCount: number;
    published: boolean;
  }[];
  recentOrders: {
    id: string;
    orderNumber: string;
    buyerName: string;
    buyerEmail: string;
    currency: string;
    totalAmount: number;
    status: string;
    createdAt: string;
  }[];
}

interface ProductItem {
  id: string;
  slug: string;
  type: string;
  title: string;
  category: string;
  tags: string[];
  descriptionPt: string;
  priceBrl: number;
  priceUsd: number;
  promoPriceBrl: number | null;
  bpm: number | null;
  musicalKey: string | null;
  coverUrl: string | null;
  privateFileKey: string | null;
  published: boolean;
  featured: boolean;
  salesCount: number;
}

interface CouponItem {
  id: string;
  code: string;
  discountType: string;
  discountValue: number;
  active: boolean;
  usageCount: number;
  maxUses: number | null;
}

interface BannerItem {
  id: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaHref: string;
  active: boolean;
}

interface AuditEntry {
  id: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  details: string;
  ip: string;
  createdAt: string;
}

interface IntegrationsHealth {
  mercadoPagoConfigured: boolean;
  stripeConfigured: boolean;
  googleCalendarConfigured: boolean;
  resendConfigured: boolean;
}

export function SuperAdminDashboard({ initialUser }: { initialUser: AuthUser }) {
  // 5-Pillar Navigation + Sub-navigation Pills
  const [pillar, setPillar] = useState<PillarId>("home");
  const [studioSub, setStudioSub] = useState<StudioSub>("ai-manager");
  const [storeSub, setStoreSub] = useState<StoreSub>("catalog");
  const [commercialSub, setCommercialSub] = useState<CommercialSub>("finance");
  const [systemSub, setSystemSub] = useState<SystemSub>("users");

  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [coupons, setCoupons] = useState<CouponItem[]>([]);
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [integrations, setIntegrations] = useState<IntegrationsHealth | null>(null);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);

  // Quick Inspector Selected Context
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  // Confirm Dialog for critical operations
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    danger?: boolean;
    onConfirm: () => Promise<void>;
  } | null>(null);

  // Users filters & modals
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("ALL");
  const [showNewUser, setShowNewUser] = useState(false);
  const [userWizardStep, setUserWizardStep] = useState(0);
  const [newUserForm, setNewUserForm] = useState({
    fullName: "",
    email: "",
    password: "",
    role: "ADMIN" as "ADMIN" | "SALES_MARKETING" | "CLIENT",
  });
  const [editingUser, setEditingUser] = useState<AuthUser | null>(null);
  const [editRole, setEditRole] = useState<UserRole>("CLIENT");
  const [editPerms, setEditPerms] = useState<Permission[]>([]);

  // Marketplace Product Animated Wizard Modal
  const [showNewProduct, setShowNewProduct] = useState(false);
  const [prodWizardStep, setProdWizardStep] = useState(0);
  const [prodSearch, setProdSearch] = useState("");
  const [prodForm, setProdForm] = useState({
    type: "BEAT",
    title: "",
    category: "Trap",
    tags: "",
    descriptionPt: "",
    priceBrl: "149",
    priceUsd: "35",
    promoPriceBrl: "",
    bpm: "",
    musicalKey: "",
    coverUrl: "",
    privateFileKey: "",
    published: true,
    featured: false,
  });
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingMaster, setUploadingMaster] = useState(false);

  // Marketing Animated Modals
  const [showNewCoupon, setShowNewCoupon] = useState(false);
  const [showNewBanner, setShowNewBanner] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [couponType, setCouponType] = useState<"PERCENT" | "FIXED_BRL">("PERCENT");
  const [couponVal, setCouponVal] = useState("15");
  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerSubtitle, setBannerSubtitle] = useState("");

  const notify = (ok: boolean, text: string) => {
    setToast({ ok, text });
    setTimeout(() => setToast(null), 4500);
  };

  const loadAll = useCallback(async () => {
    const [ovR, usR, prR, mkR, auR, svR] = await Promise.all([
      fetch("/api/admin/overview", { cache: "no-store" }),
      fetch("/api/admin/users", { cache: "no-store" }),
      fetch("/api/admin/products", { cache: "no-store" }),
      fetch("/api/admin/marketing", { cache: "no-store" }),
      fetch("/api/admin/audit", { cache: "no-store" }),
      fetch("/api/admin/services", { cache: "no-store" }),
    ]);
    if (ovR.ok) setOverview(await ovR.json());
    if (usR.ok) setUsers((await usR.json()).users || []);
    if (prR.ok) setProducts((await prR.json()).products || []);
    if (mkR.ok) {
      const m = await mkR.json();
      setCoupons(m.coupons || []);
      setBanners(m.banners || []);
    }
    if (auR.ok) setAuditLogs((await auR.json()).auditLogs || []);
    if (svR.ok) {
      const sv = await svR.json();
      setIntegrations(sv.integrations || null);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // --- USER ACTIONS ---
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newUserForm),
    });
    const data = await res.json();
    if (!res.ok) return notify(false, data.error || "Erro ao criar usuário.");
    notify(true, `Usuário ${data.user.email} criado como ${ROLE_META[data.user.role as UserRole].labelPt}.`);
    setShowNewUser(false);
    setNewUserForm({ fullName: "", email: "", password: "", role: "ADMIN" });
    loadAll();
  };

  const openPermissionsEditor = (u: AuthUser) => {
    setEditingUser(u);
    setEditRole(u.role);
    setEditPerms(u.permissions);
  };

  const handleSaveUserPerms = async () => {
    if (!editingUser) return;
    const res = await fetch(`/api/admin/users/${editingUser.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: editRole, permissions: editPerms }),
    });
    const data = await res.json();
    if (!res.ok) return notify(false, data.error || "Erro ao salvar permissões.");
    notify(true, `Permissões de ${editingUser.fullName} atualizadas.`);
    setEditingUser(null);
    loadAll();
  };

  const handleToggleUserStatus = async (u: AuthUser) => {
    const nextStatus = u.status === "ACTIVE" ? "BLOCKED" : "ACTIVE";
    const res = await fetch(`/api/admin/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    const data = await res.json();
    if (!res.ok) return notify(false, data.error || "Erro ao alterar status.");
    notify(true, `Conta ${u.email} ${nextStatus === "BLOCKED" ? "bloqueada" : "reativada"}.`);
    loadAll();
  };

  const askDeleteUser = (u: AuthUser) => {
    setConfirmState({
      title: `Excluir conta ${u.fullName}?`,
      description: `Esta ação remove permanentemente o acesso de ${u.email} e encerra suas sessões ativas.`,
      confirmLabel: "Excluir Usuário",
      danger: true,
      onConfirm: async () => {
        const res = await fetch(`/api/admin/users/${u.id}`, { method: "DELETE" });
        const data = await res.json();
        if (!res.ok) notify(false, data.error || "Erro ao excluir.");
        else {
          notify(true, `Usuário ${u.email} excluído.`);
          if (selectedUserId === u.id) setSelectedUserId(null);
          await loadAll();
        }
      },
    });
  };

  // --- MARKETPLACE ACTIONS ---
  const handleFileUpload = async (file: File, kind: "COVER" | "DIGITAL_MASTER") => {
    if (kind === "COVER") setUploadingCover(true);
    else setUploadingMaster(true);

    const fd = new FormData();
    fd.append("file", file);
    fd.append("kind", kind);
    try {
      const res = await fetch("/api/admin/uploads", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        notify(false, data.error || "Erro no upload.");
        return;
      }
      if (kind === "COVER") {
        setProdForm((p) => ({ ...p, coverUrl: data.publicUrl }));
        notify(true, "Capa enviada com sucesso.");
      } else {
        setProdForm((p) => ({ ...p, privateFileKey: data.privateFileKey }));
        notify(true, "Arquivo digital salvo no storage privado.");
      }
    } finally {
      setUploadingCover(false);
      setUploadingMaster(false);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: prodForm.type,
        title: prodForm.title,
        category: prodForm.category,
        tags: prodForm.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        descriptionPt: prodForm.descriptionPt,
        priceBrl: Number(prodForm.priceBrl) || 0,
        priceUsd: Number(prodForm.priceUsd) || 0,
        promoPriceBrl: prodForm.promoPriceBrl ? Number(prodForm.promoPriceBrl) : null,
        bpm: prodForm.bpm ? Number(prodForm.bpm) : null,
        musicalKey: prodForm.musicalKey || null,
        coverUrl: prodForm.coverUrl || null,
        privateFileKey: prodForm.privateFileKey || null,
        published: prodForm.published,
        featured: prodForm.featured,
      }),
    });
    const data = await res.json();
    if (!res.ok) return notify(false, data.error || "Erro ao cadastrar produto.");
    notify(true, `Produto "${data.product.title}" adicionado à loja.`);
    setShowNewProduct(false);
    setProdForm({
      type: "BEAT",
      title: "",
      category: "Trap",
      tags: "",
      descriptionPt: "",
      priceBrl: "149",
      priceUsd: "35",
      promoPriceBrl: "",
      bpm: "",
      musicalKey: "",
      coverUrl: "",
      privateFileKey: "",
      published: true,
      featured: false,
    });
    loadAll();
  };

  const handleToggleProductPublished = async (p: ProductItem) => {
    const res = await fetch(`/api/admin/products/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ published: !p.published }),
    });
    if (res.ok) {
      notify(true, `Produto "${p.title}" ${!p.published ? "publicado" : "ocultado"}.`);
      loadAll();
    }
  };

  const askDeleteProduct = (p: ProductItem) => {
    setConfirmState({
      title: `Excluir "${p.title}"?`,
      description: "O produto será removido permanentemente do catálogo do Marketplace.",
      confirmLabel: "Excluir Produto",
      danger: true,
      onConfirm: async () => {
        const res = await fetch(`/api/admin/products/${p.id}`, { method: "DELETE" });
        if (res.ok) {
          notify(true, `Produto "${p.title}" removido.`);
          if (selectedProductId === p.id) setSelectedProductId(null);
          await loadAll();
        }
      },
    });
  };

  const askRefundOrder = (o: OverviewData["recentOrders"][number]) => {
    setConfirmState({
      title: `Reembolsar pedido ${o.orderNumber}?`,
      description:
        "Esta operação estorna o pagamento (quando liquidado no gateway), revoga downloads/chaves de plugin e libera horários agendados.",
      confirmLabel: "Confirmar Reembolso",
      danger: true,
      onConfirm: async () => {
        const r = await fetch(`/api/admin/orders/${o.id}/refund`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason: "Reembolso aprovado pelo Super Admin DUACE" }),
        });
        const d = await r.json();
        if (!r.ok) notify(false, d.error || "Erro ao reembolsar.");
        else {
          notify(true, `Pedido ${o.orderNumber} reembolsado e acessos revogados.`);
          await loadAll();
        }
      },
    });
  };

  // --- MARKETING ACTIONS ---
  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/marketing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        resource: "COUPON",
        code: couponCode,
        discountType: couponType,
        discountValue: Number(couponVal) || 10,
      }),
    });
    const data = await res.json();
    if (!res.ok) return notify(false, data.error || "Erro ao criar cupom.");
    notify(true, `Cupom ${data.coupon.code} criado.`);
    setCouponCode("");
    setShowNewCoupon(false);
    loadAll();
  };

  const handleCreateBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/marketing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        resource: "BANNER",
        title: bannerTitle,
        subtitle: bannerSubtitle,
      }),
    });
    const data = await res.json();
    if (!res.ok) return notify(false, data.error || "Erro ao criar banner.");
    notify(true, `Banner "${data.banner.title}" criado.`);
    setBannerTitle("");
    setBannerSubtitle("");
    setShowNewBanner(false);
    loadAll();
  };

  const handleToggleMarketing = async (
    resource: "COUPON" | "BANNER",
    id: string,
    active: boolean
  ) => {
    const res = await fetch("/api/admin/marketing", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resource, id, active }),
    });
    if (res.ok) loadAll();
  };

  // Filtered lists
  const filteredUsers = users.filter((u) => {
    if (userRoleFilter !== "ALL" && u.role !== userRoleFilter) return false;
    if (!userSearch.trim()) return true;
    const q = userSearch.toLowerCase();
    return u.fullName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
  });

  const filteredProducts = products.filter((p) => {
    if (!prodSearch.trim()) return true;
    const q = prodSearch.toLowerCase();
    return (
      p.title.toLowerCase().includes(q) ||
      p.type.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  });

  // 5 Main Pillars (Clean Navigation Rail)
  const pillars: DashboardTab[] = [
    { id: "home", label: "Início", icon: <Home className="h-[18px] w-[18px]" /> },
    { id: "studio", label: "Estúdio IA", icon: <Sparkles className="h-[18px] w-[18px]" /> },
    {
      id: "store",
      label: "Loja",
      icon: <Store className="h-[18px] w-[18px]" />,
      badge: products.length,
    },
    {
      id: "commercial",
      label: "Comercial",
      icon: <ShoppingBag className="h-[18px] w-[18px]" />,
      badge: overview?.metrics.totalSalesCount ?? 0,
    },
    {
      id: "system",
      label: "Sistema",
      icon: <Settings className="h-[18px] w-[18px]" />,
      badge: users.length,
    },
  ];

  // Global Search Index (RBAC-scoped to Super Admin DUACE)
  const searchItems: GlobalSearchItem[] = useMemo(() => {
    const navShortcuts: GlobalSearchItem[] = [
      {
        id: "nav-ai-beat",
        category: "Navegação & Ações",
        title: "AI Beat Manager — Enviar Novo Beat",
        subtitle: "Upload WAV/MP3, DSP, Naming, Capas e Vídeo MP4",
        keywords: ["beat", "upload", "wav", "mp3", "dsp", "capa", "video", "reels", "ia"],
        icon: <Sparkles className="h-4 w-4" />,
        onSelect: () => {
          setPillar("studio");
          setStudioSub("ai-manager");
        },
      },
      {
        id: "nav-publishing",
        category: "Navegação & Ações",
        title: "Publicações YouTube & Instagram Reels",
        subtitle: "OAuth, agendamento e pacote manual .TXT",
        keywords: ["youtube", "instagram", "reels", "shorts", "publicar", "oauth"],
        icon: <Radio className="h-4 w-4" />,
        onSelect: () => {
          setPillar("studio");
          setStudioSub("publishing");
        },
      },
      {
        id: "nav-ai-costs",
        category: "Navegação & Ações",
        title: "Custos de IA & Limites Mensais",
        subtitle: "Orçamento, privacidade e regras de precificação",
        keywords: ["custo", "ia", "orcamento", "limite", "gemini", "openai"],
        icon: <DollarSign className="h-4 w-4" />,
        onSelect: () => {
          setPillar("studio");
          setStudioSub("ai-costs");
        },
      },
      {
        id: "nav-catalog",
        category: "Navegação & Ações",
        title: "Catálogo & Novo Produto no Marketplace",
        subtitle: "Beats, Plugins, Sound Kits, Sample Packs e Presets",
        keywords: ["loja", "produto", "beat", "plugin", "sound kit", "cadastrar"],
        icon: <Disc3 className="h-4 w-4" />,
        onSelect: () => {
          setPillar("store");
          setStoreSub("catalog");
        },
      },
      {
        id: "nav-licenses",
        category: "Navegação & Ações",
        title: "Licenças & Contratos PDF",
        subtitle: "Editar Basic, Premium, Unlimited e Exclusive",
        keywords: ["licenca", "contrato", "pdf", "preco", "basic", "premium", "exclusive"],
        icon: <FileCheck2 className="h-4 w-4" />,
        onSelect: () => {
          setPillar("store");
          setStoreSub("licenses");
        },
      },
      {
        id: "nav-marketing",
        category: "Navegação & Ações",
        title: "Cupons de Desconto & Banners",
        subtitle: "Criar promoções e campanhas da loja",
        keywords: ["cupom", "desconto", "banner", "marketing", "promocao"],
        icon: <Megaphone className="h-4 w-4" />,
        onSelect: () => {
          setPillar("store");
          setStoreSub("marketing");
        },
      },
      {
        id: "nav-finance",
        category: "Navegação & Ações",
        title: "Financeiro, Saldo, Analytics & Saque Crypto/PIX",
        subtitle: "Controlar saldo do mês, ver o que vende mais e sacar para PIX ou Crypto Wallet",
        keywords: ["saldo", "saque", "crypto", "wallet", "usdt", "btc", "pix", "faturamento", "analytics", "financeiro", "extrato"],
        icon: <Wallet className="h-4 w-4" />,
        onSelect: () => {
          setPillar("commercial");
          setCommercialSub("finance");
        },
      },
      {
        id: "nav-orders",
        category: "Navegação & Ações",
        title: "Pedidos, Vendas, CSV & Reembolsos",
        subtitle: "Acompanhar pagamentos e exportar relatórios",
        keywords: ["pedido", "venda", "csv", "reembolso"],
        icon: <ShoppingBag className="h-4 w-4" />,
        onSelect: () => {
          setPillar("commercial");
          setCommercialSub("orders");
        },
      },
      {
        id: "nav-mix-master",
        category: "Navegação & Ações",
        title: "Solicitações de Mix & Master",
        subtitle: "Projetos enviados, stems e entregas",
        keywords: ["mix", "master", "servico", "stems"],
        icon: <Sliders className="h-4 w-4" />,
        onSelect: () => {
          setPillar("commercial");
          setCommercialSub("mix-master");
        },
      },
      {
        id: "nav-schedule",
        category: "Navegação & Ações",
        title: "Agenda de Estúdio & Mentorias",
        subtitle: "Sessões presenciais, Google Calendar e integrações",
        keywords: ["agenda", "calendario", "sessao", "mentoria", "google calendar"],
        icon: <Calendar className="h-4 w-4" />,
        onSelect: () => {
          setPillar("commercial");
          setCommercialSub("schedule");
        },
      },
      {
        id: "nav-users",
        category: "Navegação & Ações",
        title: "Usuários & Permissões RBAC",
        subtitle: "Gerenciar Admins, Vendas, Clientes e bloqueios",
        keywords: ["usuario", "permissao", "rbac", "admin", "bloquear", "cliente"],
        icon: <Users className="h-4 w-4" />,
        onSelect: () => {
          setPillar("system");
          setSystemSub("users");
        },
      },
      {
        id: "nav-backup",
        category: "Navegação & Ações",
        title: "Logs de Auditoria & Backup JSON",
        subtitle: "Histórico de segurança e exportação sanitizada",
        keywords: ["auditoria", "backup", "json", "log", "seguranca"],
        icon: <ShieldCheck className="h-4 w-4" />,
        onSelect: () => {
          setPillar("system");
          setSystemSub("audit");
        },
      },
    ];

    const prodHits: GlobalSearchItem[] = products.map((p) => ({
      id: `prd-${p.id}`,
      category: "Catálogo da Loja",
      title: p.title,
      subtitle: `${p.type} • R$ ${p.priceBrl} / $${p.priceUsd} • ${p.published ? "Publicado" : "Rascunho"}`,
      keywords: [p.category, ...p.tags],
      icon: <Disc3 className="h-4 w-4" />,
      onSelect: () => {
        setSelectedUserId(null);
        setSelectedProductId(p.id);
        setPillar("store");
        setStoreSub("catalog");
      },
    }));

    const userHits: GlobalSearchItem[] = users.map((u) => ({
      id: `usr-${u.id}`,
      category: "Usuários",
      title: u.fullName,
      subtitle: `${u.email} • ${ROLE_META[u.role].labelPt}`,
      keywords: [u.role, u.status],
      icon: <Users className="h-4 w-4" />,
      onSelect: () => {
        setSelectedProductId(null);
        setSelectedUserId(u.id);
        setPillar("system");
        setSystemSub("users");
      },
    }));

    return [...navShortcuts, ...prodHits, ...userHits];
  }, [products, users]);

  // Topbar Notifications (real integration states)
  const notifications: DashboardNotification[] = useMemo(() => {
    const list: DashboardNotification[] = [];
    if (integrations) {
      if (!integrations.mercadoPagoConfigured || !integrations.stripeConfigured) {
        list.push({
          id: "notif-pay",
          title: "Gateways de Pagamento",
          detail: `Mercado Pago: ${integrations.mercadoPagoConfigured ? "Ativo" : "Aguardando chave"} • Stripe: ${integrations.stripeConfigured ? "Ativo" : "Aguardando chave"}`,
          tone: "warning",
          onClick: () => {
            setPillar("commercial");
            setCommercialSub("schedule");
          },
        });
      }
      if (!integrations.googleCalendarConfigured) {
        list.push({
          id: "notif-cal",
          title: "Google Calendar (Agenda Local Ativa)",
          detail: "Agenda protegida contra duplicidades + .ICS ativo. Configure a Service Account para sync automático.",
          tone: "neutral",
          onClick: () => {
            setPillar("commercial");
            setCommercialSub("schedule");
          },
        });
      }
    }
    list.push({
      id: "notif-dsp",
      title: "AI Beat Manager DSP & FFmpeg",
      detail: "Análise local WAV/MP3, capas PNG e renderizador MP4 operando a US$ 0,00.",
      tone: "success",
      onClick: () => {
        setPillar("studio");
        setStudioSub("ai-manager");
      },
    });
    return list;
  }, [integrations]);

  const m = overview?.metrics;
  const inspectedProduct = products.find((p) => p.id === selectedProductId) || null;
  const inspectedUser = users.find((u) => u.id === selectedUserId) || null;

  // Contextual Pillar Titles
  const headerCopy: Record<PillarId, { title: string; subtitle: string }> = {
    home: {
      title: "Centro de Operações DUACE",
      subtitle: "Visão limpa da sua plataforma musical, loja e automação IA",
    },
    studio: {
      title: "Estúdio IA & Publicação",
      subtitle: "Suba seus beats, gere capas/vídeos MP4, publique e controle custos",
    },
    store: {
      title: "Loja & Licenciamento",
      subtitle: "Gerencie catálogo, preços, licenças PDF, cupons e banners",
    },
    commercial: {
      title: "Operação Comercial",
      subtitle: "Pedidos reais, Mix & Master e agenda de estúdio sem conflitos",
    },
    system: {
      title: "Sistema & Governança",
      subtitle: "Controle de usuários RBAC, logs de auditoria e backup seguro",
    },
  };

  // ==================== ZONE 3: CONTEXTUAL QUICK INSPECTOR ====================
  const inspectorNode = inspectedProduct ? (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#19191E]">
        <div className="relative aspect-[4/3] w-full bg-[#0B0B0C]">
          <Image
            src={inspectedProduct.coverUrl || CURATED_PHOTOS.heroLedMono}
            alt={inspectedProduct.title}
            fill
            sizes="300px"
            className="object-cover"
          />
          <span className="absolute left-3 top-3 rounded-full bg-black/75 px-2.5 py-1 font-mono text-[10px] font-semibold text-signal backdrop-blur-md">
            {inspectedProduct.type}
          </span>
        </div>
        <div className="p-4">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display text-base font-bold text-[#F5F5F5]">
              {inspectedProduct.title}
            </h3>
            <StatusBadge
              status={inspectedProduct.published ? "success" : "neutral"}
              label={inspectedProduct.published ? "No Ar" : "Oculto"}
            />
          </div>
          <p className="mt-1 text-xs text-[#71717A]">{inspectedProduct.category}</p>

          <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-white/[0.06] bg-[#121215] p-3 font-mono text-xs">
            <div>
              <div className="text-[10px] text-[#71717A]">Brasil</div>
              <div className="font-bold text-[#F5F5F5]">R$ {inspectedProduct.priceBrl}</div>
            </div>
            <div>
              <div className="text-[10px] text-[#71717A]">Global</div>
              <div className="font-bold text-bronze-soft">${inspectedProduct.priceUsd}</div>
            </div>
          </div>

          <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-[#A1A1AA]">
            {inspectedProduct.descriptionPt}
          </p>

          <div className="mt-4 space-y-2">
            <button
              type="button"
              onClick={() => handleToggleProductPublished(inspectedProduct)}
              className="w-full rounded-full bg-signal py-2.5 text-xs font-semibold text-[#0B0B0C] hover:bg-signal-hover"
            >
              {inspectedProduct.published ? "Ocultar da Loja" : "Publicar na Loja"}
            </button>
            <div className="grid grid-cols-2 gap-2">
              <Link
                href={inspectedProduct.type === "PLUGIN" ? "/plugins" : "/beats"}
                className="inline-flex items-center justify-center gap-1 rounded-full border border-white/[0.1] bg-[#121215] py-2 text-xs text-[#F5F5F5] hover:border-white/25"
              >
                Ver Loja <ArrowUpRight className="h-3 w-3" />
              </Link>
              <button
                type="button"
                onClick={() => askDeleteProduct(inspectedProduct)}
                className="rounded-full border border-red-500/25 bg-red-500/10 py-2 text-xs text-red-300 hover:bg-red-500/20"
              >
                Excluir
              </button>
            </div>
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={() => setSelectedProductId(null)}
        className="w-full text-center font-mono text-[10px] text-[#71717A] hover:text-[#F5F5F5]"
      >
        Limpar seleção
      </button>
    </div>
  ) : inspectedUser ? (
    <div className="space-y-4">
      <div className="rounded-2xl border border-white/[0.08] bg-[#19191E] p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-signal/15 font-mono text-sm font-bold text-signal">
            {inspectedUser.fullName.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h3 className="truncate font-display text-sm font-bold text-[#F5F5F5]">
              {inspectedUser.fullName}
            </h3>
            <p className="truncate font-mono text-[10px] text-[#71717A]">{inspectedUser.email}</p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <StatusBadge status="signal" label={ROLE_META[inspectedUser.role].labelPt} />
          <StatusBadge
            status={inspectedUser.status === "ACTIVE" ? "success" : "danger"}
            label={inspectedUser.status}
          />
        </div>

        <div className="mt-4 border-t border-white/[0.08] pt-4">
          <div className="mb-2 font-mono text-[10px] text-[#71717A] uppercase">
            Permissões ({inspectedUser.permissions.length})
          </div>
          <div className="flex flex-wrap gap-1">
            {inspectedUser.permissions.length === 0 ? (
              <span className="text-xs text-[#71717A]">Somente painel do cliente.</span>
            ) : (
              inspectedUser.permissions.slice(0, 6).map((p) => (
                <span
                  key={p}
                  className="rounded-lg bg-[#121215] px-2 py-0.5 font-mono text-[10px] text-[#A1A1AA]"
                >
                  {p}
                </span>
              ))
            )}
          </div>
        </div>

        {!inspectedUser.isOwner && (
          <div className="mt-5 space-y-2">
            <button
              type="button"
              onClick={() => openPermissionsEditor(inspectedUser)}
              className="w-full rounded-full bg-signal py-2.5 text-xs font-semibold text-[#0B0B0C] hover:bg-signal-hover"
            >
              Editar Nível &amp; Permissões
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleToggleUserStatus(inspectedUser)}
                className="rounded-full border border-white/[0.1] bg-[#121215] py-2 text-xs text-[#F5F5F5]"
              >
                {inspectedUser.status === "ACTIVE" ? "Bloquear" : "Ativar"}
              </button>
              <button
                type="button"
                onClick={() => askDeleteUser(inspectedUser)}
                className="rounded-full border border-red-500/25 bg-red-500/10 py-2 text-xs text-red-300"
              >
                Excluir
              </button>
            </div>
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={() => setSelectedUserId(null)}
        className="w-full text-center font-mono text-[10px] text-[#71717A] hover:text-[#F5F5F5]"
      >
        Limpar seleção
      </button>
    </div>
  ) : (
    <div className="space-y-4">
      {/* Quick Actions Card */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#19191E] p-4">
        <div className="text-xs font-semibold text-[#F5F5F5]">Atalhos de 1 Clique</div>
        <div className="mt-3 space-y-2">
          <button
            type="button"
            onClick={() => {
              setPillar("studio");
              setStudioSub("ai-manager");
            }}
            className="flex w-full items-center justify-between rounded-xl bg-signal px-3.5 py-2.5 text-xs font-semibold text-[#0B0B0C] transition-colors hover:bg-signal-hover"
          >
            <span className="flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5" /> Subir Novo Beat (IA)
            </span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              setPillar("store");
              setStoreSub("catalog");
              setShowNewProduct(true);
            }}
            className="flex w-full items-center justify-between rounded-xl border border-white/[0.08] bg-[#121215] px-3.5 py-2.5 text-xs font-medium text-[#F5F5F5] hover:border-white/20"
          >
            <span className="flex items-center gap-2">
              <Plus className="h-3.5 w-3.5 text-signal" /> Novo Produto Digital
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#71717A]" />
          </button>

          <button
            type="button"
            onClick={() => {
              setPillar("store");
              setStoreSub("licenses");
            }}
            className="flex w-full items-center justify-between rounded-xl border border-white/[0.08] bg-[#121215] px-3.5 py-2.5 text-xs font-medium text-[#F5F5F5] hover:border-white/20"
          >
            <span className="flex items-center gap-2">
              <FileCheck2 className="h-3.5 w-3.5 text-bronze-soft" /> Configurar Licenças PDF
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#71717A]" />
          </button>

          <a
            href="/api/admin/backup"
            className="flex w-full items-center justify-between rounded-xl border border-white/[0.08] bg-[#121215] px-3.5 py-2.5 text-xs font-medium text-[#A1A1AA] hover:border-white/20 hover:text-[#F5F5F5]"
          >
            <span className="flex items-center gap-2">
              <Download className="h-3.5 w-3.5 text-[#71717A]" /> Baixar Backup JSON
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#71717A]" />
          </a>
        </div>
      </div>

      {/* Live Integrations Status */}
      {integrations && (
        <div className="rounded-2xl border border-white/[0.08] bg-[#19191E] p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#F5F5F5]">Integrações</span>
            <button
              type="button"
              onClick={() => {
                setPillar("commercial");
                setCommercialSub("schedule");
              }}
              className="font-mono text-[10px] text-signal hover:underline"
            >
              Detalhes
            </button>
          </div>
          <div className="space-y-2 text-xs">
            {[
              { name: "DSP Local & FFmpeg", ok: true },
              { name: "Mercado Pago (PIX)", ok: integrations.mercadoPagoConfigured },
              { name: "Stripe (USD)", ok: integrations.stripeConfigured },
              { name: "Google Calendar", ok: integrations.googleCalendarConfigured },
            ].map((it) => (
              <div
                key={it.name}
                className="flex items-center justify-between rounded-xl bg-[#121215] px-3 py-2"
              >
                <span className="text-[#A1A1AA]">{it.name}</span>
                <span
                  className={`h-2 w-2 rounded-full ${it.ok ? "bg-emerald-400" : "bg-amber-400"}`}
                  title={it.ok ? "Ativo" : "Aguardando chave no .env.local"}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Security Feed */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#19191E] p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-[#F5F5F5]">Atividade Recente</span>
          <button
            type="button"
            onClick={() => {
              setPillar("system");
              setSystemSub("audit");
            }}
            className="font-mono text-[10px] text-signal hover:underline"
          >
            Ver tudo
          </button>
        </div>
        <div className="space-y-2">
          {auditLogs.slice(0, 4).map((log) => (
            <div key={log.id} className="rounded-xl bg-[#121215] p-2.5 text-[11px]">
              <div className="truncate font-mono text-[10px] font-semibold text-signal">
                {log.action}
              </div>
              <div className="mt-0.5 line-clamp-2 text-[#A1A1AA]">{log.details}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <DashboardShell
      user={initialUser}
      tabs={pillars}
      activeTab={pillar}
      onSelectTab={(id) => setPillar(id as PillarId)}
      title={headerCopy[pillar].title}
      subtitle={headerCopy[pillar].subtitle}
      summaryPill={{
        icon: <Wallet className="h-3.5 w-3.5" />,
        value: `R$ ${(m?.revenueBrl ?? 0).toLocaleString("pt-BR")}`,
        label: "Saldo & Financeiro",
        onClick: () => {
          setPillar("commercial");
          setCommercialSub("finance");
        },
      }}
      searchItems={searchItems}
      notifications={notifications}
      inspector={inspectorNode}
      inspectorTitle={
        inspectedProduct
          ? "Produto Selecionado"
          : inspectedUser
            ? "Usuário Selecionado"
            : "Inspetor Rápido"
      }
    >
      <div className="space-y-6">
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

        {/* ==================== PILAR 1: INÍCIO ==================== */}
        {pillar === "home" && (
          <div className="space-y-6">
            {/* Hero Spotlight Card (inspired by reference visual hierarchy) */}
            <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#19191E] p-6 sm:p-7">
              <div className="grid items-center gap-6 md:grid-cols-12">
                <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0B0B0C] md:col-span-5">
                  <Image
                    src={CURATED_PHOTOS.heroLedMono}
                    alt="DUACE Studio"
                    fill
                    sizes="(max-width: 768px) 100vw, 40vw"
                    className="object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-3.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 font-mono text-[10px] text-signal backdrop-blur-md">
                      <Cpu className="h-3 w-3" /> DSP Local + FFmpeg Ativos
                    </span>
                  </div>
                </div>

                <div className="md:col-span-7">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-signal/30 bg-signal/10 px-3 py-1 font-mono text-[10px] font-semibold text-signal uppercase">
                    SUPER ADMIN • DUACE OS
                  </span>
                  <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-[#F5F5F5] sm:text-3xl">
                    Olá, DUACE. Pronto para lançar seu próximo beat?
                  </h2>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#A1A1AA]">
                    Arraste um arquivo WAV ou MP3 no Estúdio IA para extrair BPM, tonalidade,
                    gerar capas em 3 formatos, renderizar vídeos MP4 e publicar na loja em minutos.
                  </p>

                  <div className="mt-5 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setPillar("studio");
                        setStudioSub("ai-manager");
                      }}
                      className="inline-flex items-center gap-2 rounded-full bg-signal px-5 py-2.5 text-xs font-semibold text-[#0B0B0C] transition-colors hover:bg-signal-hover"
                    >
                      <Sparkles className="h-4 w-4" /> Enviar Novo Beat no AI Beat Manager
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPillar("store");
                        setStoreSub("catalog");
                        setProdWizardStep(0);
                        setShowNewProduct(true);
                      }}
                      className="inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-[#121215] px-5 py-2.5 text-xs font-medium text-[#F5F5F5] hover:border-white/25"
                    >
                      <Plus className="h-4 w-4" /> Cadastrar Produto
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* 4 Clean Real KPIs */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label="Saldo & Faturamento (BRL)"
                value={`R$ ${(m?.revenueBrl ?? 0).toLocaleString("pt-BR")}`}
                hint={`USD $${(m?.revenueUsd ?? 0).toLocaleString("en-US")} • Clique para sacar & ver analytics`}
                icon={<Wallet className="h-4 w-4" />}
                accent="signal"
                onClick={() => {
                  setPillar("commercial");
                  setCommercialSub("finance");
                }}
              />
              <StatCard
                label="Produtos na Loja"
                value={m?.publishedProducts ?? 0}
                hint={`${m?.totalProducts ?? 0} cadastrados no catálogo`}
                icon={<Disc3 className="h-4 w-4" />}
                onClick={() => {
                  setPillar("store");
                  setStoreSub("catalog");
                }}
              />
              <StatCard
                label="Pedidos Concluídos"
                value={m?.completedOrdersCount ?? 0}
                hint={`${m?.pendingOrdersCount ?? 0} pendentes`}
                icon={<ShoppingBag className="h-4 w-4" />}
                accent="bronze"
                onClick={() => {
                  setPillar("commercial");
                  setCommercialSub("orders");
                }}
              />
              <StatCard
                label="Usuários Cadastrados"
                value={m?.totalUsers ?? 0}
                hint={`${m?.activeUsers ?? 0} ativos na plataforma`}
                icon={<Users className="h-4 w-4" />}
                onClick={() => {
                  setPillar("system");
                  setSystemSub("users");
                }}
              />
            </div>

            {/* Visual Catalog Grid (Click any card to inspect on right panel!) */}
            <div>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[#F5F5F5]">
                  Beats &amp; Produtos Recentes
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setPillar("store");
                    setStoreSub("catalog");
                  }}
                  className="font-mono text-[11px] text-signal hover:underline"
                >
                  Ver catálogo completo →
                </button>
              </div>

              {products.length === 0 ? (
                <EmptyState
                  title="Nenhum produto publicado ainda"
                  description="Use o AI Beat Manager ou cadastre manualmente seu primeiro Beat ou Plugin."
                />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {products.slice(0, 6).map((p) => {
                    const selected = selectedProductId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setSelectedUserId(null);
                          setSelectedProductId(p.id);
                        }}
                        className={`group overflow-hidden rounded-2xl border p-3 text-left transition-all ${
                          selected
                            ? "border-signal bg-[#202026]"
                            : "border-white/[0.08] bg-[#19191E] hover:border-white/[0.18]"
                        }`}
                      >
                        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-[#0B0B0C]">
                          <Image
                            src={p.coverUrl || CURATED_PHOTOS.heroLedMono}
                            alt={p.title}
                            fill
                            sizes="(max-width: 768px) 100vw, 33vw"
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <span className="absolute left-2.5 top-2.5 rounded-full bg-black/70 px-2.5 py-0.5 font-mono text-[9px] font-semibold text-[#F5F5F5] backdrop-blur-md">
                            {p.type}
                          </span>
                        </div>
                        <div className="mt-3 px-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-display text-sm font-bold text-[#F5F5F5]">
                              {p.title}
                            </span>
                            <span className="shrink-0 font-mono text-xs font-semibold text-signal">
                              R$ {p.priceBrl}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center justify-between text-[11px] text-[#71717A]">
                            <span className="truncate">{p.category}</span>
                            <span>{p.salesCount} vendas</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== PILAR 2: ESTÚDIO IA ==================== */}
        {pillar === "studio" && (
          <div className="space-y-6">
            <PillNavigation
              activeId={studioSub}
              onChange={(id) => setStudioSub(id as StudioSub)}
              items={[
                { id: "ai-manager", label: "AI Beat Manager", icon: <Sparkles className="h-3.5 w-3.5" /> },
                { id: "publishing", label: "Publicações (YT/IG)", icon: <Radio className="h-3.5 w-3.5" /> },
                { id: "ai-costs", label: "Custos de IA & Limites", icon: <DollarSign className="h-3.5 w-3.5" /> },
              ]}
            />

            {studioSub === "ai-manager" && (
              <AiBeatManagerPanel
                initialSubTab="studio"
                hideInternalTabs
                onCatalogChanged={loadAll}
              />
            )}
            {studioSub === "publishing" && <MultichannelPublishingPanel />}
            {studioSub === "ai-costs" && (
              <AiBeatManagerPanel
                initialSubTab="costs"
                hideInternalTabs
                onCatalogChanged={loadAll}
              />
            )}
          </div>
        )}

        {/* ==================== PILAR 3: LOJA ==================== */}
        {pillar === "store" && (
          <div className="space-y-6">
            <PillNavigation
              activeId={storeSub}
              onChange={(id) => setStoreSub(id as StoreSub)}
              items={[
                {
                  id: "catalog",
                  label: "Catálogo & Produtos",
                  icon: <Disc3 className="h-3.5 w-3.5" />,
                  badge: products.length,
                },
                {
                  id: "licenses",
                  label: "Licenças & Contratos PDF",
                  icon: <FileCheck2 className="h-3.5 w-3.5" />,
                },
                {
                  id: "marketing",
                  label: "Cupons & Banners",
                  icon: <Megaphone className="h-3.5 w-3.5" />,
                  badge: coupons.length,
                },
              ]}
            />

            {/* Sub A: Catálogo & Produtos */}
            {storeSub === "catalog" && (
              <div className="space-y-5">
                <SectionHeader
                  breadcrumbs={["Loja", "Catálogo & Produtos"]}
                  title="Produtos Digitais"
                  description="Clique em qualquer produto para inspecionar, ou crie um novo produto passo a passo na janela guiada."
                  actions={
                    <button
                      type="button"
                      onClick={() => {
                        setProdWizardStep(0);
                        setShowNewProduct(true);
                      }}
                      className="inline-flex items-center gap-2 rounded-full bg-signal px-5 py-2.5 text-xs font-semibold text-[#0B0B0C] hover:bg-signal-hover"
                    >
                      <Plus className="h-4 w-4" />
                      Novo Produto
                    </button>
                  }
                />

                <div className="relative max-w-sm">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
                  <input
                    type="text"
                    value={prodSearch}
                    onChange={(e) => setProdSearch(e.target.value)}
                    placeholder="Filtrar catálogo por nome ou tipo..."
                    className="w-full rounded-full border border-white/[0.08] bg-[#19191E] py-2 pl-10 pr-4 text-xs text-[#F5F5F5] outline-none focus:border-signal"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredProducts.map((p) => {
                    const selected = selectedProductId === p.id;
                    return (
                      <div
                        key={p.id}
                        onClick={() => {
                          setSelectedUserId(null);
                          setSelectedProductId(p.id);
                        }}
                        className={`cursor-pointer overflow-hidden rounded-2xl border p-3.5 transition-all ${
                          selected
                            ? "border-signal bg-[#202026]"
                            : "border-white/[0.08] bg-[#19191E] hover:border-white/[0.16]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-[#121215] px-2.5 py-0.5 font-mono text-[10px] text-signal">
                            {p.type}
                          </span>
                          <StatusBadge
                            status={p.published ? "success" : "neutral"}
                            label={p.published ? "Publicado" : "Oculto"}
                          />
                        </div>
                        <h3 className="mt-3 truncate font-display text-base font-bold text-[#F5F5F5]">
                          {p.title}
                        </h3>
                        <p className="mt-0.5 text-xs text-[#71717A]">
                          {p.category} {p.bpm ? `• ${p.bpm} BPM` : ""}
                        </p>

                        <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3">
                          <span className="font-mono text-sm font-bold text-[#F5F5F5]">
                            R$ {p.priceBrl}{" "}
                            <span className="text-[11px] font-normal text-[#71717A]">
                              / ${p.priceUsd}
                            </span>
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleProductPublished(p);
                              }}
                              className="rounded-full border border-white/[0.1] bg-[#121215] px-3 py-1 text-[11px] text-[#A1A1AA] hover:text-[#F5F5F5]"
                            >
                              {p.published ? "Ocultar" : "Publicar"}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                askDeleteProduct(p);
                              }}
                              className="rounded-full border border-red-500/25 bg-red-500/10 p-1.5 text-red-300 hover:bg-red-500/20"
                              aria-label={`Excluir ${p.title}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Sub B: Licenças & Contratos PDF */}
            {storeSub === "licenses" && <LicenseTiersEditor />}

            {/* Sub C: Cupons & Banners */}
            {storeSub === "marketing" && (
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-3xl border border-white/[0.08] bg-[#19191E] p-6">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display text-base font-bold text-[#F5F5F5]">
                        Cupons Promocionais
                      </h3>
                      <p className="text-xs text-[#71717A]">
                        Códigos de desconto válidos no checkout BRL/USD
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowNewCoupon(true)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-signal px-4 py-2 text-xs font-semibold text-[#0B0B0C] hover:bg-signal-hover"
                    >
                      <Plus className="h-3.5 w-3.5" /> Novo Cupom
                    </button>
                  </div>

                  <div className="mt-5 space-y-2">
                    {coupons.length === 0 ? (
                      <EmptyState
                        title="Nenhum cupom ativo"
                        description="Clique em Novo Cupom para criar códigos em % ou R$ com prévia instantânea."
                      />
                    ) : (
                      coupons.map((c) => (
                        <div
                          key={c.id}
                          className="flex items-center justify-between rounded-2xl border border-white/[0.06] bg-[#121215] px-4 py-3 text-xs"
                        >
                          <div>
                            <span className="font-mono font-bold text-signal">{c.code}</span>
                            <span className="ml-2 text-[#A1A1AA]">
                              {c.discountType === "PERCENT"
                                ? `${c.discountValue}% OFF`
                                : `R$ ${c.discountValue} OFF`}
                            </span>
                            <span className="ml-2 font-mono text-[10px] text-[#71717A]">
                              • {c.usageCount} usos
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleMarketing("COUPON", c.id, !c.active)}
                            className={`rounded-full px-3 py-1 font-mono text-[10px] uppercase ${
                              c.active
                                ? "bg-emerald-500/15 text-emerald-300"
                                : "bg-white/[0.06] text-[#71717A]"
                            }`}
                          >
                            {c.active ? "Ativo" : "Pausado"}
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="rounded-3xl border border-white/[0.08] bg-[#19191E] p-6">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display text-base font-bold text-[#F5F5F5]">
                        Banners Promocionais
                      </h3>
                      <p className="text-xs text-[#71717A]">
                        Destaques exibidos nas campanhas da loja
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowNewBanner(true)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F5F5] px-4 py-2 text-xs font-semibold text-[#0B0B0C] hover:bg-white"
                    >
                      <Plus className="h-3.5 w-3.5" /> Novo Banner
                    </button>
                  </div>

                  <div className="mt-5 space-y-2">
                    {banners.length === 0 ? (
                      <EmptyState
                        title="Nenhum banner cadastrado"
                        description="Clique em Novo Banner para criar destaques promocionais com prévia visual."
                      />
                    ) : (
                      banners.map((b) => (
                        <div
                          key={b.id}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-[#121215] px-4 py-3 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="truncate font-semibold text-[#F5F5F5]">{b.title}</div>
                            <div className="truncate text-[11px] text-[#71717A]">{b.subtitle}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleMarketing("BANNER", b.id, !b.active)}
                            className={`shrink-0 rounded-full px-3 py-1 font-mono text-[10px] uppercase ${
                              b.active
                                ? "bg-emerald-500/15 text-emerald-300"
                                : "bg-white/[0.06] text-[#71717A]"
                            }`}
                          >
                            {b.active ? "Ativo" : "Inativo"}
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== PILAR 4: COMERCIAL ==================== */}
        {pillar === "commercial" && (
          <div className="space-y-6">
            <PillNavigation
              activeId={commercialSub}
              onChange={(id) => setCommercialSub(id as CommercialSub)}
              items={[
                {
                  id: "finance",
                  label: "Financeiro, Saldo & Crypto",
                  icon: <Wallet className="h-3.5 w-3.5" />,
                },
                {
                  id: "orders",
                  label: "Pedidos & Vendas",
                  icon: <ShoppingBag className="h-3.5 w-3.5" />,
                  badge: overview?.recentOrders.length ?? 0,
                },
                { id: "mix-master", label: "Mix & Master", icon: <Sliders className="h-3.5 w-3.5" /> },
                { id: "schedule", label: "Agenda de Estúdio", icon: <Calendar className="h-3.5 w-3.5" /> },
              ]}
            />

            {commercialSub === "finance" && (
              <FinanceWalletPanel onBalanceChanged={loadAll} />
            )}

            {commercialSub === "orders" && (
              <div className="rounded-3xl border border-white/[0.08] bg-[#19191E] p-6">
                <SectionHeader
                  breadcrumbs={["Comercial", "Pedidos & Vendas"]}
                  title="Pedidos e Relatórios Financeiros"
                  description="Transações reais registradas na plataforma. Nenhum dado fictício é exibido."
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
                  {!overview || overview.recentOrders.length === 0 ? (
                    <EmptyState
                      icon={<ShoppingBag className="h-5 w-5" />}
                      title="Nenhum pedido registrado ainda"
                      description="Assim que clientes finalizarem compras via Mercado Pago ou Stripe, os pedidos aparecerão aqui com opção de CSV e reembolso."
                    />
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-white/[0.08] font-mono text-[10px] text-[#71717A] uppercase">
                          <tr>
                            <th className="py-3 pr-4">Pedido</th>
                            <th className="py-3 pr-4">Cliente</th>
                            <th className="py-3 pr-4">Valor</th>
                            <th className="py-3 pr-4">Status</th>
                            <th className="py-3 text-right">Ações</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.06]">
                          {overview.recentOrders.map((o) => (
                            <tr key={o.id} className="hover:bg-white/[0.02]">
                              <td className="py-3.5 pr-4 font-mono font-semibold text-[#F5F5F5]">
                                {o.orderNumber}
                              </td>
                              <td className="py-3.5 pr-4 text-[#A1A1AA]">{o.buyerEmail}</td>
                              <td className="py-3.5 pr-4 font-mono text-[#F5F5F5]">
                                {o.currency} {o.totalAmount}
                              </td>
                              <td className="py-3.5 pr-4">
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
                              </td>
                              <td className="py-3.5 text-right">
                                {o.status !== "REFUNDED" && (
                                  <button
                                    type="button"
                                    onClick={() => askRefundOrder(o)}
                                    className="rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 text-[11px] text-red-300 hover:bg-red-500/20"
                                  >
                                    Reembolsar
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {commercialSub === "mix-master" && <AdminServicesPanel view="MIX_MASTER" />}
            {commercialSub === "schedule" && <AdminServicesPanel view="BOOKINGS" />}
          </div>
        )}

        {/* ==================== PILAR 5: SISTEMA ==================== */}
        {pillar === "system" && (
          <div className="space-y-6">
            <PillNavigation
              activeId={systemSub}
              onChange={(id) => setSystemSub(id as SystemSub)}
              items={[
                {
                  id: "users",
                  label: "Usuários & Permissões",
                  icon: <Users className="h-3.5 w-3.5" />,
                  badge: users.length,
                },
                {
                  id: "audit",
                  label: "Auditoria & Backup",
                  icon: <ShieldCheck className="h-3.5 w-3.5" />,
                  badge: auditLogs.length,
                },
              ]}
            />

            {/* Sub A: Usuários & Permissões RBAC */}
            {systemSub === "users" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-1 flex-wrap items-center gap-2.5">
                    <div className="relative min-w-[200px] max-w-sm flex-1">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
                      <input
                        type="text"
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                        placeholder="Buscar usuário por nome ou e-mail..."
                        className="w-full rounded-full border border-white/[0.08] bg-[#19191E] py-2 pl-10 pr-4 text-xs text-[#F5F5F5] outline-none focus:border-signal"
                      />
                    </div>
                    <select
                      value={userRoleFilter}
                      onChange={(e) => setUserRoleFilter(e.target.value)}
                      className="rounded-full border border-white/[0.08] bg-[#19191E] px-4 py-2 text-xs text-[#F5F5F5] outline-none"
                    >
                      <option value="ALL">Todos os níveis</option>
                      <option value="SUPER_ADMIN">Nível 1 — Super Admin</option>
                      <option value="ADMIN">Nível 2 — Admin Site</option>
                      <option value="SALES_MARKETING">Nível 3 — Vendas/Mkt</option>
                      <option value="CLIENT">Nível 4 — Cliente</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setUserWizardStep(0);
                      setShowNewUser(true);
                    }}
                    className="inline-flex items-center gap-2 rounded-full bg-signal px-5 py-2.5 text-xs font-semibold text-[#0B0B0C] hover:bg-signal-hover"
                  >
                    <Plus className="h-4 w-4" /> Novo Usuário
                  </button>
                </div>

                <div className="overflow-x-auto rounded-3xl border border-white/[0.08] bg-[#19191E]">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-white/[0.08] font-mono text-[10px] text-[#71717A] uppercase">
                      <tr>
                        <th className="p-4">Usuário</th>
                        <th className="p-4">Nível RBAC</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {filteredUsers.map((u) => (
                        <tr
                          key={u.id}
                          onClick={() => {
                            setSelectedProductId(null);
                            setSelectedUserId(u.id);
                          }}
                          className={`cursor-pointer transition-colors ${
                            selectedUserId === u.id ? "bg-[#202026]" : "hover:bg-white/[0.02]"
                          }`}
                        >
                          <td className="p-4">
                            <div className="flex items-center gap-2 font-semibold text-[#F5F5F5]">
                              <span>{u.fullName}</span>
                              {u.isOwner && (
                                <span className="rounded-full bg-signal/15 px-2 py-0.5 font-mono text-[9px] text-signal">
                                  OWNER
                                </span>
                              )}
                            </div>
                            <div className="font-mono text-[10px] text-[#71717A]">{u.email}</div>
                          </td>
                          <td className="p-4">
                            <StatusBadge
                              status={u.role === "SUPER_ADMIN" ? "signal" : "neutral"}
                              label={`L${ROLE_META[u.role].level} • ${ROLE_META[u.role].labelPt}`}
                            />
                          </td>
                          <td className="p-4">
                            <StatusBadge
                              status={u.status === "ACTIVE" ? "success" : "danger"}
                              label={u.status}
                            />
                          </td>
                          <td className="p-4 text-right">
                            {u.isOwner ? (
                              <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#71717A]">
                                <Shield className="h-3 w-3 text-signal" /> Protegida
                              </span>
                            ) : (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openPermissionsEditor(u);
                                  }}
                                  className="rounded-full border border-white/[0.1] bg-[#121215] px-3 py-1 text-[11px] text-[#F5F5F5] hover:border-signal hover:text-signal"
                                >
                                  Permissões
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleToggleUserStatus(u);
                                  }}
                                  className="rounded-full border border-white/[0.1] bg-[#121215] px-3 py-1 text-[11px] text-[#A1A1AA] hover:text-[#F5F5F5]"
                                >
                                  {u.status === "ACTIVE" ? "Bloquear" : "Ativar"}
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    askDeleteUser(u);
                                  }}
                                  className="rounded-full border border-red-500/25 bg-red-500/10 p-1.5 text-red-300 hover:bg-red-500/20"
                                  aria-label={`Excluir ${u.fullName}`}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Sub B: Auditoria & Backup JSON */}
            {systemSub === "audit" && (
              <div className="rounded-3xl border border-white/[0.08] bg-[#19191E] p-6">
                <SectionHeader
                  breadcrumbs={["Sistema", "Auditoria & Backup"]}
                  title={`Logs de Segurança (${auditLogs.length})`}
                  description="Registro imutável de ações administrativas, tentativas bloqueadas e backups."
                  actions={
                    <a
                      href="/api/admin/backup"
                      className="inline-flex items-center gap-2 rounded-full bg-[#F5F5F5] px-4 py-2 text-xs font-semibold text-[#0B0B0C] hover:bg-white"
                    >
                      <Download className="h-3.5 w-3.5" /> Exportar Backup JSON
                    </a>
                  }
                />

                <div className="mt-5 space-y-2">
                  {auditLogs.slice(0, 60).map((log) => (
                    <div
                      key={log.id}
                      className="rounded-2xl border border-white/[0.06] bg-[#121215] px-4 py-3 font-mono text-[11px]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`font-semibold ${
                            log.action.includes("DENIED") || log.action.includes("BLOCKED")
                              ? "text-red-400"
                              : "text-signal"
                          }`}
                        >
                          {log.action}
                        </span>
                        <span className="text-[10px] text-[#71717A]">
                          {new Date(log.createdAt).toLocaleString("pt-BR")} • {log.actorEmail}
                        </span>
                      </div>
                      <p className="mt-1 font-sans text-xs text-[#A1A1AA]">{log.details}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ==================== ANIMATED WINDOW: 3-STEP NEW PRODUCT WIZARD ==================== */}
      <AnimatedWindowModal
        open={showNewProduct}
        onClose={() => setShowNewProduct(false)}
        eyebrow={`NOVO PRODUTO DIGITAL // PASSO ${prodWizardStep + 1} DE 3`}
        title="Cadastrar Produto no Marketplace"
        subtitle="Siga os 3 passos para publicar Beats, Plugins, Sound Kits ou Presets com prévia."
        icon={<Package className="h-5 w-5" />}
        size="xl"
        steps={PRODUCT_WIZARD_STEPS}
        currentStep={prodWizardStep}
        onStepClick={(idx) => setProdWizardStep(idx)}
        footer={
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() =>
                prodWizardStep === 0
                  ? setShowNewProduct(false)
                  : setProdWizardStep((s) => s - 1)
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#121215] px-4 py-2.5 text-xs text-[#A1A1AA] hover:text-[#F5F5F5]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {prodWizardStep === 0 ? "Cancelar" : "Voltar"}
            </button>

            {prodWizardStep < 2 ? (
              <button
                type="button"
                disabled={
                  (prodWizardStep === 0 && !prodForm.title.trim()) ||
                  (prodWizardStep === 1 && !prodForm.descriptionPt.trim())
                }
                onClick={() => setProdWizardStep((s) => s + 1)}
                className="inline-flex items-center gap-1.5 rounded-full bg-signal px-6 py-2.5 text-xs font-semibold text-[#0B0B0C] hover:bg-signal-hover disabled:opacity-40"
              >
                Próximo Passo <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={(e) => handleCreateProduct(e as unknown as React.FormEvent)}
                disabled={!prodForm.title.trim() || !prodForm.descriptionPt.trim()}
                className="inline-flex items-center gap-1.5 rounded-full bg-signal px-6 py-2.5 text-xs font-semibold text-[#0B0B0C] hover:bg-signal-hover disabled:opacity-40"
              >
                <Check className="h-3.5 w-3.5" />
                {prodForm.published ? "Publicar Produto na Loja" : "Salvar como Rascunho"}
              </button>
            )}
          </div>
        }
      >
        {prodWizardStep === 0 && (
          <div className="space-y-5">
            <div>
              <label className="mb-2 block text-xs font-semibold text-[#F5F5F5]">
                1. Escolha o tipo de produto digital
              </label>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {PRODUCT_TYPE_CARDS.map((card) => {
                  const active = prodForm.type === card.id;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => setProdForm({ ...prodForm, type: card.id })}
                      className={`rounded-2xl border p-3.5 text-left transition-all ${
                        active
                          ? "border-signal bg-signal/12"
                          : "border-white/[0.08] bg-[#19191E] hover:border-white/[0.18]"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#F5F5F5]">{card.label}</span>
                        {active && <Check className="h-3.5 w-3.5 text-signal" />}
                      </div>
                      <div className="mt-1 text-[11px] text-[#71717A]">{card.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs text-[#A1A1AA]">Título do Produto *</label>
                <input
                  required
                  value={prodForm.title}
                  onChange={(e) => setProdForm({ ...prodForm, title: e.target.value })}
                  placeholder="Ex.: DUACE 808 Kit Vol. 1"
                  className="w-full rounded-2xl border border-white/[0.1] bg-[#121215] px-4 py-3 text-sm text-[#F5F5F5] outline-none focus:border-signal"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-[#A1A1AA]">Gênero / Categoria *</label>
                <input
                  required
                  value={prodForm.category}
                  onChange={(e) => setProdForm({ ...prodForm, category: e.target.value })}
                  placeholder="Ex.: Trap, Funk Rave, Drum Kit"
                  className="w-full rounded-2xl border border-white/[0.1] bg-[#121215] px-4 py-3 text-sm text-[#F5F5F5] outline-none focus:border-signal"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs text-[#A1A1AA]">BPM (opcional)</label>
                <input
                  type="number"
                  value={prodForm.bpm}
                  onChange={(e) => setProdForm({ ...prodForm, bpm: e.target.value })}
                  placeholder="132"
                  className="w-full rounded-2xl border border-white/[0.1] bg-[#121215] px-4 py-2.5 font-mono text-xs text-[#F5F5F5]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-[#A1A1AA]">Tonalidade (opcional)</label>
                <input
                  value={prodForm.musicalKey}
                  onChange={(e) => setProdForm({ ...prodForm, musicalKey: e.target.value })}
                  placeholder="F# Minor"
                  className="w-full rounded-2xl border border-white/[0.1] bg-[#121215] px-4 py-2.5 font-mono text-xs text-[#F5F5F5]"
                />
              </div>
            </div>
          </div>
        )}

        {prodWizardStep === 1 && (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/[0.08] bg-[#19191E] p-4">
                <label className="block font-mono text-[10px] text-signal uppercase">
                  Preço Brasil (BRL — PIX &amp; Cartão)
                </label>
                <div className="mt-2 flex items-center gap-2">
                  <span className="font-mono text-lg font-bold text-[#71717A]">R$</span>
                  <input
                    type="number"
                    min="0"
                    required
                    value={prodForm.priceBrl}
                    onChange={(e) => setProdForm({ ...prodForm, priceBrl: e.target.value })}
                    className="w-full bg-transparent font-display text-2xl font-bold text-[#F5F5F5] outline-none"
                  />
                </div>
              </div>
              <div className="rounded-2xl border border-white/[0.08] bg-[#19191E] p-4">
                <label className="block font-mono text-[10px] text-bronze-soft uppercase">
                  Preço Internacional (USD — Stripe)
                </label>
                <div className="mt-2 flex items-center gap-2">
                  <span className="font-mono text-lg font-bold text-[#71717A]">$</span>
                  <input
                    type="number"
                    min="0"
                    required
                    value={prodForm.priceUsd}
                    onChange={(e) => setProdForm({ ...prodForm, priceUsd: e.target.value })}
                    className="w-full bg-transparent font-display text-2xl font-bold text-[#F5F5F5] outline-none"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">
                Descrição Comercial &amp; Técnica *
              </label>
              <textarea
                rows={4}
                required
                value={prodForm.descriptionPt}
                onChange={(e) => setProdForm({ ...prodForm, descriptionPt: e.target.value })}
                placeholder="Descreva a sonoridade, o que vem incluso no pacote, compatibilidade ou referências..."
                className="w-full rounded-2xl border border-white/[0.1] bg-[#121215] p-4 text-xs text-[#F5F5F5] outline-none focus:border-signal"
              />
            </div>

            <button
              type="button"
              onClick={() => setProdForm({ ...prodForm, published: !prodForm.published })}
              className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition-all ${
                prodForm.published
                  ? "border-emerald-500/35 bg-emerald-500/10"
                  : "border-white/[0.08] bg-[#19191E]"
              }`}
            >
              <div>
                <div className="text-xs font-semibold text-[#F5F5F5]">
                  Visibilidade na Loja Pública
                </div>
                <div className="text-[11px] text-[#71717A]">
                  {prodForm.published
                    ? "Será publicado imediatamente para compra na Music Store."
                    : "Ficará salvo como rascunho oculto até você aprovar."}
                </div>
              </div>
              <StatusBadge
                status={prodForm.published ? "success" : "neutral"}
                label={prodForm.published ? "Publicar Agora" : "Rascunho"}
              />
            </button>
          </div>
        )}

        {prodWizardStep === 2 && (
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/[0.16] bg-[#19191E] p-6 text-center transition-colors hover:border-signal">
                <Upload className="h-5 w-5 text-signal" />
                <span className="text-xs font-semibold text-[#F5F5F5]">
                  {uploadingCover
                    ? "Enviando capa..."
                    : prodForm.coverUrl
                      ? "Capa anexada com sucesso ✓"
                      : "Enviar Capa do Produto (JPG/PNG)"}
                </span>
                <span className="text-[11px] text-[#71717A]">
                  Imagem exibida na vitrine pública do Marketplace
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFileUpload(f, "COVER");
                  }}
                />
              </label>

              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/[0.16] bg-[#19191E] p-6 text-center transition-colors hover:border-bronze-soft">
                <Music2 className="h-5 w-5 text-bronze-soft" />
                <span className="text-xs font-semibold text-[#F5F5F5]">
                  {uploadingMaster
                    ? "Enviando arquivo privado..."
                    : prodForm.privateFileKey
                      ? "Arquivo Master Privado Protegido ✓"
                      : "Enviar Arquivo Digital Privado (WAV, ZIP, VST3)"}
                </span>
                <span className="text-[11px] text-[#71717A]">
                  Liberado somente após pagamento confirmado via webhook
                </span>
                <input
                  type="file"
                  accept=".wav,.mp3,.zip,.rar,.vst3,.pkg,.exe"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFileUpload(f, "DIGITAL_MASTER");
                  }}
                />
              </label>
            </div>

            {/* Live Store Card Preview */}
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-3xl border border-white/[0.1] bg-[#19191E]">
                <div className="relative aspect-[4/3] w-full bg-[#0B0B0C]">
                  <Image
                    src={prodForm.coverUrl || CURATED_PHOTOS.heroLedMono}
                    alt={prodForm.title || "Prévia do Produto"}
                    fill
                    sizes="320px"
                    className="object-cover"
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-black/75 px-2.5 py-1 font-mono text-[10px] font-semibold text-signal backdrop-blur-md">
                    {prodForm.type}
                  </span>
                </div>
                <div className="p-4">
                  <div className="font-mono text-[10px] text-signal uppercase">
                    PRÉVIA NA LOJA
                  </div>
                  <h4 className="mt-1 truncate font-display text-base font-bold text-[#F5F5F5]">
                    {prodForm.title || "Nome do Produto"}
                  </h4>
                  <p className="text-xs text-[#71717A]">
                    {prodForm.category} {prodForm.bpm ? `• ${prodForm.bpm} BPM` : ""}
                  </p>
                  <div className="mt-3 flex items-baseline justify-between border-t border-white/[0.06] pt-3 font-mono">
                    <span className="text-base font-bold text-[#F5F5F5]">
                      R$ {prodForm.priceBrl || "0"}
                    </span>
                    <span className="text-xs text-bronze-soft">
                      US$ {prodForm.priceUsd || "0"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </AnimatedWindowModal>

      {/* ==================== ANIMATED WINDOW: NEW COUPON ==================== */}
      <AnimatedWindowModal
        open={showNewCoupon}
        onClose={() => setShowNewCoupon(false)}
        eyebrow="CAMPANHAS & DESCONTOS"
        title="Criar Cupom Promocional"
        subtitle="Configure o código e veja como o desconto será aplicado no checkout."
        icon={<Ticket className="h-5 w-5" />}
        size="md"
      >
        <form onSubmit={handleCreateCoupon} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs text-[#A1A1AA]">Código do Cupom *</label>
            <input
              required
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              placeholder="EX: DUACE20"
              className="w-full rounded-2xl border border-white/[0.1] bg-[#121215] px-4 py-3 font-mono text-sm font-bold text-signal uppercase outline-none focus:border-signal"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setCouponType("PERCENT")}
              className={`rounded-2xl border p-3.5 text-left text-xs ${
                couponType === "PERCENT"
                  ? "border-signal bg-signal/12 text-[#F5F5F5]"
                  : "border-white/[0.08] bg-[#19191E] text-[#A1A1AA]"
              }`}
            >
              <div className="font-bold">Porcentagem (%)</div>
              <div className="mt-0.5 text-[11px] text-[#71717A]">Válido em BRL e USD</div>
            </button>
            <button
              type="button"
              onClick={() => setCouponType("FIXED_BRL")}
              className={`rounded-2xl border p-3.5 text-left text-xs ${
                couponType === "FIXED_BRL"
                  ? "border-signal bg-signal/12 text-[#F5F5F5]"
                  : "border-white/[0.08] bg-[#19191E] text-[#A1A1AA]"
              }`}
            >
              <div className="font-bold">Valor Fixo (R$)</div>
              <div className="mt-0.5 text-[11px] text-[#71717A]">Exclusivo para Brasil</div>
            </button>
          </div>

          <div>
            <label className="mb-1.5 block text-xs text-[#A1A1AA]">
              Valor do Desconto ({couponType === "PERCENT" ? "%" : "R$"}) *
            </label>
            <input
              type="number"
              min="1"
              required
              value={couponVal}
              onChange={(e) => setCouponVal(e.target.value)}
              className="w-full rounded-2xl border border-white/[0.1] bg-[#121215] px-4 py-3 font-mono text-lg font-bold text-[#F5F5F5]"
            />
          </div>

          <div className="rounded-2xl border border-dashed border-signal/35 bg-signal/[0.07] p-4 text-center">
            <div className="font-mono text-[10px] text-[#A1A1AA] uppercase">Prévia do Cupom</div>
            <div className="mt-1 font-mono text-lg font-extrabold text-signal">
              {couponCode || "SEUCODIGO"} —{" "}
              {couponType === "PERCENT" ? `${couponVal || 0}% OFF` : `R$ ${couponVal || 0} OFF`}
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-full bg-signal py-3 text-xs font-semibold text-[#0B0B0C] hover:bg-signal-hover"
          >
            Ativar Cupom Agora
          </button>
        </form>
      </AnimatedWindowModal>

      {/* ==================== ANIMATED WINDOW: NEW BANNER ==================== */}
      <AnimatedWindowModal
        open={showNewBanner}
        onClose={() => setShowNewBanner(false)}
        eyebrow="DESTAQUES VISUAIS"
        title="Criar Banner Promocional"
        subtitle="Monte uma chamada visual de campanha para destacar na loja."
        icon={<Megaphone className="h-5 w-5" />}
        size="md"
      >
        <form onSubmit={handleCreateBanner} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs text-[#A1A1AA]">Título do Banner *</label>
            <input
              required
              value={bannerTitle}
              onChange={(e) => setBannerTitle(e.target.value)}
              placeholder="Ex.: Promoção de Lançamento — 20% OFF em Beats"
              className="w-full rounded-2xl border border-white/[0.1] bg-[#121215] px-4 py-3 text-xs text-[#F5F5F5]"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-[#A1A1AA]">Subtítulo Promocional</label>
            <input
              value={bannerSubtitle}
              onChange={(e) => setBannerSubtitle(e.target.value)}
              placeholder="Ex.: Use o cupom DUACE20 no checkout"
              className="w-full rounded-2xl border border-white/[0.1] bg-[#121215] px-4 py-3 text-xs text-[#F5F5F5]"
            />
          </div>

          <div className="rounded-2xl border border-signal/30 bg-gradient-to-r from-[#19191E] via-[#19191E] to-signal/15 p-4">
            <div className="font-mono text-[9px] text-signal uppercase">PRÉVIA DO BANNER</div>
            <div className="mt-1 font-display text-sm font-bold text-[#F5F5F5]">
              {bannerTitle || "Título da sua campanha"}
            </div>
            <div className="mt-0.5 text-xs text-[#A1A1AA]">
              {bannerSubtitle || "Subtítulo promocional exibido aos compradores"}
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-full bg-[#F5F5F5] py-3 text-xs font-semibold text-[#0B0B0C] hover:bg-white"
          >
            Publicar Banner
          </button>
        </form>
      </AnimatedWindowModal>

      {/* ==================== ANIMATED WINDOW: 2-STEP NEW USER ==================== */}
      <AnimatedWindowModal
        open={showNewUser}
        onClose={() => setShowNewUser(false)}
        eyebrow={`CONTROLE RBAC // PASSO ${userWizardStep + 1} DE 2`}
        title="Criar Novo Usuário ou Administrador"
        subtitle="Defina as credenciais e escolha o nível de permissão exato."
        icon={<Users className="h-5 w-5" />}
        size="md"
        steps={USER_WIZARD_STEPS}
        currentStep={userWizardStep}
        onStepClick={(idx) => setUserWizardStep(idx)}
        footer={
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() =>
                userWizardStep === 0 ? setShowNewUser(false) : setUserWizardStep(0)
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#121215] px-4 py-2.5 text-xs text-[#A1A1AA] hover:text-[#F5F5F5]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {userWizardStep === 0 ? "Cancelar" : "Voltar"}
            </button>

            {userWizardStep === 0 ? (
              <button
                type="button"
                disabled={
                  !newUserForm.fullName.trim() ||
                  !newUserForm.email.trim() ||
                  newUserForm.password.length < 8
                }
                onClick={() => setUserWizardStep(1)}
                className="inline-flex items-center gap-1.5 rounded-full bg-signal px-6 py-2.5 text-xs font-semibold text-[#0B0B0C] hover:bg-signal-hover disabled:opacity-40"
              >
                Escolher Nível RBAC <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={(e) => handleCreateUser(e as unknown as React.FormEvent)}
                className="inline-flex items-center gap-1.5 rounded-full bg-signal px-6 py-2.5 text-xs font-semibold text-[#0B0B0C] hover:bg-signal-hover"
              >
                <Check className="h-3.5 w-3.5" /> Criar Conta
              </button>
            )}
          </div>
        }
      >
        {userWizardStep === 0 ? (
          <div className="space-y-3.5">
            <div>
              <label className="mb-1 block text-xs text-[#A1A1AA]">Nome Completo *</label>
              <input
                required
                placeholder="Ex.: Equipe Comercial DUACE"
                value={newUserForm.fullName}
                onChange={(e) => setNewUserForm({ ...newUserForm, fullName: e.target.value })}
                className="w-full rounded-2xl border border-white/[0.1] bg-[#121215] px-4 py-3 text-sm text-[#F5F5F5]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#A1A1AA]">E-mail de Acesso *</label>
              <input
                type="email"
                required
                placeholder="nome@duace.com.br"
                value={newUserForm.email}
                onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                className="w-full rounded-2xl border border-white/[0.1] bg-[#121215] px-4 py-3 text-sm text-[#F5F5F5]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#A1A1AA]">
                Senha Inicial (mínimo 8 caracteres) *
              </label>
              <input
                type="password"
                required
                minLength={8}
                placeholder="••••••••"
                value={newUserForm.password}
                onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                className="w-full rounded-2xl border border-white/[0.1] bg-[#121215] px-4 py-3 text-sm text-[#F5F5F5]"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {(
              [
                {
                  id: "ADMIN",
                  title: "Nível 2 — Administrador do Site",
                  desc: "Gerencia conteúdo e visualiza pedidos/usuários conforme permissões que você liberar.",
                },
                {
                  id: "SALES_MARKETING",
                  title: "Nível 3 — Vendas & Marketing",
                  desc: "Acompanha vendas, pedidos, CSV e campanhas sem acesso a arquivos privados.",
                },
                {
                  id: "CLIENT",
                  title: "Nível 4 — Cliente Padrão",
                  desc: "Acesso exclusivo aos próprios downloads, licenças, recibos e agendamentos.",
                },
              ] as const
            ).map((opt) => {
              const active = newUserForm.role === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setNewUserForm({ ...newUserForm, role: opt.id })}
                  className={`flex w-full items-start justify-between gap-3 rounded-2xl border p-4 text-left transition-all ${
                    active
                      ? "border-signal bg-signal/12"
                      : "border-white/[0.08] bg-[#19191E] hover:border-white/[0.16]"
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold text-[#F5F5F5]">{opt.title}</div>
                    <div className="mt-1 text-[11px] text-[#A1A1AA]">{opt.desc}</div>
                  </div>
                  {active && <Check className="h-4 w-4 shrink-0 text-signal" />}
                </button>
              );
            })}
          </div>
        )}
      </AnimatedWindowModal>

      {/* ==================== ANIMATED WINDOW: INDIVIDUAL RBAC PERMISSIONS ==================== */}
      <AnimatedWindowModal
        open={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
        eyebrow="PERMISSÕES INDIVIDUAIS RBAC"
        title={editingUser ? editingUser.fullName : ""}
        subtitle={editingUser ? editingUser.email : ""}
        icon={<Shield className="h-5 w-5" />}
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingUser(null)}
              className="rounded-full border border-white/[0.1] bg-[#121215] px-5 py-2.5 text-xs text-[#A1A1AA]"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSaveUserPerms}
              className="rounded-full bg-signal px-6 py-2.5 text-xs font-semibold text-[#0B0B0C] hover:bg-signal-hover"
            >
              Salvar Alterações RBAC
            </button>
          </div>
        }
      >
        {editingUser && (
          <div className="space-y-5">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#F5F5F5]">
                Nível de Acesso Principal
              </label>
              <select
                value={editRole}
                onChange={(e) => {
                  const r = e.target.value as UserRole;
                  setEditRole(r);
                  setEditPerms(ROLE_META[r].defaultPermissions);
                }}
                className="w-full rounded-2xl border border-white/[0.1] bg-[#121215] px-4 py-3 text-xs text-[#F5F5F5]"
              >
                <option value="ADMIN">Nível 2 — Administrador do Site</option>
                <option value="SALES_MARKETING">Nível 3 — Vendas &amp; Marketing</option>
                <option value="CLIENT">Nível 4 — Cliente Padrão</option>
              </select>
            </div>

            {editRole !== "CLIENT" && (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#F5F5F5]">
                  Permissões Granulares Autorizadas por DUACE
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {ALL_PERMISSIONS.filter((p) => p !== "users.manage" && p !== "audit.view").map(
                    (perm) => {
                      const checked = editPerms.includes(perm);
                      return (
                        <button
                          key={perm}
                          type="button"
                          onClick={() =>
                            setEditPerms((prev) =>
                              checked ? prev.filter((x) => x !== perm) : [...prev, perm]
                            )
                          }
                          className={`flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-3 text-left text-xs transition-all ${
                            checked
                              ? "border-signal/50 bg-signal/10 text-[#F5F5F5]"
                              : "border-white/[0.06] bg-[#121215] text-[#A1A1AA]"
                          }`}
                        >
                          <span>{PERMISSION_LABELS[perm].pt}</span>
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                              checked ? "bg-signal text-[#0B0B0C]" : "bg-white/[0.06]"
                            }`}
                          >
                            {checked && <Check className="h-3 w-3" />}
                          </span>
                        </button>
                      );
                    }
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </AnimatedWindowModal>

      {/* ==================== CONFIRM DIALOG ==================== */}
      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title || ""}
        description={confirmState?.description || ""}
        confirmLabel={confirmState?.confirmLabel || "Confirmar"}
        danger={confirmState?.danger}
        onCancel={() => setConfirmState(null)}
        onConfirm={async () => {
          const fn = confirmState?.onConfirm;
          setConfirmState(null);
          if (fn) await fn();
        }}
      />
    </DashboardShell>
  );
}
