"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  LogOut,
  Menu,
  PanelRight,
  Search,
  X,
} from "lucide-react";
import { CURATED_LOGOS } from "@/data/duace";
import { ROLE_META, UserRole } from "@/server/rbac";
import { useAuth } from "@/lib/auth-context";
import {
  GlobalSearchItem,
  GlobalSearchModal,
} from "@/components/dashboard/ui/GlobalSearchModal";

export interface DashboardTab {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: string | number;
  group?: string;
}

export interface DashboardNotification {
  id: string;
  title: string;
  detail: string;
  tone?: "signal" | "warning" | "success" | "neutral";
  onClick?: () => void;
}

interface DashboardShellProps {
  user: {
    fullName: string;
    email: string;
    role: UserRole;
    avatarUrl: string | null;
    username: string | null;
  };
  tabs: DashboardTab[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  title: string;
  subtitle?: string;
  /** Optional contextual pill displayed in Topbar (e.g. R$ 0,00 or 2 Downloads) */
  summaryPill?: {
    icon?: React.ReactNode;
    label: string;
    value: string;
    onClick?: () => void;
  };
  /** RBAC-filtered global search items */
  searchItems?: GlobalSearchItem[];
  searchPlaceholder?: string;
  /** Notifications / integration alerts for Topbar bell */
  notifications?: DashboardNotification[];
  /** Zone 3: Optional contextual Quick Inspector rendered on the right (collapsible on desktop, drawer on tablet/mobile) */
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
  inspectorTitle = "Inspetor Rápido",
  children,
}: DashboardShellProps) {
  const router = useRouter();
  const { logout } = useAuth();

  // Zone 1 collapsible state (starts compact rail like desktop app reference, expandable anytime)
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [inspectorOpenDesktop, setInspectorOpenDesktop] = useState(true);
  const [inspectorDrawerMobile, setInspectorDrawerMobile] = useState(false);

  // Restore sidebar collapse preference cleanly after mount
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

  // Global keyboard shortcut Ctrl+K / Cmd+K
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const roleMeta = ROLE_META[user.role];
  const initials = user.fullName
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  const handleLogout = async () => {
    await logout();
    router.push("/minha-conta");
    router.refresh();
  };

  const unreadWarnings = notifications.filter((n) => n.tone === "warning" || n.tone === "signal").length;

  return (
    <div className="flex min-h-screen bg-[#0B0B0C] text-[#F5F5F5]">
      {/* ==================== ZONE 1: NAVIGATION RAIL / EXPANDABLE SIDEBAR ==================== */}
      <aside
        className={`hidden shrink-0 flex-col border-r border-white/[0.08] bg-[#121215] transition-[width] duration-200 lg:flex ${
          collapsed ? "w-[76px]" : "w-[236px]"
        }`}
      >
        {/* Brand Emblem Header */}
        <div className="flex h-16 items-center justify-between border-b border-white/[0.08] px-4">
          <Link
            href="/"
            className={`flex items-center gap-2.5 overflow-hidden ${collapsed ? "mx-auto" : ""}`}
            title="Ir para o Site Oficial DUACE"
          >
            {collapsed ? (
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-signal/35 bg-signal/15 font-display text-sm font-extrabold text-signal">
                D
              </div>
            ) : (
              <Image
                src={CURATED_LOGOS.wordmarkLight}
                alt="DUACE"
                width={100}
                height={19}
                className="h-4.5 w-auto object-contain"
              />
            )}
          </Link>

          {!collapsed && (
            <button
              type="button"
              onClick={toggleCollapsed}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[#71717A] transition-colors hover:bg-white/[0.06] hover:text-[#F5F5F5]"
              aria-label="Recolher menu lateral"
              title="Modo compacto"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Expand button when collapsed */}
        {collapsed && (
          <div className="flex justify-center pt-3">
            <button
              type="button"
              onClick={toggleCollapsed}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[#71717A] transition-colors hover:bg-white/[0.06] hover:text-[#F5F5F5]"
              aria-label="Expandir menu lateral"
              title="Expandir menu"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Primary Pillar Navigation */}
        <nav className="flex-1 space-y-1.5 px-2.5 py-4" aria-label="Navegação principal do painel">
          {tabs.map((tab) => {
            const active = tab.id === activeTab;
            return (
              <div key={tab.id} className="relative">
                {/* Subtle luminous active bar on left edge (reference style) */}
                {active && (
                  <span
                    className="absolute -left-2.5 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-signal shadow-[0_0_12px_rgba(255,107,0,0.9)]"
                    aria-hidden="true"
                  />
                )}
                <button
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  title={collapsed ? tab.label : undefined}
                  aria-current={active ? "page" : undefined}
                  className={`group flex w-full items-center rounded-2xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal ${
                    collapsed ? "justify-center px-0 py-3" : "justify-between px-3.5 py-2.5"
                  } ${
                    active
                      ? "bg-[#19191E] text-[#F5F5F5] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                      : "text-[#A1A1AA] hover:bg-white/[0.04] hover:text-[#F5F5F5]"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span className={active ? "text-signal" : "text-[#71717A] group-hover:text-[#F5F5F5]"}>
                      {tab.icon}
                    </span>
                    {!collapsed && <span className="text-xs font-medium">{tab.label}</span>}
                  </span>
                  {!collapsed && tab.badge !== undefined && (
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] ${
                        active
                          ? "bg-signal/15 text-signal"
                          : "bg-white/[0.05] text-[#71717A]"
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              </div>
            );
          })}
        </nav>

        {/* Bottom Isolated Logout & Official Site */}
        <div className="space-y-1.5 border-t border-white/[0.08] p-2.5">
          <Link
            href="/"
            title={collapsed ? "Site Oficial" : undefined}
            className={`flex w-full items-center rounded-2xl text-xs font-medium text-[#A1A1AA] transition-colors hover:bg-white/[0.04] hover:text-[#F5F5F5] ${
              collapsed ? "justify-center py-2.5" : "gap-3 px-3.5 py-2.5"
            }`}
          >
            <ExternalLink className="h-4 w-4 text-[#71717A]" />
            {!collapsed && <span>Site Oficial</span>}
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? "Encerrar Sessão" : undefined}
            className={`flex w-full items-center rounded-2xl text-xs font-medium text-red-400/90 transition-colors hover:bg-red-500/10 hover:text-red-300 ${
              collapsed ? "justify-center py-2.5" : "gap-3 px-3.5 py-2.5"
            }`}
          >
            <LogOut className="h-4 w-4" />
            {!collapsed && <span>Sair</span>}
          </button>
        </div>
      </aside>

      {/* ==================== ZONE 2 + ZONE 3 CONTAINER ==================== */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* UNIFIED GLOBAL TOPBAR */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-white/[0.08] bg-[#0B0B0C]/90 px-4 backdrop-blur-xl sm:px-6">
          {/* Left: Mobile Menu + Global Search Trigger */}
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-[#19191E] text-[#A1A1AA] hover:text-[#F5F5F5] lg:hidden"
              aria-label="Abrir menu do painel"
            >
              <Menu className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-10 w-full max-w-md items-center justify-between gap-2 rounded-full border border-white/[0.08] bg-[#19191E] px-4 text-left text-xs text-[#71717A] transition-colors hover:border-white/[0.16] hover:text-[#A1A1AA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Search className="h-3.5 w-3.5 shrink-0 text-[#A1A1AA]" />
                <span className="truncate">
                  {searchPlaceholder || "Buscar função, beat, pedido, usuário ou serviço..."}
                </span>
              </span>
              <kbd className="hidden shrink-0 rounded-md border border-white/[0.1] bg-[#121215] px-1.5 py-0.5 font-mono text-[10px] text-[#71717A] sm:inline-block">
                Ctrl K
              </kbd>
            </button>
          </div>

          {/* Right: Summary Pill + Notifications + Inspector Toggle + Profile */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            {summaryPill && (
              <button
                type="button"
                onClick={summaryPill.onClick}
                className="hidden items-center gap-2 rounded-full border border-white/[0.08] bg-[#19191E] px-3.5 py-1.5 text-xs transition-colors hover:border-signal/40 md:inline-flex"
              >
                {summaryPill.icon && <span className="text-signal">{summaryPill.icon}</span>}
                <span className="font-mono font-semibold text-[#F5F5F5]">{summaryPill.value}</span>
                <span className="text-[11px] text-[#71717A]">{summaryPill.label}</span>
              </button>
            )}

            {/* Notifications Bell */}
            {notifications.length > 0 && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.08] bg-[#19191E] text-[#A1A1AA] transition-colors hover:border-white/[0.18] hover:text-[#F5F5F5]"
                  aria-label="Notificações e status"
                >
                  <Bell className="h-4 w-4" />
                  {unreadWarnings > 0 && (
                    <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-signal" />
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2.5 w-80 overflow-hidden rounded-2xl border border-white/[0.1] bg-[#19191E] p-3 shadow-2xl">
                    <div className="mb-2 flex items-center justify-between px-2">
                      <span className="text-xs font-semibold text-[#F5F5F5]">
                        Alertas &amp; Status
                      </span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-[#71717A] hover:text-[#F5F5F5]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="max-h-72 space-y-1.5 overflow-y-auto">
                      {notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            n.onClick?.();
                            setNotifOpen(false);
                          }}
                          className="w-full rounded-xl border border-white/[0.06] bg-[#121215] p-3 text-left transition-colors hover:border-signal/40"
                        >
                          <div className="flex items-center gap-2 text-xs font-semibold text-[#F5F5F5]">
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                n.tone === "success"
                                  ? "bg-emerald-400"
                                  : n.tone === "warning"
                                    ? "bg-amber-400"
                                    : "bg-signal"
                              }`}
                            />
                            <span>{n.title}</span>
                          </div>
                          <p className="mt-1 text-[11px] leading-relaxed text-[#A1A1AA]">
                            {n.detail}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Quick Inspector Toggle */}
            {inspector && (
              <>
                <button
                  type="button"
                  onClick={() => setInspectorOpenDesktop((v) => !v)}
                  className={`hidden h-9 w-9 items-center justify-center rounded-full border transition-colors xl:inline-flex ${
                    inspectorOpenDesktop
                      ? "border-signal/40 bg-signal/15 text-signal"
                      : "border-white/[0.08] bg-[#19191E] text-[#A1A1AA] hover:text-[#F5F5F5]"
                  }`}
                  aria-label="Alternar Inspetor Rápido"
                  title="Alternar Inspetor Rápido"
                >
                  <PanelRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setInspectorDrawerMobile(true)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.08] bg-[#19191E] text-[#A1A1AA] hover:text-signal xl:hidden"
                  aria-label="Abrir Inspetor Rápido"
                  title="Inspetor Rápido"
                >
                  <PanelRight className="h-4 w-4" />
                </button>
              </>
            )}

            {/* Profile Identity Chip */}
            <div className="flex items-center gap-2.5 rounded-full border border-white/[0.08] bg-[#19191E] py-1 pl-1.5 pr-3">
              {user.avatarUrl ? (
                <div className="relative h-7 w-7 shrink-0 overflow-hidden rounded-full ring-1 ring-signal/40">
                  <Image
                    src={user.avatarUrl}
                    alt={user.fullName}
                    fill
                    sizes="28px"
                    className="object-cover object-top"
                  />
                </div>
              ) : (
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-signal/15 font-mono text-[10px] font-bold text-signal">
                  {initials}
                </div>
              )}
              <div className="hidden leading-tight sm:block">
                <div className="max-w-[120px] truncate text-xs font-semibold text-[#F5F5F5]">
                  {user.username || user.fullName.split(" ")[0]}
                </div>
                <div className="font-mono text-[9px] text-[#71717A] uppercase">
                  {roleMeta.labelPt}
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* MAIN WORKSPACE + OPTIONAL ZONE 3 QUICK INSPECTOR */}
        <div className="flex min-w-0 flex-1">
          {/* ZONE 2: MAIN CONTENT CANVAS */}
          <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-6xl">
              {/* Subtle Screen Title Bar */}
              <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div>
                  <h1 className="font-display text-xl font-bold tracking-tight text-[#F5F5F5] sm:text-2xl">
                    {title}
                  </h1>
                  {subtitle && <p className="mt-0.5 text-xs text-[#A1A1AA]">{subtitle}</p>}
                </div>
              </div>

              {children}
            </div>
          </main>

          {/* ZONE 3: CONTEXTUAL QUICK INSPECTOR (Desktop XL collapsible) */}
          {inspector && inspectorOpenDesktop && (
            <aside
              aria-label={inspectorTitle}
              className="hidden w-[320px] shrink-0 border-l border-white/[0.08] bg-[#121215] p-5 xl:block"
            >
              <div className="sticky top-22 space-y-5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-semibold tracking-widest text-[#71717A] uppercase">
                    {inspectorTitle}
                  </span>
                  <button
                    type="button"
                    onClick={() => setInspectorOpenDesktop(false)}
                    className="rounded-lg p-1 text-[#71717A] hover:bg-white/[0.06] hover:text-[#F5F5F5]"
                    aria-label="Recolher inspetor"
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

      {/* MOBILE NAVIGATION DRAWER */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-black/75 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        >
          <div
            className="flex h-full w-72 flex-col border-r border-white/[0.1] bg-[#121215] p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <Image
                src={CURATED_LOGOS.wordmarkLight}
                alt="DUACE"
                width={98}
                height={18}
                className="h-4.5 w-auto object-contain"
              />
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="rounded-lg p-1 text-[#71717A] hover:text-[#F5F5F5]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="mt-4 flex-1 space-y-1.5">
              {tabs.map((tab) => {
                const active = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      onSelectTab(tab.id);
                      setMobileNavOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-2xl px-3.5 py-3 text-left text-xs font-medium ${
                      active
                        ? "bg-[#19191E] text-[#F5F5F5] ring-1 ring-signal/40"
                        : "text-[#A1A1AA] hover:bg-white/[0.04]"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <span className={active ? "text-signal" : "text-[#71717A]"}>{tab.icon}</span>
                      <span>{tab.label}</span>
                    </span>
                    {tab.badge !== undefined && (
                      <span className="rounded-full bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] text-[#A1A1AA]">
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="space-y-2 border-t border-white/[0.08] pt-4">
              <Link
                href="/"
                className="flex items-center justify-center gap-2 rounded-2xl border border-white/[0.08] bg-[#19191E] py-2.5 text-xs font-medium text-[#F5F5F5]"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Site Oficial
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-red-500/25 bg-red-500/10 py-2.5 text-xs font-medium text-red-300"
              >
                <LogOut className="h-3.5 w-3.5" /> Encerrar Sessão
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TABLET / MOBILE QUICK INSPECTOR DRAWER */}
      {inspector && inspectorDrawerMobile && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm xl:hidden"
          onClick={() => setInspectorDrawerMobile(false)}
        >
          <div
            className="h-full w-full max-w-sm overflow-y-auto border-l border-white/[0.1] bg-[#121215] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-white/[0.08] pb-3">
              <span className="font-mono text-xs font-semibold tracking-wider text-[#A1A1AA] uppercase">
                {inspectorTitle}
              </span>
              <button
                type="button"
                onClick={() => setInspectorDrawerMobile(false)}
                className="rounded-lg p-1 text-[#71717A] hover:text-[#F5F5F5]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {inspector}
          </div>
        </div>
      )}

      {/* GLOBAL SEARCH MODAL (Ctrl+K) */}
      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        items={searchItems}
        placeholder={searchPlaceholder}
      />
    </div>
  );
}
