"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Globe } from "lucide-react";
import { Currency, Locale, useAppPreferences } from "@/lib/i18n";

function FlagBR({ className = "h-3.5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 16"
      className={`${className} shrink-0 rounded-[3px] shadow-xs ring-1 ring-white/15`}
      aria-hidden="true"
    >
      <rect width="24" height="16" fill="#009B3A" />
      <polygon points="12,2.2 21.2,8 12,13.8 2.8,8" fill="#FFDF00" />
      <circle cx="12" cy="8" r="3.4" fill="#002776" />
      <path
        d="M8.9 7.35c1.9-.65 4.35-.45 6.2.7"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="0.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function FlagUS({ className = "h-3.5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 16"
      className={`${className} shrink-0 rounded-[3px] shadow-xs ring-1 ring-white/15`}
      aria-hidden="true"
    >
      <rect width="24" height="16" fill="#B22234" />
      <rect y="1.45" width="24" height="1.45" fill="#FFFFFF" />
      <rect y="4.35" width="24" height="1.45" fill="#FFFFFF" />
      <rect y="7.25" width="24" height="1.45" fill="#FFFFFF" />
      <rect y="10.15" width="24" height="1.45" fill="#FFFFFF" />
      <rect y="13.05" width="24" height="1.45" fill="#FFFFFF" />
      <rect width="10.5" height="8.7" fill="#3C3B6E" />
      <g fill="#FFFFFF">
        <circle cx="2.2" cy="2.1" r="0.55" />
        <circle cx="5.2" cy="2.1" r="0.55" />
        <circle cx="8.2" cy="2.1" r="0.55" />
        <circle cx="3.7" cy="4.3" r="0.55" />
        <circle cx="6.7" cy="4.3" r="0.55" />
        <circle cx="2.2" cy="6.5" r="0.55" />
        <circle cx="5.2" cy="6.5" r="0.55" />
        <circle cx="8.2" cy="6.5" r="0.55" />
      </g>
    </svg>
  );
}

const LANGUAGE_OPTIONS: Array<{
  code: Locale;
  label: string;
  sublabelPt: string;
  sublabelEn: string;
  Flag: typeof FlagBR;
}> = [
  {
    code: "pt",
    label: "Português",
    sublabelPt: "Brasil • PT-BR",
    sublabelEn: "Brazil • PT-BR",
    Flag: FlagBR,
  },
  {
    code: "en",
    label: "English",
    sublabelPt: "Internacional • EN",
    sublabelEn: "Global • EN",
    Flag: FlagUS,
  },
];

const CURRENCY_OPTIONS: Array<{
  code: Currency;
  symbol: string;
  namePt: string;
  nameEn: string;
}> = [
  { code: "BRL", symbol: "R$", namePt: "Real (PIX)", nameEn: "BRL (PIX)" },
  { code: "USD", symbol: "$", namePt: "Dólar (Global)", nameEn: "USD (Global)" },
];

