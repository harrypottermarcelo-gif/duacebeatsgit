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

export interface DashboardTab {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: number | string;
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
  // Inspector collapsed by default to keep screen ultra-clean (opens on demand or item selection)
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const roleInfo = ROLE_META[user.role];
  const initials = (user.fullName || user.email).slice(0, 2).toUpperCase();
  const unreadWarnings = notifications.filter((n) => n.tone === "warning").length;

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

  return (
    <div className="flex min-h-screen bg-[#09090B] text-[#FAFAFA] antialiased">
      {/* ==================== DESKTOP MINIMAL PURE-BLACK SIDEBAR ==================== */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-white/[0.07] bg-[#0C0C0E] transition-[width] duration-200 lg:flex ${
          collapsed ? "w-[68px]" : "w-[232px]"
        }`}
      >
        {/* Top Brand + Collapse */}
        <div className="flex h-14 items-center justify-between px-4">
          <Link
            href="/"
            className={`flex items-center gap-2 overflow-hidden ${collapsed ? "mx-auto" : ""}`}
            title="Ir para o Site Oficial DUACE"
          >
            {collapsed ? (
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1A1A1D] font-sans text-xs font-bold text-[#FAFAFA]">
                D
              </div>
            ) : (
              <Image
                src={CURATED_LOGOS.wordmarkLight}
                alt="DUACE"
                width={88}
                height={17}
                className="h-4 w-auto object-contain opacity-95"
              />
            )}
          </Link>

          {!collapsed && (
            <button
              type="button"
              onClick={toggleCollapsed}
              className="flex h-7 w-7 items-center justify-center rounded-md text-[#71717A] transition-colors hover:bg-white/[0.05] hover:text-[#FAFAFA]"
              aria-label="Recolher menu lateral"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Integrated Search Input inside Sidebar (Reference Style) */}
        <div className="px-3 pb-3">
          {collapsed ? (
            <button
              type="button"
              onClick={toggleCollapsed}
              className="mx-auto flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] hover:bg-white/[0.05] hover:text-[#FAFAFA]"
              aria-label="Expandir menu lateral"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-9 w-full items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-[#141416] px-2.5 text-left text-xs text-[#71717A] transition-colors hover:border-white/[0.15] hover:text-[#A1A1AA]"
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

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 px-2.5 py-2" aria-label="Navegação principal do painel">
          {!collapsed && (
            <div className="px-2.5 pb-1.5 text-[11px] font-medium text-[#52525B]">
              Plataforma
            </div>
          )}
          {tabs.map((tab) => {
            const active = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                title={collapsed ? tab.label : undefined}
                aria-current={active ? "page" : undefined}
                className={`group flex w-full items-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/25 ${
                  collapsed ? "justify-center px-0 py-2.5" : "justify-between px-2.5 py-2"
                } ${
                  active
                    ? "bg-[#1A1A1D] text-[#FAFAFA]"
                    : "text-[#A1A1AA] hover:bg-white/[0.03] hover:text-[#FAFAFA]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span className={active ? "text-[#FAFAFA]" : "text-[#71717A] group-hover:text-[#D4D4D8]"}>
                    {tab.icon}
                  </span>
                  {!collapsed && <span className="text-xs font-medium">{tab.label}</span>}
                </span>
                {!collapsed && tab.badge !== undefined && Number(tab.badge) > 0 && (
                  <span className="font-mono text-[10px] text-[#71717A] tabular-nums">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Compact Account & Logout */}
        <div className="space-y-1 border-t border-white/[0.07] p-2.5">
          <Link
            href="/"
            title={collapsed ? "Site Oficial" : undefined}
            className={`flex items-center rounded-lg text-[#71717A] transition-colors hover:bg-white/[0.03] hover:text-[#FAFAFA] ${
              collapsed ? "justify-center py-2" : "gap-2.5 px-2.5 py-2 text-xs"
            }`}
          >
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            {!collapsed && <span>Site Oficial</span>}
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? "Sair" : undefined}
            className={`flex w-full items-center rounded-lg text-[#71717A] transition-colors hover:bg-red-500/10 hover:text-red-300 ${
              collapsed ? "justify-center py-2" : "gap-2.5 px-2.5 py-2 text-xs"
            }`}
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            {!collapsed && <span>Sair</span>}
          </button>

          {!collapsed && (
            <div className="mt-2 flex items-center gap-2.5 rounded-xl border border-white/[0.06] bg-[#111113] p-2">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#1F1F23] font-mono text-[10px] font-bold text-[#FAFAFA]">
                {initials}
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

      {/* ==================== MAIN CANVAS + OPTIONAL DRAWER INSPECTOR ==================== */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean Minimal Topbar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-white/[0.07] bg-[#09090B]/90 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#141416] text-[#A1A1AA] hover:text-[#FAFAFA] lg:hidden"
              aria-label="Abrir menu do painel"
            >
              <Menu className="h-4 w-4" />
            </button>

            <h1 className="truncate font-sans text-sm font-semibold text-[#FAFAFA] sm:text-base">
              {title}
            </h1>
            {subtitle && (
              <span className="hidden truncate text-xs text-[#71717A] xl:inline">
                — {subtitle}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Compact Search trigger on tablet/mobile + hidden aria placeholder for accessibility */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={searchPlaceholder || "Buscar função, beat, pedido, usuário ou serviço..."}
              className="inline-flex h-8 items-center gap-2 rounded-lg border border-white/[0.08] bg-[#141416] px-2.5 text-xs text-[#71717A] hover:border-white/[0.16] hover:text-[#FAFAFA] lg:hidden"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline truncate max-w-[160px]">
                {searchPlaceholder || "Buscar..."}
              </span>
            </button>

            {/* Hidden accessible search hint on desktop so Ctrl+K works seamlessly */}
            <span className="sr-only">
              {searchPlaceholder || "Buscar função, beat, pedido, usuário ou serviço..."}
            </span>

            {summaryPill && (
              <button
                type="button"
                onClick={summaryPill.onClick}
                className="hidden items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#141416] px-3 py-1.5 text-xs transition-colors hover:border-white/[0.16] sm:inline-flex"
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
                  className="relative inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#141416] text-[#A1A1AA] hover:text-[#FAFAFA]"
                  aria-label="Notificações e status"
                >
                  <Bell className="h-3.5 w-3.5" />
                  {unreadWarnings > 0 && (
                    <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-signal" />
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-72 overflow-hidden rounded-xl border border-white/[0.1] bg-[#141416] p-2.5 shadow-2xl">
                    <div className="mb-2 flex items-center justify-between px-2">
                      <span className="text-xs font-semibold text-[#FAFAFA]">Status</span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-[#71717A] hover:text-[#FAFAFA]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="max-h-64 space-y-1 overflow-y-auto">
                      {notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            n.onClick?.();
                          }}
                          className="w-full rounded-lg bg-[#0D0D0F] p-2.5 text-left transition-colors hover:bg-[#1A1A1D]"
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
                  className="hidden h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#141416] text-[#A1A1AA] hover:text-[#FAFAFA] xl:inline-flex"
                  aria-label={inspectorOpen ? "Recolher inspetor" : "Abrir inspetor"}
                  title={inspectorTitle}
                >
                  {inspectorOpen ? (
                    <PanelRightClose className="h-3.5 w-3.5" />
                  ) : (
                    <PanelRightOpen className="h-3.5 w-3.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setMobileInspectorOpen(true)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#141416] text-[#A1A1AA] hover:text-[#FAFAFA] xl:hidden"
                  aria-label="Abrir inspetor"
                >
                  <PanelRightOpen className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>
        </header>

        {/* Main Content + Optional Right Inspector */}
        <div className="flex min-w-0 flex-1">
          <main className="min-w-0 flex-1 px-4 pt-5 pb-24 sm:px-6 lg:pb-8">
            <div className="mx-auto max-w-5xl">{children}</div>
          </main>

          {inspector && inspectorOpen && (
            <aside className="hidden w-[300px] shrink-0 border-l border-white/[0.07] bg-[#0C0C0E] p-4 xl:block">
              <div className="sticky top-20 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-[#71717A]">{inspectorTitle}</span>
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
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-white/[0.08] bg-[#0C0C0E]/95 px-2 py-2 backdrop-blur-xl lg:hidden"
      >
        {tabs.slice(0, 5).map((tab) => {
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
              <span className="truncate max-w-[64px]">{tab.label.split(" ")[0]}</span>
            </button>
          );
        })}
      </nav>

      {/* ==================== MOBILE DRAWER NAVIGATION ==================== */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-black/80 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-64 flex-col border-r border-white/[0.08] bg-[#0C0C0E] p-4"
          >
            <div className="flex items-center justify-between pb-4">
              <Image
                src={CURATED_LOGOS.wordmarkLight}
                alt="DUACE"
                width={88}
                height={17}
                className="h-4 w-auto object-contain"
              />
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="rounded-lg p-1 text-[#71717A] hover:text-[#FAFAFA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="flex-1 space-y-1">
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
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-xs font-medium ${
                      active ? "bg-[#1A1A1D] text-[#FAFAFA]" : "text-[#A1A1AA]"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {tab.icon}
                      <span>{tab.label}</span>
                    </span>
                  </button>
                );
              })}
            </nav>

            <div className="space-y-1 border-t border-white/[0.08] pt-3">
              <Link
                href="/"
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-[#A1A1AA]"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Site Oficial
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-red-400"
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
