"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  LogOut,
  Menu,
  PanelRightClose,
  PanelRightOpen,
  Search,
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
  searchItems?: GlobalSearchItem[];
  searchPlaceholder?: string;
  notifications?: DashboardNotification[];
  inspector?: React.ReactNode;
  inspectorTitle?: string;
  children: React.ReactNode;
}

export function DashboardShell({
  user,
  tabs,
  activeTab,
  onSelectTab,
  title,
  subtitle,
  summaryPill,
  searchItems = [],
  searchPlaceholder,
  notifications = [],
  inspector,
  inspectorTitle = "Detalhes",
  children,
}: DashboardShellProps) {
  const router = useRouter();
  const { logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  // Sub-groups start closed and expand only when clicking their parent menu item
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
      setExpandedGroupId((prev) =>
        tab.id === activeTab && prev === tab.id ? null : tab.id
      );
    } else {
      setExpandedGroupId(null);
    }
  };

  const mobileBarTabs = useMemo(() => tabs.slice(0, 5), [tabs]);

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-[#09090B] text-[#FAFAFA] antialiased">
      {/* ==================== DESKTOP PURE-BLACK GROUPED SIDEBAR WITH SUB-MENUS ==================== */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-white/[0.07] bg-[#0C0C0E] transition-[width] duration-200 lg:flex ${
          collapsed ? "w-[74px]" : "w-[264px]"
        }`}
      >
        {/* Top Brand + Collapse */}
        <div className="flex h-16 items-center justify-between px-5">
          <Link
            href="/"
            className={`flex items-center gap-2 overflow-hidden ${collapsed ? "mx-auto" : ""}`}
            title="Ir para o Site Oficial DUACE"
          >
            {collapsed ? (
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1A1A1D] font-sans text-xs font-bold text-[#FAFAFA]">
                D
              </div>
            ) : (
              <Image
                src={CURATED_LOGOS.wordmarkLight}
                alt="DUACE"
                width={94}
                height={18}
                className="h-4.5 w-auto object-contain opacity-95"
              />
            )}
          </Link>

          {!collapsed && (
            <button
              type="button"
              onClick={toggleCollapsed}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] transition-colors hover:bg-white/[0.05] hover:text-[#FAFAFA]"
              aria-label="Recolher menu lateral"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Integrated Search Bar */}
        <div className="px-3.5 pb-3">
          {collapsed ? (
            <button
              type="button"
              onClick={toggleCollapsed}
              className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg text-[#71717A] hover:bg-white/[0.05] hover:text-[#FAFAFA]"
              aria-label="Expandir menu lateral"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#141416] px-3 text-left text-xs text-[#71717A] transition-colors hover:border-white/[0.15] hover:text-[#A1A1AA]"
            >
              <span className="flex min-w-0 items-center gap-2">
                <Search className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Buscar...</span>
              </span>
              <kbd className="rounded bg-[#1E1E22] px-1.5 py-0.5 font-mono text-[10px] text-[#71717A]">
                ⌘K
              </kbd>
            </button>
          )}
        </div>

        {/* Grouped Navigation + Clean Nested Sub-Groups */}
        <nav
          className="flex-1 space-y-5 overflow-y-auto px-3.5 py-2"
          aria-label="Navegação principal do painel"
        >
          {groupedTabs.map((group, gIdx) => (
            <div key={group.name || `ungrouped-${gIdx}`} className="space-y-1">
              {!collapsed && group.name && (
                <div className="px-2.5 pb-1 text-[10px] font-semibold tracking-[0.14em] text-[#52525B] uppercase">
                  {group.name}
                </div>
              )}
              {group.items.map((tab) => {
                const active = tab.id === activeTab;
                const hasSub = Boolean(tab.subItems && tab.subItems.length > 0);
                const isExpanded = !collapsed && hasSub && expandedGroupId === tab.id;

                return (
                  <div key={tab.id} className="space-y-1">
                    <button
                      type="button"
                      onClick={() => handleParentClick(tab)}
                      title={collapsed ? tab.label : undefined}
                      aria-current={active ? "page" : undefined}
                      aria-expanded={hasSub ? isExpanded : undefined}
                      className={`group flex w-full items-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/25 ${
                        collapsed ? "justify-center px-0 py-2.5" : "justify-between px-3 py-2.5"
                      } ${
                        active
                          ? "bg-[#1A1A1D] text-[#FAFAFA]"
                          : "text-[#A1A1AA] hover:bg-white/[0.03] hover:text-[#FAFAFA]"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <span
                          className={`shrink-0 ${
                            active ? "text-signal" : "text-[#71717A] group-hover:text-[#D4D4D8]"
                          }`}
                        >
                          {tab.icon}
                        </span>
                        {!collapsed && (
                          <span className="truncate text-[13px] font-medium">{tab.label}</span>
                        )}
                      </span>
                      {!collapsed && (
                        <span className="flex items-center gap-1.5">
                          {tab.badge !== undefined && Number(tab.badge) > 0 && (
                            <span className="rounded-md bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-[#A1A1AA] tabular-nums">
                              {tab.badge}
                            </span>
                          )}
                          {hasSub && (
                            <ChevronDown
                              className={`h-3.5 w-3.5 text-[#52525B] transition-transform duration-150 ${
                                isExpanded ? "rotate-0" : "-rotate-90"
                              }`}
                            />
                          )}
                        </span>
                      )}
                    </button>

                    {/* Nested Sub-Group Items */}
                    {isExpanded && tab.subItems && (
                      <div className="ml-5 space-y-0.5 border-l border-white/[0.08] pl-3">
                        {tab.subItems.map((sub) => (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={sub.onSelect}
                            className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                              sub.active
                                ? "bg-white/[0.06] font-medium text-[#FAFAFA]"
                                : "text-[#71717A] hover:bg-white/[0.03] hover:text-[#D4D4D8]"
                            }`}
                          >
                            <span className="flex min-w-0 items-center gap-2">
                              {sub.icon && (
                                <span
                                  className={`shrink-0 ${
                                    sub.active ? "text-signal" : "text-[#52525B]"
                                  }`}
                                >
                                  {sub.icon}
                                </span>
                              )}
                              <span className="truncate">{sub.label}</span>
                            </span>
                            {sub.badge !== undefined && Number(sub.badge) > 0 && (
                              <span className="font-mono text-[10px] text-[#71717A] tabular-nums">
                                {sub.badge}
                              </span>
                            )}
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

        {/* Bottom Compact Account & Logout */}
        <div className="space-y-1.5 border-t border-white/[0.07] p-3.5">
          <div className="flex items-center gap-1.5">
            <Link
              href="/"
              title="Site Oficial"
              className={`flex flex-1 items-center rounded-lg text-[#71717A] transition-colors hover:bg-white/[0.04] hover:text-[#FAFAFA] ${
                collapsed ? "justify-center py-2" : "gap-2 px-2.5 py-2 text-xs"
              }`}
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              {!collapsed && <span>Site</span>}
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              title="Sair"
              className={`flex flex-1 items-center rounded-lg text-[#71717A] transition-colors hover:bg-red-500/10 hover:text-red-400 ${
                collapsed ? "justify-center py-2" : "gap-2 px-2.5 py-2 text-xs"
              }`}
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" />
              {!collapsed && <span>Sair</span>}
            </button>
          </div>

          {!collapsed && (
            <div className="flex items-center gap-2.5 rounded-xl border border-white/[0.06] bg-[#111113] p-2.5">
              <div className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#1F1F23] font-mono text-[11px] font-bold text-[#FAFAFA]">
                {user.avatarUrl ? (
                  <Image
                    src={user.avatarUrl}
                    alt={user.fullName}
                    fill
                    sizes="32px"
                    className="object-cover"
                  />
                ) : (
                  initials
                )}
              </div>
              <div className="min-w-0 leading-tight">
                <div className="truncate text-xs font-medium text-[#FAFAFA]">
                  {user.artistName || user.fullName}
                </div>
                <div className="truncate text-[10px] text-[#71717A]">{roleInfo.labelPt}</div>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* ==================== MAIN CANVAS (PROPORTIONAL FULL-WIDTH FILL) ==================== */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean Proportional Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-white/[0.07] bg-[#09090B]/92 px-4 backdrop-blur-xl sm:px-7 lg:px-10">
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
                className="hidden items-center gap-2 rounded-xl border border-white/[0.08] bg-[#141416] px-3.5 py-2 text-xs transition-colors hover:border-white/[0.16] sm:inline-flex"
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
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-[#141416] text-[#A1A1AA] hover:text-[#FAFAFA]"
                  aria-label="Notificações e status"
                >
                  <Bell className="h-4 w-4" />
                  {unreadWarnings > 0 && (
                    <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-signal" />
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-white/[0.1] bg-[#141416] p-3 shadow-2xl">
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
                          className="w-full rounded-xl bg-[#0D0D0F] p-2.5 text-left transition-colors hover:bg-[#1A1A1D]"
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
                  className="hidden h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-[#141416] text-[#A1A1AA] hover:text-[#FAFAFA] xl:inline-flex"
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
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-[#141416] text-[#A1A1AA] hover:text-[#FAFAFA] xl:hidden"
                  aria-label="Abrir inspetor"
                >
                  <PanelRightOpen className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        </header>

        {/* Main Content — Wide Balanced Fill (max-w-[1480px]) */}
        <div className="flex min-w-0 flex-1">
          <main className="min-w-0 flex-1 px-4 pt-6 pb-24 sm:px-7 lg:px-10 lg:pb-10">
            <div className="mx-auto w-full max-w-[1480px]">{children}</div>
          </main>

          {inspector && inspectorOpen && (
            <aside className="hidden w-[320px] shrink-0 border-l border-white/[0.07] bg-[#0C0C0E] p-5 xl:block">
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
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-white/[0.08] bg-[#0C0C0E]/95 px-1.5 py-2 backdrop-blur-xl lg:hidden"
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
                  active ? "bg-[#1F1F23] text-signal" : ""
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

      {/* ==================== MOBILE GROUPED DRAWER NAVIGATION WITH SUB-GROUPS ==================== */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-black/80 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-72 max-w-[85vw] flex-col border-r border-white/[0.08] bg-[#0C0C0E] p-4"
          >
            <div className="flex items-center justify-between pb-4">
              <Image
                src={CURATED_LOGOS.wordmarkLight}
                alt="DUACE"
                width={86}
                height={16}
                className="h-4 w-auto object-contain"
              />
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="rounded-lg p-1.5 text-[#71717A] hover:text-[#FAFAFA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="flex-1 space-y-5 overflow-y-auto py-1">
              {groupedTabs.map((group, gIdx) => (
                <div key={group.name || `mob-ungrouped-${gIdx}`} className="space-y-1">
                  {group.name && (
                    <div className="px-3 pb-1 text-[10px] font-semibold tracking-[0.14em] text-[#52525B] uppercase">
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
                          className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-medium ${
                            active ? "bg-[#1A1A1D] text-[#FAFAFA]" : "text-[#A1A1AA]"
                          }`}
                        >
                          <span className="flex items-center gap-3">
                            <span className={active ? "text-signal" : "text-[#71717A]"}>
                              {tab.icon}
                            </span>
                            <span>{tab.label}</span>
                          </span>
                          <span className="flex items-center gap-1.5">
                            {tab.badge !== undefined && Number(tab.badge) > 0 && (
                              <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-[#A1A1AA]">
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
                                <span className="flex items-center gap-2">
                                  {sub.icon}
                                  <span>{sub.label}</span>
                                </span>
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
                className="flex items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-[#141416] py-2.5 text-xs text-[#A1A1AA]"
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
          </div>
        </div>
      )}

      {/* ==================== MOBILE / TABLET INSPECTOR DRAWER ==================== */}
      {inspector && mobileInspectorOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/80 backdrop-blur-sm xl:hidden"
          onClick={() => setMobileInspectorOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-xs flex-col border-l border-white/[0.08] bg-[#0C0C0E] p-4"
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
