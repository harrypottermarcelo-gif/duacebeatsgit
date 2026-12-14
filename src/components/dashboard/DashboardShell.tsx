"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Bell,
  ChevronDown,
  ChevronsUpDown,
  ExternalLink,
  Keyboard,
  LogOut,
  Menu,
  PanelLeft,
  PanelRightClose,
  PanelRightOpen,
  Search,
  UserCog,
  X,
} from "lucide-react";
import { CURATED_LOGOS } from "@/data/duace";
import { AuthUser, useAuth } from "@/lib/auth-context";
import { ROLE_META } from "@/server/rbac";
import {
  GlobalSearchItem,
  GlobalSearchModal,
} from "@/components/dashboard/ui/GlobalSearchModal";

export interface DashboardSubItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  active: boolean;
  badge?: number | string;
  onSelect: () => void;
}

export interface DashboardTab {
  id: string;
  label: string;
  shortLabel?: string;
  group?: string;
  icon: React.ReactNode;
  badge?: number | string;
  subItems?: DashboardSubItem[];
}

export interface DashboardNotification {
  id: string;
  title: string;
  detail: string;
  tone?: "success" | "warning" | "neutral";
  onClick?: () => void;
}

interface DashboardShellProps {
  user: AuthUser;
  tabs: DashboardTab[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  title: string;
  subtitle?: string;
  summaryPill?: {
    label: string;
    value: string;
    icon?: React.ReactNode;
    onClick?: () => void;
  };
  sidebarMeter?: {
    label: string;
    valueText: string;
    ratio: number; // 0..1
  };
  onOpenProfile?: () => void;
  searchItems?: GlobalSearchItem[];
  searchPlaceholder?: string;
  notifications?: DashboardNotification[];
  inspector?: React.ReactNode;
  inspectorTitle?: string;
  children: React.ReactNode;
}

const TOTAL_METER_TICKS = 24;

export function DashboardShell({
  user,
  tabs,
  activeTab,
  onSelectTab,
  title,
  subtitle,
  summaryPill,
  sidebarMeter,
  onOpenProfile,
  searchItems = [],
  searchPlaceholder,
  notifications = [],
  inspector,
  inspectorTitle = "Detalhes",
  children,
}: DashboardShellProps) {
  const router = useRouter();
  const { logout } = useAuth();
  const prefersReduced = useReducedMotion();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [hoveredCollapsedId, setHoveredCollapsedId] = useState<string | null>(null);
  const [expandedGroupId, setExpandedGroupId] = useState<string | null>(null);

  const roleInfo = ROLE_META[user.role];
  const initials = (user.fullName || user.email).slice(0, 2).toUpperCase();
  const unreadWarnings = notifications.filter((n) => n.tone === "warning").length;

  const groupedTabs = useMemo(() => {
    const groups: { name: string; items: DashboardTab[] }[] = [];
    for (const tab of tabs) {
      const groupName = tab.group ?? "";
      let grp = groups.find((g) => g.name === groupName);
      if (!grp) {
        grp = { name: groupName, items: [] };
        groups.push(grp);
      }
      grp.items.push(tab);
    }
    return groups;
  }, [tabs]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("duace_os_rail_collapsed");
      if (saved === "1") setCollapsed(true);
    } catch {
      // ignore
    }
  }, []);

  const toggleCollapsed = () => {
    setProfileMenuOpen(false);
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem("duace_os_rail_collapsed", next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        toggleCollapsed();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const handleLogout = async () => {
    await logout();
    router.push("/minha-conta");
  };

  const handleParentClick = (tab: DashboardTab) => {
    onSelectTab(tab.id);
    if (tab.subItems && tab.subItems.length > 0) {
      if (collapsed) {
        setCollapsed(false);
        setExpandedGroupId(tab.id);
      } else {
        setExpandedGroupId((prev) =>
          tab.id === activeTab && prev === tab.id ? null : tab.id
        );
      }
    } else {
      setExpandedGroupId(null);
    }
  };

  const mobileBarTabs = useMemo(() => tabs.slice(0, 5), [tabs]);
  const activeTicks = Math.max(
    1,
    Math.min(
      TOTAL_METER_TICKS,
      Math.round((sidebarMeter?.ratio ?? 0.35) * TOTAL_METER_TICKS)
    )
  );
  const ringCircumference = 2 * Math.PI * 10;
  const ringOffset = ringCircumference * (1 - Math.max(0.12, Math.min(1, sidebarMeter?.ratio ?? 0.35)));

  const springTransition = prefersReduced
    ? { duration: 0.01 }
    : { type: "spring" as const, stiffness: 360, damping: 32, mass: 0.85 };

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-[#060607] text-[#FAFAFA] antialiased">
      {/* ==================== DESKTOP HALO-STYLE FLOATING TACTILE CAPSULE SIDEBAR ==================== */}
      <div className="sticky top-0 hidden h-screen shrink-0 p-3 pr-0 lg:flex">
        <motion.aside
          initial={false}
          animate={{ width: collapsed ? 68 : 268 }}
          transition={springTransition}
          className="relative flex h-full flex-col overflow-visible rounded-[26px] border border-white/[0.08] bg-[#0D0D0F] shadow-[inset_0_1px_0_rgba(255,255,255,0.07),0_28px_70px_-20px_rgba(0,0,0,0.95)]"
        >
          {/* Subtle top tactile studio spotlight inside the capsule */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 top-0 h-16 rounded-t-[26px] bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.08)_0%,transparent_75%)]"
          />

          {/* Top Brand + Toggle Rail Button */}
          <div
            className={`relative z-10 flex h-16 shrink-0 items-center ${
              collapsed ? "justify-center px-2" : "justify-between px-4"
            }`}
          >
            <button
              type="button"
              onClick={collapsed ? toggleCollapsed : undefined}
              className="flex items-center gap-2.5 overflow-hidden text-left"
              title={collapsed ? "Expandir menu (⌘B)" : "DUACE OS"}
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-gradient-to-b from-[#FAFAFA] to-[#D4D4D8] font-display text-sm font-black text-[#09090B] shadow-[0_6px_16px_-4px_rgba(255,255,255,0.3)]">
                D
              </div>
              {!collapsed && (
                <div className="min-w-0 leading-none">
                  <Image
                    src={CURATED_LOGOS.wordmarkLight}
                    alt="DUACE"
                    width={82}
                    height={15}
                    className="h-3.5 w-auto object-contain opacity-95"
                  />
                </div>
              )}
            </button>

            {!collapsed && (
              <button
                type="button"
                onClick={toggleCollapsed}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/[0.06] bg-[#141417] text-[#71717A] transition-colors hover:border-white/[0.14] hover:text-[#FAFAFA]"
                aria-label="Recolher menu lateral"
                title="Recolher menu (⌘B)"
              >
                <PanelLeft className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Search Pill inside Capsule */}
          <div className={`relative z-10 shrink-0 pb-3 ${collapsed ? "px-3" : "px-3.5"}`}>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Buscar no painel"
              title="Buscar (⌘K)"
              className={`flex h-10 w-full items-center rounded-xl border border-white/[0.07] bg-[#141417] text-xs text-[#71717A] transition-colors hover:border-white/[0.15] hover:text-[#D4D4D8] ${
                collapsed ? "justify-center px-0" : "justify-between gap-2 px-3"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2">
                <Search className="h-3.5 w-3.5 shrink-0" />
                {!collapsed && <span className="truncate">Buscar...</span>}
              </span>
              {!collapsed && (
                <kbd className="rounded-md border border-white/[0.08] bg-[#1C1C20] px-1.5 py-0.5 font-mono text-[10px] text-[#71717A]">
                  ⌘K
                </kbd>
              )}
            </button>
          </div>

          <div className="mx-3.5 h-px bg-white/[0.06]" />

          {/* Grouped Navigation + Spring Sliding Active Pill & Luminous Left Bar */}
          <nav
            className={`relative z-10 flex-1 space-y-4 overflow-y-auto py-3.5 ${
              collapsed ? "overflow-visible px-2.5" : "px-3"
            }`}
            aria-label="Navegação principal do painel"
          >
            {groupedTabs.map((group, gIdx) => (
              <div key={group.name || `ungrouped-${gIdx}`} className="space-y-1">
                {!collapsed && group.name && (
                  <div className="px-2.5 pb-1 text-[10px] font-semibold tracking-[0.16em] text-[#52525B] uppercase">
                    {group.name}
                  </div>
                )}
                {collapsed && gIdx > 0 && (
                  <div className="mx-auto my-2 h-px w-6 bg-white/[0.07]" />
                )}

                {group.items.map((tab) => {
                  const active = tab.id === activeTab;
                  const hasSub = Boolean(tab.subItems && tab.subItems.length > 0);
                  const isExpanded = !collapsed && hasSub && expandedGroupId === tab.id;
                  const numericBadge = Number(tab.badge);

                  return (
                    <div
                      key={tab.id}
                      className="relative space-y-1"
                      onMouseEnter={() => collapsed && setHoveredCollapsedId(tab.id)}
                      onMouseLeave={() => collapsed && setHoveredCollapsedId(null)}
                    >
                      <button
                        type="button"
                        onClick={() => handleParentClick(tab)}
                        aria-current={active ? "page" : undefined}
                        aria-expanded={hasSub ? isExpanded : undefined}
                        className={`group relative flex w-full items-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/25 ${
                          collapsed
                            ? "h-11 justify-center px-0"
                            : "justify-between px-3 py-2.5"
                        } ${
                          active
                            ? "text-[#FAFAFA]"
                            : "text-[#8E8E93] hover:text-[#FAFAFA]"
                        }`}
                      >
                        {/* Smooth Sliding Dark Surface Pill */}
                        {active && (
                          <motion.span
                            layoutId="haloActivePill"
                            transition={springTransition}
                            className="absolute inset-0 rounded-xl border border-white/[0.07] bg-[#1A1A1E] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                          />
                        )}

                        {/* Luminous Signal Orange Vertical Indicator Bar on Left Edge */}
                        {active && (
                          <motion.span
                            layoutId="haloActiveBar"
                            transition={springTransition}
                            aria-hidden="true"
                            className={`absolute top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-signal shadow-[0_0_12px_rgba(255,107,0,0.95)] ${
                              collapsed ? "-left-2.5" : "-left-3"
                            }`}
                          />
                        )}

                        <span className="relative z-10 flex min-w-0 items-center gap-3">
                          <span
                            className={`relative shrink-0 transition-colors ${
                              active
                                ? "text-[#FAFAFA]"
                                : "text-[#71717A] group-hover:text-[#E4E4E7]"
                            }`}
                          >
                            {tab.icon}
                            {/* Compact orange dot when collapsed & has badge */}
                            {collapsed && numericBadge > 0 && (
                              <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-signal ring-2 ring-[#0D0D0F]" />
                            )}
                          </span>
                          {!collapsed && (
                            <span className="truncate text-[13px] font-medium">
                              {tab.label}
                            </span>
                          )}
                        </span>

                        {!collapsed && (
                          <span className="relative z-10 flex items-center gap-2">
                            {tab.badge !== undefined && numericBadge > 0 && (
                              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#A1A1AA] tabular-nums">
                                {active && (
                                  <span className="h-1.5 w-1.5 rounded-full bg-signal" />
                                )}
                                {tab.badge}
                              </span>
                            )}
                            {hasSub && (
                              <ChevronDown
                                className={`h-3.5 w-3.5 text-[#52525B] transition-transform duration-200 ${
                                  isExpanded ? "rotate-0 text-[#A1A1AA]" : "-rotate-90"
                                }`}
                              />
                            )}
                          </span>
                        )}
                      </button>

                      {/* Floating Pill Tooltip when Collapsed (Halo Reference Style) */}
                      <AnimatePresence>
                        {collapsed && hoveredCollapsedId === tab.id && (
                          <motion.div
                            initial={{ opacity: 0, x: -6, scale: 0.96 }}
                            animate={{ opacity: 1, x: 0, scale: 1 }}
                            exit={{ opacity: 0, x: -4, scale: 0.96 }}
                            transition={{ duration: prefersReduced ? 0.01 : 0.14 }}
                            className="pointer-events-none absolute left-[calc(100%+14px)] top-1/2 z-50 flex -translate-y-1/2 items-center gap-2 whitespace-nowrap rounded-xl border border-white/[0.1] bg-[#161619] px-3 py-1.5 text-xs font-medium text-[#FAFAFA] shadow-2xl"
                          >
                            <span>{tab.label}</span>
                            {tab.badge !== undefined && numericBadge > 0 && (
                              <span className="flex items-center gap-1 font-mono text-[10px] text-signal">
                                · {tab.badge}
                              </span>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Animated Accordion Sub-Group (Halo `Files -> Brand kit / Research / Specs` style) */}
                      <AnimatePresence initial={false}>
                        {isExpanded && tab.subItems && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: prefersReduced ? 0.01 : 0.2, ease: [0.22, 1, 0.36, 1] }}
                            className="overflow-hidden"
                          >
                            <div className="ml-5 mt-1 space-y-0.5 border-l border-white/[0.08] py-0.5 pl-3">
                              {tab.subItems.map((sub) => (
                                <button
                                  key={sub.id}
                                  type="button"
                                  onClick={sub.onSelect}
                                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                                    sub.active
                                      ? "bg-white/[0.06] font-medium text-[#FAFAFA]"
                                      : "text-[#71717A] hover:bg-white/[0.03] hover:text-[#E4E4E7]"
                                  }`}
                                >
                                  <span className="truncate">{sub.label}</span>
                                  {sub.badge !== undefined && Number(sub.badge) > 0 && (
                                    <span className="font-mono text-[10px] text-[#52525B] tabular-nums">
                                      {sub.badge}
                                    </span>
                                  )}
                                </button>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            ))}
          </nav>

          {/* Bottom Segmented Telemetry Bar (Halo Storage Meter aesthetic — 100% Real Platform Data) */}
          <div className={`relative z-10 shrink-0 ${collapsed ? "px-3 pb-3" : "px-3.5 pb-3"}`}>
            {collapsed ? (
              <div
                className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.06] bg-[#141417]"
                title={
                  sidebarMeter
                    ? `${sidebarMeter.label}: ${sidebarMeter.valueText}`
                    : "DUACE OS Ativo"
                }
              >
                <svg className="h-6 w-6 -rotate-90" viewBox="0 0 24 24">
                  <circle
                    cx="12"
                    cy="12"
                    r="10"
                    fill="none"
                    stroke="rgba(255,255,255,0.08)"
                    strokeWidth="2.2"
                  />
                  <circle
                    cx="12"
                    cy="12"
                    r="10"
                    fill="none"
                    stroke="#FAFAFA"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
              </div>
            ) : (
              <div className="rounded-2xl border border-white/[0.06] bg-[#111114] p-3">
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className="tracking-[0.14em] text-[#52525B] uppercase">
                    {sidebarMeter?.label || "PLATAFORMA"}
                  </span>
                  <span className="text-[#A1A1AA] tabular-nums">
                    {sidebarMeter?.valueText || "ONLINE"}
                  </span>
                </div>
                <div className="mt-2.5 flex items-center gap-[3px]" aria-hidden="true">
                  {Array.from({ length: TOTAL_METER_TICKS }).map((_, idx) => {
                    const filled = idx < activeTicks;
                    const isTip = idx === activeTicks - 1;
                    return (
                      <span
                        key={idx}
                        className={`h-3 flex-1 rounded-[2px] transition-colors ${
                          isTip
                            ? "bg-signal shadow-[0_0_8px_rgba(255,107,0,0.85)]"
                            : filled
                              ? "bg-[#E4E4E7]"
                              : "bg-white/[0.07]"
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Interactive Profile Card + Floating Popover (Halo `Mara Quinn` Popover Style) */}
          <div className={`relative z-20 shrink-0 pb-3.5 ${collapsed ? "px-3" : "px-3.5"}`}>
            <AnimatePresence>
              {profileMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: prefersReduced ? 0.01 : 0.16 }}
                  className={`absolute bottom-[calc(100%+8px)] z-50 overflow-hidden rounded-2xl border border-white/[0.1] bg-[#141417] p-1.5 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.95)] ${
                    collapsed ? "left-2 w-56" : "inset-x-3.5"
                  }`}
                >
                  {onOpenProfile && (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onOpenProfile();
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs text-[#D4D4D8] transition-colors hover:bg-white/[0.06] hover:text-[#FAFAFA]"
                    >
                      <span className="flex items-center gap-2.5">
                        <UserCog className="h-3.5 w-3.5 text-[#71717A]" />
                        <span>Minhas Configurações</span>
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setSearchOpen(true);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs text-[#D4D4D8] transition-colors hover:bg-white/[0.06] hover:text-[#FAFAFA]"
                  >
                    <span className="flex items-center gap-2.5">
                      <Keyboard className="h-3.5 w-3.5 text-[#71717A]" />
                      <span>Busca &amp; Atalhos</span>
                    </span>
                    <kbd className="font-mono text-[10px] text-[#52525B]">⌘K</kbd>
                  </button>
                  <Link
                    href="/"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-[#D4D4D8] transition-colors hover:bg-white/[0.06] hover:text-[#FAFAFA]"
                  >
                    <ExternalLink className="h-3.5 w-3.5 text-[#71717A]" />
                    <span>Site Oficial</span>
                  </Link>
                  <div className="my-1 h-px bg-white/[0.07]" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-red-400 transition-colors hover:bg-red-500/10"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sair da Conta</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <button
              type="button"
              onClick={() => setProfileMenuOpen((v) => !v)}
              className={`flex w-full items-center rounded-2xl border border-white/[0.07] bg-[#141417] transition-colors hover:border-white/[0.15] ${
                collapsed ? "justify-center p-1.5" : "justify-between gap-2.5 p-2.5"
              }`}
              title={collapsed ? `${user.artistName || user.fullName} — Conta` : undefined}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="relative h-9 w-9 shrink-0">
                  <div className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-white/[0.1] bg-[#1F1F23] font-mono text-[11px] font-bold text-[#FAFAFA]">
                    {user.avatarUrl ? (
                      <Image
                        src={user.avatarUrl}
                        alt={user.fullName}
                        fill
                        sizes="36px"
                        className="object-cover"
                      />
                    ) : (
                      initials
                    )}
                  </div>
                  <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#141417]" />
                </div>
                {!collapsed && (
                  <div className="min-w-0 text-left leading-tight">
                    <div className="truncate text-xs font-semibold text-[#FAFAFA]">
                      {user.artistName || user.fullName}
                    </div>
                    <div className="truncate text-[10px] text-[#71717A]">{roleInfo.labelPt}</div>
                  </div>
                )}
              </div>
              {!collapsed && <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-[#52525B]" />}
            </button>
          </div>
        </motion.aside>
      </div>

      {/* ==================== MAIN CANVAS (PROPORTIONAL FULL-WIDTH FILL) ==================== */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean Minimal Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-white/[0.06] bg-[#060607]/90 px-4 backdrop-blur-xl sm:px-7 lg:px-10">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-[#141416] text-[#A1A1AA] hover:text-[#FAFAFA] lg:hidden"
              aria-label="Abrir menu do painel"
            >
              <Menu className="h-4 w-4" />
            </button>

            <h1 className="truncate font-sans text-base font-semibold text-[#FAFAFA] sm:text-lg">
              {title}
            </h1>
            {subtitle && (
              <span className="hidden truncate text-xs text-[#71717A] xl:inline">
                • {subtitle}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={searchPlaceholder || "Buscar função, beat, pedido, usuário ou serviço..."}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-[#141416] text-[#A1A1AA] hover:text-[#FAFAFA] lg:hidden"
            >
              <Search className="h-4 w-4" />
            </button>

            <span className="sr-only">
              {searchPlaceholder || "Buscar função, beat, pedido, usuário ou serviço..."}
            </span>

            {summaryPill && (
              <button
                type="button"
                onClick={summaryPill.onClick}
                className="hidden items-center gap-2 rounded-xl border border-white/[0.08] bg-[#111114] px-3.5 py-2 text-xs transition-colors hover:border-white/[0.16] sm:inline-flex"
              >
                {summaryPill.icon && <span className="text-[#A1A1AA]">{summaryPill.icon}</span>}
                <span className="font-sans font-semibold text-[#FAFAFA] tabular-nums">
                  {summaryPill.value}
                </span>
              </button>
            )}

            {notifications.length > 0 && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-[#111114] text-[#A1A1AA] hover:text-[#FAFAFA]"
                  aria-label="Notificações e status"
                >
                  <Bell className="h-4 w-4" />
                  {unreadWarnings > 0 && (
                    <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-signal" />
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-white/[0.1] bg-[#141417] p-3 shadow-2xl">
                    <div className="mb-2 flex items-center justify-between px-1">
                      <span className="text-xs font-semibold text-[#FAFAFA]">Status</span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-[#71717A] hover:text-[#FAFAFA]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="max-h-64 space-y-1.5 overflow-y-auto">
                      {notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            n.onClick?.();
                          }}
                          className="w-full rounded-xl bg-[#0D0D0F] p-2.5 text-left transition-colors hover:bg-[#1A1A1E]"
                        >
                          <div className="text-xs font-medium text-[#FAFAFA]">{n.title}</div>
                          <div className="mt-0.5 text-[11px] text-[#71717A]">{n.detail}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {inspector && (
              <>
                <button
                  type="button"
                  onClick={() => setInspectorOpen((v) => !v)}
                  className="hidden h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-[#111114] text-[#A1A1AA] hover:text-[#FAFAFA] xl:inline-flex"
                  aria-label={inspectorOpen ? "Recolher inspetor" : "Abrir inspetor"}
                  title={inspectorTitle}
                >
                  {inspectorOpen ? (
                    <PanelRightClose className="h-4 w-4" />
                  ) : (
                    <PanelRightOpen className="h-4 w-4" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setMobileInspectorOpen(true)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-[#111114] text-[#A1A1AA] hover:text-[#FAFAFA] xl:hidden"
                  aria-label="Abrir inspetor"
                >
                  <PanelRightOpen className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        </header>

        {/* Main Content Area */}
        <div className="flex min-w-0 flex-1">
          <main className="min-w-0 flex-1 px-4 pt-6 pb-24 sm:px-7 lg:px-10 lg:pb-10">
            <div className="mx-auto w-full max-w-[1480px]">{children}</div>
          </main>

          {inspector && inspectorOpen && (
            <aside className="hidden w-[320px] shrink-0 border-l border-white/[0.06] bg-[#0B0B0D] p-5 xl:block">
              <div className="sticky top-22 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#71717A]">{inspectorTitle}</span>
                  <button
                    type="button"
                    onClick={() => setInspectorOpen(false)}
                    className="rounded-md p-1 text-[#71717A] hover:text-[#FAFAFA]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                {inspector}
              </div>
            </aside>
          )}
        </div>
      </div>

      {/* ==================== MOBILE APP-STYLE BOTTOM TAB BAR ==================== */}
      <nav
        aria-label="Navegação rápida mobile"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-white/[0.08] bg-[#0D0D0F]/95 px-1.5 py-2 backdrop-blur-xl lg:hidden"
      >
        {mobileBarTabs.map((tab) => {
          const active = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl py-1 text-[10px] font-medium transition-colors ${
                active ? "text-[#FAFAFA]" : "text-[#71717A]"
              }`}
            >
              <span
                className={`flex h-7 w-10 items-center justify-center rounded-full ${
                  active ? "bg-[#1A1A1E] text-signal" : ""
                }`}
              >
                {tab.icon}
              </span>
              <span className="truncate max-w-[68px]">
                {tab.shortLabel || tab.label.split(" ")[0]}
              </span>
            </button>
          );
        })}
      </nav>

      {/* ==================== MOBILE FLOATING CAPSULE DRAWER ==================== */}
      <AnimatePresence>
        {mobileNavOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReduced ? 0.01 : 0.16 }}
            className="fixed inset-0 z-50 flex bg-black/80 p-3 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileNavOpen(false)}
          >
            <motion.div
              initial={prefersReduced ? { opacity: 1 } : { x: -24, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={prefersReduced ? { opacity: 0 } : { x: -24, opacity: 0 }}
              transition={springTransition}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-72 max-w-[86vw] flex-col rounded-[26px] border border-white/[0.1] bg-[#0D0D0F] p-4 shadow-2xl"
            >
              <div className="flex items-center justify-between pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FAFAFA] font-display text-xs font-black text-[#09090B]">
                    D
                  </div>
                  <Image
                    src={CURATED_LOGOS.wordmarkLight}
                    alt="DUACE"
                    width={82}
                    height={15}
                    className="h-3.5 w-auto object-contain"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  className="rounded-lg p-1.5 text-[#71717A] hover:text-[#FAFAFA]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <nav className="flex-1 space-y-4 overflow-y-auto py-1">
                {groupedTabs.map((group, gIdx) => (
                  <div key={group.name || `mob-ungrouped-${gIdx}`} className="space-y-1">
                    {group.name && (
                      <div className="px-3 pb-1 text-[10px] font-semibold tracking-[0.16em] text-[#52525B] uppercase">
                        {group.name}
                      </div>
                    )}
                    {group.items.map((tab) => {
                      const active = tab.id === activeTab;
                      const hasSub = Boolean(tab.subItems && tab.subItems.length > 0);
                      const isMobExpanded = hasSub && expandedGroupId === tab.id;
                      return (
                        <div key={tab.id} className="space-y-1">
                          <button
                            type="button"
                            onClick={() => {
                              handleParentClick(tab);
                              if (!hasSub) setMobileNavOpen(false);
                            }}
                            className={`relative flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-medium ${
                              active
                                ? "border border-white/[0.07] bg-[#1A1A1E] text-[#FAFAFA]"
                                : "text-[#8E8E93]"
                            }`}
                          >
                            {active && (
                              <span
                                aria-hidden="true"
                                className="absolute -left-1 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-full bg-signal shadow-[0_0_10px_rgba(255,107,0,0.9)]"
                              />
                            )}
                            <span className="flex items-center gap-3">
                              <span className={active ? "text-[#FAFAFA]" : "text-[#71717A]"}>
                                {tab.icon}
                              </span>
                              <span>{tab.label}</span>
                            </span>
                            <span className="flex items-center gap-1.5">
                              {tab.badge !== undefined && Number(tab.badge) > 0 && (
                                <span className="font-mono text-[10px] text-[#A1A1AA]">
                                  {tab.badge}
                                </span>
                              )}
                              {hasSub && (
                                <ChevronDown
                                  className={`h-3.5 w-3.5 text-[#52525B] transition-transform ${
                                    isMobExpanded ? "rotate-0" : "-rotate-90"
                                  }`}
                                />
                              )}
                            </span>
                          </button>

                          {isMobExpanded && tab.subItems && (
                            <div className="ml-5 space-y-0.5 border-l border-white/[0.08] pl-3">
                              {tab.subItems.map((sub) => (
                                <button
                                  key={sub.id}
                                  type="button"
                                  onClick={() => {
                                    sub.onSelect();
                                    setMobileNavOpen(false);
                                  }}
                                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs ${
                                    sub.active
                                      ? "bg-white/[0.06] font-medium text-[#FAFAFA]"
                                      : "text-[#71717A]"
                                  }`}
                                >
                                  <span>{sub.label}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </nav>

              <div className="grid grid-cols-2 gap-2 border-t border-white/[0.08] pt-3">
                <Link
                  href="/"
                  className="flex items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-[#141417] py-2.5 text-xs text-[#A1A1AA]"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Site
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 py-2.5 text-xs text-red-400"
                >
                  <LogOut className="h-3.5 w-3.5" /> Sair
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== MOBILE / TABLET INSPECTOR DRAWER ==================== */}
      {inspector && mobileInspectorOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/80 backdrop-blur-sm xl:hidden"
          onClick={() => setMobileInspectorOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-xs flex-col border-l border-white/[0.08] bg-[#0D0D0F] p-4"
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-medium text-[#A1A1AA]">{inspectorTitle}</span>
              <button
                type="button"
                onClick={() => setMobileInspectorOpen(false)}
                className="rounded-lg p-1 text-[#71717A] hover:text-[#FAFAFA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{inspector}</div>
          </div>
        </div>
      )}

      {/* ==================== GLOBAL SEARCH MODAL (Ctrl+K) ==================== */}
      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        items={searchItems}
        placeholder={searchPlaceholder}
      />
    </div>
  );
}