export function LanguageCurrencySwitcher({
  variant = "desktop",
}: {
  variant?: "desktop" | "mobile";
}) {
  const { locale, currency, setLocale, setCurrency } = useAppPreferences();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  if (variant === "mobile") {
    return (
      <div className="mt-4 space-y-3 border-t border-white/10 pt-4 text-left">
        <div>
          <p className="mb-2 flex items-center justify-center gap-1.5 font-mono text-[10px] tracking-[0.18em] text-silver/60 uppercase">
            <Globe className="h-3 w-3 text-signal" />
            {locale === "pt" ? "Idioma & Região" : "Language & Region"}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {LANGUAGE_OPTIONS.map(({ code, label, Flag }) => {
              const active = locale === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLocale(code)}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
                    active
                      ? "border-signal/50 bg-signal/15 text-alabaster shadow-[0_0_20px_-8px_rgba(255,107,0,0.65)]"
                      : "border-white/10 bg-graphite/70 text-silver hover:border-white/25 hover:text-alabaster"
                  }`}
                >
                  <Flag className="h-3.5 w-5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-graphite/70 p-1">
          {CURRENCY_OPTIONS.map((c) => {
            const active = currency === c.code;
            return (
              <button
                key={c.code}
                type="button"
                onClick={() => setCurrency(c.code)}
                className={`rounded-lg py-1.5 font-mono text-[11px] font-semibold transition-colors ${
                  active
                    ? "bg-signal text-obsidian shadow-sm"
                    : "text-silver hover:text-alabaster"
                }`}
              >
                {c.symbol} {c.code}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const ActiveFlag = locale === "pt" ? FlagBR : FlagUS;

  return (
    <div ref={containerRef} className="relative hidden sm:block">
      {/* Unified Premium Glass Pill Trigger */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={locale === "pt" ? "Alterar idioma e moeda" : "Change language and currency"}
        className={`group inline-flex h-9 shrink-0 items-center gap-2 rounded-full border px-2.5 transition-all duration-300 ${
          open
            ? "border-signal/60 bg-graphite text-alabaster shadow-[0_0_24px_-8px_rgba(255,107,0,0.75)]"
            : "border-white/14 bg-graphite/80 text-alabaster hover:border-white/30 hover:bg-graphite"
        }`}
      >
        <ActiveFlag className="h-3.5 w-5" />
        <span className="font-mono text-[11px] font-semibold tracking-wider text-alabaster">
          {locale.toUpperCase()}
        </span>
        <span className="h-3 w-px bg-white/15" aria-hidden="true" />
        <span className="font-mono text-[10px] font-bold tracking-wider text-signal">
          {currency}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-silver/70 transition-transform duration-300 group-hover:text-alabaster ${
            open ? "rotate-180 text-signal" : ""
          }`}
        />
      </button>

      {/* Studio Popover Panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="absolute right-0 mt-3 w-68 overflow-hidden rounded-2xl border border-white/15 bg-obsidian/96 p-3.5 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.9)] backdrop-blur-2xl"
          >
            {/* Subtle top glow accent */}
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-signal/70 to-transparent"
              aria-hidden="true"
            />

            {/* Header */}
            <div className="mb-3 flex items-center justify-between px-1">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-[0.18em] text-silver/70 uppercase">
                <Globe className="h-3.5 w-3.5 text-signal" />
                {locale === "pt" ? "Idioma" : "Language"}
              </span>
              <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[9px] tracking-wider text-silver/70 uppercase">
                DUACE OS
              </span>
            </div>

            {/* Language Cards */}
            <div className="space-y-1.5">
              {LANGUAGE_OPTIONS.map(({ code, label, sublabelPt, sublabelEn, Flag }) => {
                const active = locale === code;
                return (
                  <button
                    key={code}
                    type="button"
                    role="menuitemradio"
                    aria-checked={active}
                    onClick={() => {
                      setLocale(code);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-all duration-200 ${
                      active
                        ? "border-signal/45 bg-signal/12 text-alabaster shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                        : "border-transparent bg-white/[0.03] text-silver hover:border-white/12 hover:bg-white/[0.07] hover:text-alabaster"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Flag className="h-4 w-6" />
                      <div>
                        <p className="text-xs font-semibold leading-tight text-alabaster">
                          {label}
                        </p>
                        <p className="mt-0.5 font-mono text-[10px] text-silver/65">
                          {locale === "pt" ? sublabelPt : sublabelEn}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full transition-colors ${
                        active
                          ? "bg-signal text-obsidian"
                          : "border border-white/15 bg-transparent"
                      }`}
                    >
                      {active && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Divider */}
            <div className="my-3 h-px bg-white/10" />

            {/* Currency Segmented Control with Spring Pill */}
            <div>
              <p className="mb-2 px-1 font-mono text-[10px] font-semibold tracking-[0.18em] text-silver/70 uppercase">
                {locale === "pt" ? "Moeda da Loja" : "Store Currency"}
              </p>
              <div className="relative grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-graphite/90 p-1">
                {CURRENCY_OPTIONS.map((c) => {
                  const active = currency === c.code;
                  return (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => setCurrency(c.code)}
                      className={`relative z-10 flex flex-col items-center justify-center rounded-lg px-2 py-1.5 transition-colors ${
                        active ? "text-obsidian" : "text-silver hover:text-alabaster"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="duace-currency-active-pill"
                          transition={{ type: "spring", stiffness: 450, damping: 32 }}
                          className="absolute inset-0 -z-10 rounded-lg bg-signal shadow-[0_6px_18px_-6px_rgba(255,107,0,0.85)]"
                        />
                      )}
                      <span className="font-mono text-[11px] font-bold tracking-wider">
                        {c.symbol} {c.code}
                      </span>
                      <span
                        className={`text-[9px] font-medium ${
                          active ? "text-obsidian/80" : "text-silver/60"
                        }`}
                      >
                        {locale === "pt" ? c.namePt : c.nameEn}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

