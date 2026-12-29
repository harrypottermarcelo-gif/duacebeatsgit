"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Menu, X, ShoppingBag, UserCircle2, Shield } from "lucide-react";
import { CURATED_LOGOS } from "@/data/duace";
import { useAppPreferences } from "@/lib/i18n";
import { useStore } from "@/lib/store-context";
import { useAuth } from "@/lib/auth-context";
import { IS_PANEL_ENABLED } from "@/lib/demo-mode";
import { LanguageCurrencySwitcher } from "@/components/LanguageCurrencySwitcher";

export function Navbar() {
  const { locale } = useAppPreferences();
  const { cart, setCartOpen } = useStore();
  const { user, dashboardPath } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const leftLinks = [
    { href: "/", label: "Home" },
    { href: "/about", label: locale === "pt" ? "Sobre" : "About" },
    { href: "/portfolio", label: locale === "pt" ? "Portfólio" : "Portfolio" },
    { href: "/press-kit", label: "Press Kit" },
  ];

  const rightLinks = [
    { href: "/beats", label: "Beats" },
    { href: "/plugins", label: "Plugins" },
    { href: "/services", label: locale === "pt" ? "Serviços" : "Services" },
    { href: "/contact", label: locale === "pt" ? "Contato" : "Contact" },
  ];

  const allLinks = [...leftLinks, ...rightLinks];

  const isLinkActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const accountLabel = user
    ? user.role === "SUPER_ADMIN"
      ? "DUACE"
      : user.fullName.split(" ")[0]
    : locale === "pt"
      ? "Minha Conta"
      : "Account";

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5">
      <div className="mx-auto grid h-14 max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-full border border-white/12 bg-obsidian/85 px-4 shadow-[0_14px_40px_-14px_rgba(0,0,0,0.8)] backdrop-blur-xl sm:px-6">
        {/* Left: Primary Nav (Desktop) / Menu Button (Mobile) */}
        <div className="flex items-center justify-start">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 text-silver xl:hidden"
            aria-label="Toggle Menu"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>

          <nav className="hidden items-center gap-5 xl:flex">
            {leftLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap text-[11px] font-semibold tracking-[0.14em] uppercase transition-colors ${
                  isLinkActive(item.href)
                    ? "text-signal"
                    : "text-silver/75 hover:text-alabaster"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Center: Official DUACE 2026 Wordmark (Always Centered) */}
        <div className="flex items-center justify-center">
          <Link
            href="/"
            className="group flex items-center justify-center"
            aria-label="DUACE Home"
          >
            <Image
              src={CURATED_LOGOS.wordmarkLight}
              alt="DUACE"
              width={126}
              height={23}
              priority
              className="h-[19px] w-auto object-contain transition-transform duration-300 group-hover:scale-105 sm:h-[22px]"
            />
          </Link>
        </div>

        {/* Right: Store Links + Controls + Cart + Minha Conta */}
        <div className="flex items-center justify-end gap-2">
          <nav className="hidden items-center gap-4 xl:flex">
            {rightLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap text-[11px] font-semibold tracking-[0.14em] uppercase transition-colors ${
                  isLinkActive(item.href)
                    ? "text-signal"
                    : "text-silver/75 hover:text-alabaster"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Premium Unified Language & Currency Switcher */}
          <LanguageCurrencySwitcher variant="desktop" />

          {/* Cart Button — fixed shrink-0 so it stays a crisp circle */}
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-graphite text-alabaster transition-colors hover:border-signal hover:text-signal"
            aria-label="Open Cart"
          >
            <ShoppingBag className="h-4 w-4" />
            {cart.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-signal px-1 font-mono text-[10px] font-bold text-obsidian">
                {cart.length}
              </span>
            )}
          </button>

          {/* Minha Conta / Active Dashboard Button (hidden in public demo while panel is in construction) */}
          {IS_PANEL_ENABLED && (
            <Link
              href={user ? dashboardPath : "/minha-conta"}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[11px] font-bold tracking-wider uppercase transition-colors ${
                user?.role === "SUPER_ADMIN"
                  ? "bg-signal text-obsidian hover:bg-signal-hover"
                  : "bg-alabaster text-carbon hover:bg-white"
              }`}
            >
              {user?.role === "SUPER_ADMIN" ? (
                <Shield className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <UserCircle2 className="h-3.5 w-3.5 shrink-0" />
              )}
              <span className="hidden sm:inline">{accountLabel}</span>
            </Link>
          )}
        </div>
      </div>

      {/* Centered Mobile Drawer */}
      {open && (
        <div className="mx-auto mt-2 max-w-md rounded-2xl border border-white/12 bg-obsidian/95 p-5 text-center shadow-2xl backdrop-blur-xl xl:hidden">
          <div className="flex flex-col items-center gap-2">
            {allLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`w-full rounded-lg py-2.5 text-sm font-semibold tracking-[0.14em] uppercase ${
                  isLinkActive(item.href)
                    ? "bg-signal/15 text-signal"
                    : "text-silver hover:bg-white/5"
                }`}
              >
                {item.label}
              </Link>
            ))}
            {IS_PANEL_ENABLED && (
              <Link
                href={user ? dashboardPath : "/minha-conta"}
                onClick={() => setOpen(false)}
                className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-signal py-2.5 text-sm font-bold tracking-wider text-obsidian uppercase"
              >
                <UserCircle2 className="h-4 w-4" />
                {accountLabel}
              </Link>
            )}
          </div>
          <LanguageCurrencySwitcher variant="mobile" />
        </div>
      )}
    </header>
  );
}
