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
  Eye,
  EyeOff,
  FileCheck2,
  Home,
  LayoutGrid,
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
  UserCog,
  Users,
  Wallet,
  Zap,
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
import { MyAccountSettingsPanel } from "@/components/dashboard/MyAccountSettingsPanel";
import { CURATED_PHOTOS } from "@/data/duace";
import type { AuthUser } from "@/lib/auth-context";
import {
  ALL_PERMISSIONS,
  Permission,
  PERMISSION_LABELS,
  ROLE_META,
  UserRole,
} from "@/server/rbac";

type PillarId = "home" | "studio" | "store" | "commercial" | "system" | "my-settings";
type StudioSub = "hub" | "ai-manager" | "publishing" | "ai-costs";
type StoreSub = "catalog" | "licenses" | "marketing";
type CommercialSub = "finance" | "orders" | "schedule";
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
    todaySalesCount?: number;
    todayRevenueBrl?: number;
    todayRevenueUsd?: number;
    todayConsolidatedBrl?: number;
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
  const [currentUser, setCurrentUser] = useState<AuthUser>(initialUser);
  // Navigation + Sub-navigation Pills
  const [pillar, setPillar] = useState<PillarId>("home");
  const [studioSub, setStudioSub] = useState<StudioSub>("hub");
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

  // Orders status filter inside Pedidos
  const [orderStatusFilter, setOrderStatusFilter] = useState<
    "ALL" | "PAID" | "PENDING" | "REFUNDED"
  >("ALL");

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

  // Menu Organized into: (Início sem grupo) / Ferramentas / Comercial / Configurações
  const pillars: DashboardTab[] = [
    {
      id: "home",
      label: "Início",
      shortLabel: "Início",
      group: "",
      icon: <Home className="h-[17px] w-[17px]" />,
    },
    {
      id: "studio",
      label: "Aplicativos",
      shortLabel: "Apps",
      group: "Ferramentas",
      icon: <LayoutGrid className="h-[17px] w-[17px]" />,
      subItems: [
        {
          id: "sub-hub",
          label: "Todos os Aplicativos",
          icon: <LayoutGrid className="h-3.5 w-3.5" />,
          active: pillar === "studio" && studioSub === "hub",
          onSelect: () => {
            setPillar("studio");
            setStudioSub("hub");
          },
        },
        {
          id: "sub-ai",
          label: "FastPublishing",
          icon: <Zap className="h-3.5 w-3.5" />,
          active: pillar === "studio" && studioSub === "ai-manager",
          onSelect: () => {
            setPillar("studio");
            setStudioSub("ai-manager");
          },
        },
        {
          id: "sub-pub",
          label: "Publicação YT/IG",
          icon: <Radio className="h-3.5 w-3.5" />,
          active: pillar === "studio" && studioSub === "publishing",
          onSelect: () => {
            setPillar("studio");
            setStudioSub("publishing");
          },
        },
        {
          id: "sub-costs",
          label: "Custos IA",
          icon: <DollarSign className="h-3.5 w-3.5" />,
          active: pillar === "studio" && studioSub === "ai-costs",
          onSelect: () => {
            setPillar("studio");
            setStudioSub("ai-costs");
          },
        },
      ],
    },
    {
      id: "store",
      label: "Minha Loja",
      shortLabel: "Loja",
      group: "Comercial",
      icon: <Store className="h-[17px] w-[17px]" />,
      badge: products.length,
      subItems: [
        {
          id: "sub-catalog",
          label: "Catálogo & Produtos",
          icon: <Disc3 className="h-3.5 w-3.5" />,
          active: pillar === "store" && storeSub === "catalog",
          badge: products.length,
          onSelect: () => {
            setPillar("store");
            setStoreSub("catalog");
          },
        },
        {
          id: "sub-licenses",
          label: "Licenças & Contratos",
          icon: <FileCheck2 className="h-3.5 w-3.5" />,
          active: pillar === "store" && storeSub === "licenses",
          onSelect: () => {
            setPillar("store");
            setStoreSub("licenses");
          },
        },
        {
          id: "sub-marketing",
          label: "Cupons & Banners",
          icon: <Ticket className="h-3.5 w-3.5" />,
          active: pillar === "store" && storeSub === "marketing",
          badge: coupons.length,
          onSelect: () => {
            setPillar("store");
            setStoreSub("marketing");
          },
        },
      ],
    },
    {
      id: "commercial",
      label: "Pagamentos & Vendas",
      shortLabel: "Vendas",
      group: "Comercial",
      icon: <Wallet className="h-[17px] w-[17px]" />,
      badge: overview?.metrics.totalSalesCount ?? 0,
      subItems: [
        {
          id: "sub-gateways",
          label: "Pagamentos & Gateways",
          icon: <Wallet className="h-3.5 w-3.5" />,
          active: pillar === "commercial" && commercialSub === "finance",
          onSelect: () => {
            setPillar("commercial");
            setCommercialSub("finance");
          },
        },
        {
          id: "sub-orders",
          label: "Pedidos & Status",
          icon: <ShoppingBag className="h-3.5 w-3.5" />,
          active: pillar === "commercial" && commercialSub === "orders",
          badge: overview?.recentOrders.length ?? 0,
          onSelect: () => {
            setPillar("commercial");
            setCommercialSub("orders");
          },
        },
        {
          id: "sub-agenda",
          label: "Agenda de Compromissos",
          icon: <Calendar className="h-3.5 w-3.5" />,
          active: pillar === "commercial" && commercialSub === "schedule",
          onSelect: () => {
            setPillar("commercial");
            setCommercialSub("schedule");
          },
        },
      ],
    },
    {
      id: "system",
      label: "Gestão do Site",
      shortLabel: "Gestão",
      group: "Configurações",
      icon: <Settings className="h-[17px] w-[17px]" />,
      badge: users.length,
      subItems: [
        {
          id: "sub-users",
          label: "Usuários & RBAC",
          icon: <Users className="h-3.5 w-3.5" />,
          active: pillar === "system" && systemSub === "users",
          badge: users.length,
          onSelect: () => {
            setPillar("system");
            setSystemSub("users");
          },
        },
        {
          id: "sub-audit",
          label: "Auditoria & Backup",
          icon: <ShieldCheck className="h-3.5 w-3.5" />,
          active: pillar === "system" && systemSub === "audit",
          onSelect: () => {
            setPillar("system");
            setSystemSub("audit");
          },
        },
      ],
    },
    {
      id: "my-settings",
      label: "Minhas Configurações",
      shortLabel: "Perfil",
      group: "Configurações",
      icon: <UserCog className="h-[17px] w-[17px]" />,
    },
  ];

  // Global Search Index (RBAC-scoped to Super Admin DUACE)
  const searchItems: GlobalSearchItem[] = useMemo(() => {
    const navShortcuts: GlobalSearchItem[] = [
      {
        id: "nav-ai-beat",
        category: "Área Criativa",
        title: "FastPublishing — Enviar Novo Beat",
        subtitle: "Upload WAV/MP3, DSP, Naming, Capas e Vídeo MP4",
        keywords: ["fastpublishing", "beat", "upload", "wav", "mp3", "dsp", "capa", "video", "reels", "ia"],
        icon: <Zap className="h-4 w-4" />,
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
          setCommercialSub("orders");
        },
      },
      {
        id: "nav-schedule",
        category: "Navegação & Ações",
        title: "Agenda de Compromissos & Estúdio",
        subtitle: "Sessões confirmadas, mentorias e entregas de pedidos pagos",
        keywords: ["agenda", "calendario", "sessao", "mentoria", "compromisso", "google calendar"],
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
        id: "nav-my-settings",
        category: "Configurações",
        title: "Minhas Configurações — Perfil, Foto, Endereço & Redes",
        subtitle: "Atualizar nome, endereço, redes sociais, foto de perfil e senha",
        keywords: ["perfil", "foto", "avatar", "endereco", "redes", "instagram", "senha", "minhas configuracoes"],
        icon: <UserCog className="h-4 w-4" />,
        onSelect: () => setPillar("my-settings"),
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
      title: "FastPublishing DSP & FFmpeg",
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

  // Contextual Pillar + Sub-page Titles (clean breadcrumb-free header since menu controls sub-pages)
  const studioTitleMap: Record<StudioSub, string> = {
    hub: "Aplicativos",
    "ai-manager": "Aplicativos — FastPublishing",
    publishing: "Aplicativos — Publicação YT/IG",
    "ai-costs": "Aplicativos — Custos IA",
  };
  const storeTitleMap: Record<StoreSub, string> = {
    catalog: "Minha Loja — Catálogo & Produtos",
    licenses: "Minha Loja — Licenças & Contratos",
    marketing: "Minha Loja — Cupons & Banners",
  };
  const commercialTitleMap: Record<CommercialSub, string> = {
    finance: "Pagamentos & Vendas — Gateways",
    orders: "Pagamentos & Vendas — Pedidos & Status",
    schedule: "Pagamentos & Vendas — Agenda de Compromissos",
  };
  const systemTitleMap: Record<SystemSub, string> = {
    users: "Gestão do Site — Usuários & RBAC",
    audit: "Gestão do Site — Auditoria & Backup",
  };

  const headerCopy: Record<PillarId, { title: string; subtitle: string }> = {
    home: { title: "Início", subtitle: "" },
    studio: { title: studioTitleMap[studioSub], subtitle: "" },
    store: { title: storeTitleMap[storeSub], subtitle: "" },
    commercial: { title: commercialTitleMap[commercialSub], subtitle: "" },
    system: { title: systemTitleMap[systemSub], subtitle: "" },
    "my-settings": { title: "Minhas Configurações", subtitle: "" },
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
      user={currentUser}
      tabs={pillars}
      activeTab={pillar}
      onSelectTab={(id) => {
        const next = id as PillarId;
        setPillar(next);
        if (next === "studio") setStudioSub("hub");
      }}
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
      sidebarMeter={{
        label: "CATÁLOGO",
        valueText: `${m?.publishedProducts ?? 0} / ${Math.max(1, m?.totalProducts ?? 1)} ativos`,
        ratio:
          (m?.totalProducts ?? 0) > 0
            ? (m?.publishedProducts ?? 0) / (m?.totalProducts ?? 1)
            : 0.25,
      }}
      onOpenProfile={() => setPillar("my-settings")}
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

        {/* ==================== PILAR 1: INÍCIO (BENTO ICON BLOCKS — MOBILE-FIRST) ==================== */}
        {pillar === "home" && (
          <div className="space-y-5">
            {/* 4 Clean Proportional Icon Action Blocks */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <button
                type="button"
                onClick={() => {
                  setPillar("studio");
                  setStudioSub("ai-manager");
                }}
                className="group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#111113] p-4 text-left transition-colors hover:border-signal/50 hover:bg-[#151518]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-signal/15 text-signal">
                  <Zap className="h-5 w-5" />
                </span>
                <div className="mt-4">
                  <div className="text-sm font-semibold text-[#FAFAFA]">FastPublishing</div>
                  <div className="mt-0.5 text-[11px] text-[#71717A]">Enviar Novo Beat</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPillar("store");
                  setStoreSub("catalog");
                  setProdWizardStep(0);
                  setShowNewProduct(true);
                }}
                className="group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#111113] p-4 text-left transition-colors hover:border-white/[0.18] hover:bg-[#151518]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1A1A1D] text-[#FAFAFA]">
                  <Plus className="h-5 w-5" />
                </span>
                <div className="mt-4">
                  <div className="text-sm font-semibold text-[#FAFAFA]">Novo Produto</div>
                  <div className="mt-0.5 text-[11px] text-[#71717A]">Beat, plugin ou kit</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPillar("commercial");
                  setCommercialSub("finance");
                }}
                className="group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#111113] p-4 text-left transition-colors hover:border-white/[0.18] hover:bg-[#151518]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1A1A1D] text-[#FAFAFA]">
                  <Wallet className="h-5 w-5" />
                </span>
                <div className="mt-4">
                  <div className="text-sm font-semibold text-[#FAFAFA]">Gateways</div>
                  <div className="mt-0.5 text-[11px] text-[#71717A]">PIX, Stripe &amp; Crypto</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPillar("store");
                  setStoreSub("licenses");
                }}
                className="group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#111113] p-4 text-left transition-colors hover:border-white/[0.18] hover:bg-[#151518]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1A1A1D] text-[#FAFAFA]">
                  <FileCheck2 className="h-5 w-5" />
                </span>
                <div className="mt-4">
                  <div className="text-sm font-semibold text-[#FAFAFA]">Contratos PDF</div>
                  <div className="mt-0.5 text-[11px] text-[#71717A]">Licenças da loja</div>
                </div>
              </button>
            </div>

            {/* 4 Crisp Monochrome KPI Blocks — Including REAL Today's Earnings */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label="Rendimentos do Dia"
                value={`R$ ${(m?.todayConsolidatedBrl ?? 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                hint={`${m?.todaySalesCount ?? 0} venda(s) hoje • USD $${(m?.todayRevenueUsd ?? 0).toFixed(2)}`}
                icon={<DollarSign className="h-4 w-4" />}
                accent={(m?.todayConsolidatedBrl ?? 0) > 0 ? "emerald" : "default"}
                onClick={() => {
                  setPillar("commercial");
                  setCommercialSub("finance");
                }}
              />
              <StatCard
                label="Faturamento Total"
                value={`R$ ${(m?.revenueBrl ?? 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                hint={`Mês: R$ ${(m?.monthRevenueBrl ?? 0).toLocaleString("pt-BR")} • USD $${(m?.revenueUsd ?? 0).toLocaleString("en-US")}`}
                icon={<Wallet className="h-4 w-4" />}
                onClick={() => {
                  setPillar("commercial");
                  setCommercialSub("finance");
                }}
              />
              <StatCard
                label="Produtos Ativos"
                value={m?.publishedProducts ?? 0}
                hint={`${m?.totalProducts ?? 0} no catálogo`}
                icon={<Disc3 className="h-4 w-4" />}
                onClick={() => {
                  setPillar("store");
                  setStoreSub("catalog");
                }}
              />
              <StatCard
                label="Usuários"
                value={m?.totalUsers ?? 0}
                hint={`${m?.completedOrdersCount ?? 0} vendas pagas`}
                icon={<Users className="h-4 w-4" />}
                onClick={() => {
                  setPillar("system");
                  setSystemSub("users");
                }}
              />
            </div>

            {/* Proportional 2-Column Bento Bottom Row */}
            <div className="grid gap-4 lg:grid-cols-12">
              {/* Recent Products Block */}
              <div className="rounded-2xl border border-white/[0.07] bg-[#111113] p-4 sm:p-5 lg:col-span-7">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-[#A1A1AA]">Produtos Recentes</h3>
                  <button
                    type="button"
                    onClick={() => {
                      setPillar("store");
                      setStoreSub("catalog");
                    }}
                    className="text-xs text-[#71717A] hover:text-[#FAFAFA]"
                  >
                    Ver todos →
                  </button>
                </div>

                {products.length === 0 ? (
                  <EmptyState
                    title="Nenhum produto"
                    description="Cadastre seu primeiro Beat ou Plugin."
                  />
                ) : (
                  <div className="divide-y divide-white/[0.06]">
                    {products.slice(0, 5).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setSelectedUserId(null);
                          setSelectedProductId(p.id);
                        }}
                        className="flex w-full items-center justify-between gap-3 py-2.5 text-left transition-colors hover:bg-white/[0.02]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-[#09090B]">
                            <Image
                              src={p.coverUrl || CURATED_PHOTOS.heroLedMono}
                              alt={p.title}
                              fill
                              sizes="40px"
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-xs font-medium text-[#FAFAFA]">
                              {p.title}
                            </div>
                            <div className="truncate text-[11px] text-[#71717A]">
                              {p.type} • {p.category}
                            </div>
                          </div>
                        </div>
                        <div className="shrink-0 text-right font-sans tabular-nums">
                          <div className="text-xs font-semibold text-[#FAFAFA]">
                            R$ {p.priceBrl}
                          </div>
                          <div className="text-[10px] text-[#71717A]">{p.salesCount} vendas</div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* System & Gateways Compact Status Block */}
              <div className="rounded-2xl border border-white/[0.07] bg-[#111113] p-4 sm:p-5 lg:col-span-5">
                <h3 className="mb-3 text-xs font-semibold text-[#A1A1AA]">Status da Plataforma</h3>
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setPillar("studio");
                      setStudioSub("ai-manager");
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-white/[0.06] bg-[#0D0D0F] p-3 text-left hover:border-white/[0.14]"
                  >
                    <div className="flex items-center gap-2.5">
                      <Cpu className="h-4 w-4 text-emerald-400" />
                      <span className="text-xs font-medium text-[#FAFAFA]">FastPublishing DSP</span>
                    </div>
                    <StatusBadge status="success" label="Ativo" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPillar("commercial");
                      setCommercialSub("finance");
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-white/[0.06] bg-[#0D0D0F] p-3 text-left hover:border-white/[0.14]"
                  >
                    <div className="flex items-center gap-2.5">
                      <Wallet className="h-4 w-4 text-[#A1A1AA]" />
                      <span className="text-xs font-medium text-[#FAFAFA]">Mercado Pago PIX</span>
                    </div>
                    <StatusBadge
                      status={integrations?.mercadoPagoConfigured ? "success" : "neutral"}
                      label={integrations?.mercadoPagoConfigured ? "Ativo" : "Conectar"}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPillar("commercial");
                      setCommercialSub("finance");
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-white/[0.06] bg-[#0D0D0F] p-3 text-left hover:border-white/[0.14]"
                  >
                    <div className="flex items-center gap-2.5">
                      <ShoppingBag className="h-4 w-4 text-[#A1A1AA]" />
                      <span className="text-xs font-medium text-[#FAFAFA]">Stripe Global</span>
                    </div>
                    <StatusBadge
                      status={integrations?.stripeConfigured ? "success" : "neutral"}
                      label={integrations?.stripeConfigured ? "Ativo" : "Conectar"}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPillar("system");
                      setSystemSub("audit");
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-white/[0.06] bg-[#0D0D0F] p-3 text-left hover:border-white/[0.14]"
                  >
                    <div className="flex items-center gap-2.5">
                      <ShieldCheck className="h-4 w-4 text-[#A1A1AA]" />
                      <span className="text-xs font-medium text-[#FAFAFA]">Backup &amp; Auditoria</span>
                    </div>
                    <span className="font-mono text-[10px] text-[#71717A]">
                      {auditLogs.length} logs
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== APLICATIVOS & FASTPUBLISHING (FERRAMENTAS) ==================== */}
        {pillar === "studio" && (
          <div className="space-y-5">
            {studioSub === "hub" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 sm:gap-5">
                {[
                  {
                    id: "app-fastpublishing",
                    name: "FastPublishing",
                    badge: "Ativo",
                    badgeTone: "signal" as const,
                    desc: "Upload WAV/MP3, análise DSP (BPM/Tom), naming IA, capas PNG e vídeos MP4 automáticos.",
                    icon: <Zap className="h-6 w-6 text-signal" />,
                    actionLabel: "Abrir FastPublishing",
                    onOpen: () => setStudioSub("ai-manager"),
                  },
                  {
                    id: "app-social-publisher",
                    name: "Social Publisher",
                    badge: "Ativo",
                    badgeTone: "success" as const,
                    desc: "Publicação e agendamento de Beats no YouTube, Shorts e Instagram Reels.",
                    icon: <Radio className="h-6 w-6 text-[#FAFAFA]" />,
                    actionLabel: "Abrir Canais",
                    onOpen: () => setStudioSub("publishing"),
                  },
                  {
                    id: "app-contracts",
                    name: "Contratos PDF",
                    badge: "Ativo",
                    badgeTone: "success" as const,
                    desc: "Construtor passo a passo de licenças Basic, Premium, Unlimited e Exclusive com PDF.",
                    icon: <FileCheck2 className="h-6 w-6 text-[#FAFAFA]" />,
                    actionLabel: "Gerenciar Licenças",
                    onOpen: () => {
                      setPillar("store");
                      setStoreSub("licenses");
                    },
                  },
                  {
                    id: "app-marketing",
                    name: "Cupons & Campanhas",
                    badge: "Ativo",
                    badgeTone: "success" as const,
                    desc: "Crie códigos de desconto em % ou R$ e banners promocionais para acelerar vendas.",
                    icon: <Ticket className="h-6 w-6 text-[#FAFAFA]" />,
                    actionLabel: "Abrir Campanhas",
                    onOpen: () => {
                      setPillar("store");
                      setStoreSub("marketing");
                    },
                  },
                  {
                    id: "app-gateways",
                    name: "Gateways Diretos",
                    badge: "Ativo",
                    badgeTone: "success" as const,
                    desc: "Receba via Mercado Pago PIX, Stripe Global USD e Crypto Wallet com gráfico real.",
                    icon: <Wallet className="h-6 w-6 text-[#FAFAFA]" />,
                    actionLabel: "Abrir Gateways",
                    onOpen: () => {
                      setPillar("commercial");
                      setCommercialSub("finance");
                    },
                  },
                  {
                    id: "app-agenda",
                    name: "Agenda & .ICS",
                    badge: "Ativo",
                    badgeTone: "success" as const,
                    desc: "Gestão de compromissos confirmados, sessões de estúdio e mentorias sem conflitos.",
                    icon: <Calendar className="h-6 w-6 text-[#FAFAFA]" />,
                    actionLabel: "Abrir Agenda",
                    onOpen: () => {
                      setPillar("commercial");
                      setCommercialSub("schedule");
                    },
                  },
                  {
                    id: "app-ai-costs",
                    name: "Monitor de Custos IA",
                    badge: "Ativo",
                    badgeTone: "neutral" as const,
                    desc: "Controle de gastos mensais, orçamento de APIs externas e auditoria de processamento.",
                    icon: <DollarSign className="h-6 w-6 text-[#FAFAFA]" />,
                    actionLabel: "Ver Custos",
                    onOpen: () => setStudioSub("ai-costs"),
                  },
                  {
                    id: "app-dsp-dist",
                    name: "Distribuição Streaming",
                    badge: "Em Breve",
                    badgeTone: "neutral" as const,
                    desc: "Arquitetura preparada para futura entrega direta em Spotify, Apple Music e Deezer.",
                    icon: <Disc3 className="h-6 w-6 text-[#71717A]" />,
                    actionLabel: "Arquitetura Pronta",
                    onOpen: null,
                  },
                ].map((app) => (
                  <div
                    key={app.id}
                    onClick={() => app.onOpen?.()}
                    className={`group flex aspect-square flex-col justify-between rounded-2xl border p-5 transition-all sm:p-6 ${
                      app.onOpen
                        ? "cursor-pointer border-white/[0.08] bg-[#111113] hover:border-white/[0.2] hover:bg-[#151518]"
                        : "border-white/[0.05] bg-[#0D0D0F] opacity-75"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.08] bg-[#18181B]">
                        {app.icon}
                      </span>
                      <StatusBadge status={app.badgeTone} label={app.badge} />
                    </div>

                    <div className="my-auto pt-4">
                      <h3 className="font-sans text-base font-semibold text-[#FAFAFA]">
                        {app.name}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#71717A]">
                        {app.desc}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-white/[0.06] pt-3 text-xs font-medium">
                      <span
                        className={
                          app.onOpen
                            ? "text-[#FAFAFA] group-hover:text-signal"
                            : "text-[#52525B]"
                        }
                      >
                        {app.actionLabel}
                      </span>
                      {app.onOpen && (
                        <ArrowUpRight className="h-4 w-4 text-[#71717A] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-signal" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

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

        {/* ==================== MINHA LOJA ==================== */}
        {pillar === "store" && (
          <div className="space-y-4">
            {/* Sub A: Catálogo & Produtos (Ultra-Clean Mobile-First List) */}
            {storeSub === "catalog" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2.5">
                  <div className="relative flex-1 max-w-xs">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]" />
                    <input
                      type="text"
                      value={prodSearch}
                      onChange={(e) => setProdSearch(e.target.value)}
                      placeholder="Buscar produto..."
                      className="w-full rounded-lg border border-white/[0.08] bg-[#111113] py-2 pl-9 pr-3 text-xs text-[#FAFAFA] outline-none focus:border-white/25"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setProdWizardStep(0);
                      setShowNewProduct(true);
                    }}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#FAFAFA] px-3.5 py-2 text-xs font-semibold text-[#09090B] hover:bg-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Novo Produto
                  </button>
                </div>

                {/* Proportional Icon-Block Grid (Mobile 1-col, Tablet 2-col, Desktop 3-col) */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredProducts.map((p) => {
                    const selected = selectedProductId === p.id;
                    return (
                      <div
                        key={p.id}
                        onClick={() => {
                          setSelectedUserId(null);
                          setSelectedProductId(p.id);
                        }}
                        className={`flex cursor-pointer flex-col justify-between rounded-2xl border p-3.5 transition-colors ${
                          selected
                            ? "border-signal/60 bg-[#17171B]"
                            : "border-white/[0.07] bg-[#111113] hover:border-white/[0.15]"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#09090B]">
                            <Image
                              src={p.coverUrl || CURATED_PHOTOS.heroLedMono}
                              alt={p.title}
                              fill
                              sizes="48px"
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                  p.published ? "bg-emerald-400" : "bg-[#52525B]"
                                }`}
                              />
                              <span className="truncate font-sans text-xs font-semibold text-[#FAFAFA]">
                                {p.title}
                              </span>
                            </div>
                            <div className="mt-0.5 truncate text-[11px] text-[#71717A]">
                              {p.type} • {p.bpm ? `${p.bpm} BPM` : p.category}
                            </div>
                          </div>
                        </div>

                        <div className="mt-3.5 flex items-center justify-between border-t border-white/[0.06] pt-3">
                          <div className="font-sans tabular-nums">
                            <span className="text-sm font-semibold text-[#FAFAFA]">
                              R$ {p.priceBrl}
                            </span>
                            <span className="ml-1.5 text-[11px] text-[#71717A]">
                              / ${p.priceUsd}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleProductPublished(p);
                              }}
                              title={p.published ? "Ocultar da loja" : "Publicar na loja"}
                              aria-label={p.published ? `Ocultar ${p.title}` : `Publicar ${p.title}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#18181B] text-[#A1A1AA] hover:text-[#FAFAFA]"
                            >
                              {p.published ? (
                                <Eye className="h-3.5 w-3.5 text-emerald-400" />
                              ) : (
                                <EyeOff className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                askDeleteProduct(p);
                              }}
                              title="Excluir produto"
                              aria-label={`Excluir ${p.title}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#18181B] text-[#71717A] hover:border-red-500/30 hover:text-red-400"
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
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-white/[0.07] bg-[#111113] p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1A1A1D] text-[#FAFAFA]">
                        <Ticket className="h-4 w-4" />
                      </span>
                      <h3 className="text-sm font-semibold text-[#FAFAFA]">Cupons</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowNewCoupon(true)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#FAFAFA] px-3 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-white"
                    >
                      <Plus className="h-3.5 w-3.5" /> Novo
                    </button>
                  </div>

                  <div className="mt-4 space-y-2">
                    {coupons.length === 0 ? (
                      <EmptyState
                        title="Sem cupons"
                        description="Crie códigos de desconto em % ou R$."
                      />
                    ) : (
                      coupons.map((c) => (
                        <div
                          key={c.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#0D0D0F] px-3.5 py-2.5 text-xs"
                        >
                          <div className="min-w-0">
                            <span className="font-mono font-semibold text-[#FAFAFA]">{c.code}</span>
                            <span className="ml-2 text-[#A1A1AA]">
                              {c.discountType === "PERCENT"
                                ? `${c.discountValue}%`
                                : `R$ ${c.discountValue}`}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleMarketing("COUPON", c.id, !c.active)}
                            className={`shrink-0 rounded-md px-2.5 py-1 text-[11px] font-medium ${
                              c.active
                                ? "bg-emerald-500/12 text-emerald-400"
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

                <div className="rounded-2xl border border-white/[0.07] bg-[#111113] p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1A1A1D] text-[#FAFAFA]">
                        <Megaphone className="h-4 w-4" />
                      </span>
                      <h3 className="text-sm font-semibold text-[#FAFAFA]">Banners</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowNewBanner(true)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#FAFAFA] px-3 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-white"
                    >
                      <Plus className="h-3.5 w-3.5" /> Novo
                    </button>
                  </div>

                  <div className="mt-4 space-y-2">
                    {banners.length === 0 ? (
                      <EmptyState
                        title="Sem banners"
                        description="Destaque campanhas promocionais."
                      />
                    ) : (
                      banners.map((b) => (
                        <div
                          key={b.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#0D0D0F] px-3.5 py-2.5 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="truncate font-medium text-[#FAFAFA]">{b.title}</div>
                            <div className="truncate text-[11px] text-[#71717A]">{b.subtitle}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleMarketing("BANNER", b.id, !b.active)}
                            className={`shrink-0 rounded-md px-2.5 py-1 text-[11px] font-medium ${
                              b.active
                                ? "bg-emerald-500/12 text-emerald-400"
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

        {/* ==================== PAGAMENTOS & VENDAS ==================== */}
        {pillar === "commercial" && (
          <div className="space-y-5">
            {commercialSub === "finance" && (
              <FinanceWalletPanel onBalanceChanged={loadAll} />
            )}

            {commercialSub === "orders" && (
              <div className="space-y-5">
                {/* 4 Status Filter Blocks */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
                  {(
                    [
                      {
                        id: "ALL",
                        label: "Todos os Pedidos",
                        count: overview?.recentOrders.length ?? 0,
                      },
                      {
                        id: "PAID",
                        label: "Pagos",
                        count:
                          overview?.recentOrders.filter((o) => o.status === "PAID").length ?? 0,
                      },
                      {
                        id: "PENDING",
                        label: "Pendentes",
                        count:
                          overview?.recentOrders.filter((o) => o.status === "PENDING").length ?? 0,
                      },
                      {
                        id: "REFUNDED",
                        label: "Estornados",
                        count:
                          overview?.recentOrders.filter((o) => o.status === "REFUNDED").length ?? 0,
                      },
                    ] as const
                  ).map((st) => {
                    const active = orderStatusFilter === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setOrderStatusFilter(st.id)}
                        className={`rounded-2xl border p-4 text-left transition-colors sm:p-5 ${
                          active
                            ? "border-signal/60 bg-[#17171B]"
                            : "border-white/[0.07] bg-[#111113] hover:border-white/[0.15]"
                        }`}
                      >
                        <div className="text-xs font-medium text-[#A1A1AA]">{st.label}</div>
                        <div className="mt-2 font-sans text-2xl font-semibold text-[#FAFAFA] tabular-nums">
                          {st.count}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Store Orders List + CSV Export */}
                <div className="rounded-2xl border border-white/[0.07] bg-[#111113] p-5 sm:p-6">
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#FAFAFA]">
                      Status dos Pedidos da Loja
                    </h3>
                    <a
                      href="/api/admin/orders/export"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#FAFAFA] px-3.5 py-2 text-xs font-semibold text-[#09090B] hover:bg-white"
                    >
                      <Download className="h-3.5 w-3.5" /> Exportar CSV
                    </a>
                  </div>

                  {(() => {
                    const list = (overview?.recentOrders || []).filter((o) =>
                      orderStatusFilter === "ALL" ? true : o.status === orderStatusFilter
                    );
                    if (list.length === 0) {
                      return (
                        <EmptyState
                          icon={<ShoppingBag className="h-5 w-5" />}
                          title="Nenhum pedido neste status"
                          description="Pedidos via Mercado Pago PIX/Cartão ou Stripe aparecerão aqui em tempo real."
                        />
                      );
                    }
                    return (
                      <>
                        {/* Mobile Cards */}
                        <div className="space-y-3 md:hidden">
                          {list.map((o) => (
                            <div
                              key={o.id}
                              className="rounded-xl border border-white/[0.06] bg-[#0D0D0F] p-4 text-xs"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono font-semibold text-[#FAFAFA]">
                                  {o.orderNumber}
                                </span>
                                <StatusBadge
                                  status={
                                    o.status === "PAID"
                                      ? "success"
                                      : o.status === "REFUNDED"
                                        ? "danger"
                                        : "warning"
                                  }
                                  label={o.status}
                                />
                              </div>
                              <div className="mt-1 truncate text-xs text-[#71717A]">
                                {o.buyerEmail}
                              </div>
                              <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3">
                                <span className="font-sans text-sm font-semibold text-[#FAFAFA] tabular-nums">
                                  {o.currency} {o.totalAmount}
                                </span>
                                {o.status !== "REFUNDED" && (
                                  <button
                                    type="button"
                                    onClick={() => askRefundOrder(o)}
                                    className="rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-1.5 text-xs text-red-400"
                                  >
                                    Reembolsar
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Desktop Table */}
                        <div className="hidden overflow-hidden rounded-xl border border-white/[0.06] md:block">
                          <table className="w-full text-left text-xs">
                            <thead className="border-b border-white/[0.07] bg-[#0D0D0F] text-xs text-[#71717A]">
                              <tr>
                                <th className="px-4 py-3 font-medium">Pedido</th>
                                <th className="px-4 py-3 font-medium">Cliente</th>
                                <th className="px-4 py-3 font-medium">Valor</th>
                                <th className="px-4 py-3 font-medium">Status</th>
                                <th className="px-4 py-3 text-right font-medium">Ação</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/[0.06]">
                              {list.map((o) => (
                                <tr key={o.id} className="hover:bg-white/[0.02]">
                                  <td className="px-4 py-3.5 font-mono font-semibold text-[#FAFAFA]">
                                    {o.orderNumber}
                                  </td>
                                  <td className="px-4 py-3.5 text-[#A1A1AA]">{o.buyerEmail}</td>
                                  <td className="px-4 py-3.5 font-sans font-semibold text-[#FAFAFA] tabular-nums">
                                    {o.currency} {o.totalAmount}
                                  </td>
                                  <td className="px-4 py-3.5">
                                    <StatusBadge
                                      status={
                                        o.status === "PAID"
                                          ? "success"
                                          : o.status === "REFUNDED"
                                            ? "danger"
                                            : "warning"
                                      }
                                      label={o.status}
                                    />
                                  </td>
                                  <td className="px-4 py-3.5 text-right">
                                    {o.status !== "REFUNDED" && (
                                      <button
                                        type="button"
                                        onClick={() => askRefundOrder(o)}
                                        className="rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/20"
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
                      </>
                    );
                  })()}
                </div>

                {/* Mix & Master Production Status unified inside Pedidos */}
                <AdminServicesPanel view="MIX_MASTER" />
              </div>
            )}

            {/* Agenda: ALL confirmed commitments from placed orders */}
            {commercialSub === "schedule" && <AdminServicesPanel view="AGENDA" />}
          </div>
        )}

        {/* ==================== GESTÃO DO SITE ==================== */}
        {pillar === "system" && (
          <div className="space-y-5">
            {/* Sub A: Usuários & Permissões RBAC (Responsive Mobile Cards + Desktop Table) */}
            {systemSub === "users" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-1 flex-wrap items-center gap-2">
                    <div className="relative min-w-[160px] flex-1 max-w-xs">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]" />
                      <input
                        type="text"
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                        placeholder="Buscar usuário..."
                        className="w-full rounded-lg border border-white/[0.08] bg-[#111113] py-2 pl-9 pr-3 text-xs text-[#FAFAFA] outline-none focus:border-white/25"
                      />
                    </div>
                    <select
                      value={userRoleFilter}
                      onChange={(e) => setUserRoleFilter(e.target.value)}
                      className="rounded-lg border border-white/[0.08] bg-[#111113] px-3 py-2 text-xs text-[#FAFAFA] outline-none"
                    >
                      <option value="ALL">Todos</option>
                      <option value="SUPER_ADMIN">Super Admin</option>
                      <option value="ADMIN">Admin Site</option>
                      <option value="SALES_MARKETING">Vendas</option>
                      <option value="CLIENT">Cliente</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setUserWizardStep(0);
                      setShowNewUser(true);
                    }}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#FAFAFA] px-3.5 py-2 text-xs font-semibold text-[#09090B] hover:bg-white"
                  >
                    <Plus className="h-3.5 w-3.5" /> Novo
                  </button>
                </div>

                {/* Mobile User Cards */}
                <div className="space-y-2.5 md:hidden">
                  {filteredUsers.map((u) => (
                    <div
                      key={u.id}
                      onClick={() => {
                        setSelectedProductId(null);
                        setSelectedUserId(u.id);
                      }}
                      className="rounded-2xl border border-white/[0.07] bg-[#111113] p-4 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate font-semibold text-[#FAFAFA]">{u.fullName}</div>
                          <div className="truncate text-[11px] text-[#71717A]">{u.email}</div>
                        </div>
                        <StatusBadge
                          status={u.status === "ACTIVE" ? "success" : "danger"}
                          label={u.status}
                        />
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
                        <StatusBadge
                          status={u.role === "SUPER_ADMIN" ? "signal" : "neutral"}
                          label={ROLE_META[u.role].labelPt}
                        />
                        {u.isOwner ? (
                          <span className="text-[11px] text-[#71717A]">Protegida</span>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openPermissionsEditor(u);
                              }}
                              className="rounded-lg border border-white/[0.1] bg-[#18181B] px-2.5 py-1 text-[11px] text-[#FAFAFA]"
                            >
                              Permissões
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleUserStatus(u);
                              }}
                              className="rounded-lg border border-white/[0.1] bg-[#18181B] px-2.5 py-1 text-[11px] text-[#A1A1AA]"
                            >
                              {u.status === "ACTIVE" ? "Bloquear" : "Ativar"}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table */}
                <div className="hidden overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111113] md:block">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-white/[0.07] text-[11px] text-[#71717A]">
                      <tr>
                        <th className="px-4 py-3 font-medium">Usuário</th>
                        <th className="px-4 py-3 font-medium">Nível</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                        <th className="px-4 py-3 text-right font-medium">Ações</th>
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
                            selectedUserId === u.id ? "bg-[#1A1A1D]" : "hover:bg-white/[0.02]"
                          }`}
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2 font-medium text-[#FAFAFA]">
                              <span>{u.fullName}</span>
                              {u.isOwner && (
                                <span className="rounded bg-signal/15 px-1.5 py-0.5 font-mono text-[9px] text-signal">
                                  OWNER
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[#71717A]">{u.email}</div>
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge
                              status={u.role === "SUPER_ADMIN" ? "signal" : "neutral"}
                              label={ROLE_META[u.role].labelPt}
                            />
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge
                              status={u.status === "ACTIVE" ? "success" : "danger"}
                              label={u.status}
                            />
                          </td>
                          <td className="px-4 py-3 text-right">
                            {u.isOwner ? (
                              <span className="inline-flex items-center gap-1 text-[11px] text-[#71717A]">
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
                                  className="rounded-lg border border-white/[0.08] bg-[#18181B] px-2.5 py-1 text-[11px] text-[#FAFAFA] hover:bg-[#222226]"
                                >
                                  Permissões
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleToggleUserStatus(u);
                                  }}
                                  className="rounded-lg border border-white/[0.08] bg-[#18181B] px-2.5 py-1 text-[11px] text-[#A1A1AA] hover:text-[#FAFAFA]"
                                >
                                  {u.status === "ACTIVE" ? "Bloquear" : "Ativar"}
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    askDeleteUser(u);
                                  }}
                                  className="rounded-lg p-1.5 text-[#71717A] hover:bg-red-500/10 hover:text-red-400"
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
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-[#111113] p-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1A1A1D] text-[#FAFAFA]">
                      <ShieldCheck className="h-5 w-5" />
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-[#FAFAFA]">
                        Backup &amp; Auditoria ({auditLogs.length})
                      </div>
                      <div className="text-[11px] text-[#71717A]">
                        Snapshot JSON sanitizado (sem senhas ou tokens)
                      </div>
                    </div>
                  </div>
                  <a
                    href="/api/admin/backup"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#FAFAFA] px-3.5 py-2 text-xs font-semibold text-[#09090B] hover:bg-white"
                  >
                    <Download className="h-3.5 w-3.5" /> Backup JSON
                  </a>
                </div>

                <div className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111113]">
                  {auditLogs.slice(0, 40).map((log) => (
                    <div key={log.id} className="px-4 py-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`font-mono text-[11px] font-semibold ${
                            log.action.includes("DENIED") || log.action.includes("BLOCKED")
                              ? "text-red-400"
                              : "text-[#FAFAFA]"
                          }`}
                        >
                          {log.action}
                        </span>
                        <span className="font-mono text-[10px] text-[#71717A]">
                          {new Date(log.createdAt).toLocaleString("pt-BR")}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#A1A1AA]">{log.details}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== MINHAS CONFIGURAÇÕES (PERFIL, FOTO, ENDEREÇO & REDES) ==================== */}
        {pillar === "my-settings" && (
          <MyAccountSettingsPanel
            user={currentUser}
            onUserUpdated={(next) => setCurrentUser(next)}
          />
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
