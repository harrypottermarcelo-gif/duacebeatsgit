"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Database, Layers, Shield, Sparkles } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CURATED_LOGOS } from "@/data/duace";
import { useAppPreferences } from "@/lib/i18n";

const COLOR_TOKENS = [
  {
    name: "Stage Obsidian",
    token: "--color-obsidian",
    hex: "#0E0E0D",
    source: "Silhueta LED (C0074T01) & Smoking",
    darkText: false,
  },
  {
    name: "Studio Graphite",
    token: "--color-graphite",
    hex: "#171716",
    source: "Fundo logo-duace2025-bg",
    darkText: false,
  },
  {
    name: "Marble Alabaster",
    token: "--color-alabaster",
    hex: "#F2EEE6",
    source: "Escadaria de mármore (IMG_9795)",
    darkText: true,
  },
  {
    name: "Warm Travertine",
    token: "--color-travertine",
    hex: "#E5DFD3",
    source: "Pilastras arquitetônicas & vitrais",
    darkText: true,
  },
  {
    name: "Signal Orange",
    token: "--color-signal",
    hex: "#FF6B00",
    source: "Barras & ponto do logo-duace2025",
    darkText: true,
  },
  {
    name: "Champagne Bronze",
    token: "--color-bronze",
    hex: "#B88B4A",
    source: "Relógio / anel / luz dourada editorial",
    darkText: true,
  },
];

const SCHEMA_DOMAINS = [
  { name: "Identity & OAuth", tables: "User, Session, OAuthConnection, AuditLog" },
  { name: "Brand CMS & EPK", tables: "ArtistProfile, PortfolioItem, PressAsset, ContactInquiry" },
  { name: "Beats & Licensing", tables: "Beat, BeatFile, LicenseTier, BeatLicensePrice, GeneratedContract" },
  { name: "Audio Plugins", tables: "Plugin, PluginVersion, PluginLicense, PluginActivation" },
  { name: "Services & Bookings", tables: "ServicePackage, ServiceOrder, ServiceOrderFile, AvailabilityRule, Booking" },
  { name: "Commerce & Entitlements", tables: "Order, OrderItem, Payment, Entitlement, DownloadLog" },
  { name: "AI Beat Manager & Ledger", tables: "BeatJob, BeatJobStep, BeatAudioAnalysis, BeatNameCandidate, BeatVisualAsset, BeatContentPackage, PublicationJob, AiUsageLedger, AiBudgetSetting" },
];

export default function DesignSystemPage() {
  const { locale } = useAppPreferences();

  return (
    <div className="min-h-screen bg-obsidian text-silver">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 pb-24 pt-28 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 font-mono text-xs tracking-wider text-muted-dark uppercase transition-colors hover:text-signal"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {locale === "pt" ? "Voltar ao Protótipo" : "Back to Prototype"}
        </Link>

        <div className="mt-6 border-b border-white/10 pb-10">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.22em] text-signal uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            DUACE DESIGN SYSTEM — PHASE 02
          </div>
          <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-alabaster sm:text-6xl">
            Architectural Editorial × Sonic Hardware
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-dark">
            {locale === "pt"
              ? "Sistema visual autoral construído a partir das fotografias oficiais e logotipos 2025/2026 do DUACE — combinando superfícies claras em Alabastro com precisão técnica em Grafite, Laranja Sinal e Bronze Champanhe."
              : "Bespoke visual system derived directly from DUACE's official photography and 2025/2026 brand marks — pairing light Marble Alabaster editorial surfaces with Studio Graphite, Signal Orange, and Champagne Bronze hardware precision."}
          </p>
        </div>

        {/* 1. Logo System */}
        <section className="mt-14">
          <div className="flex items-center gap-2 font-mono text-xs tracking-[0.2em] text-signal uppercase">
            <Layers className="h-4 w-4" />
            01 // {locale === "pt" ? "Hierarquia Oficial de Logotipos" : "Official Logo Hierarchy"}
          </div>
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-graphite p-8">
              <div className="font-mono text-[10px] tracking-widest text-muted-dark uppercase">
                WORDMARK PRINCIPAL (JAN/2026) — SUPERFÍCIE ESCURA
              </div>
              <div className="my-10 flex items-center justify-center">
                <Image
                  src={CURATED_LOGOS.wordmarkLight}
                  alt="DUACE 2026 Light Wordmark"
                  width={340}
                  height={61}
                  className="h-12 w-auto object-contain"
                />
              </div>
              <p className="text-xs text-muted-dark">
                Uso: Header, Hero, Contratos PDF, Press Kit e assinaturas institucionais.
              </p>
            </div>

            <div className="rounded-2xl border border-hairline-light bg-alabaster p-8 text-carbon">
              <div className="font-mono text-[10px] tracking-widest text-muted-light uppercase">
                WORDMARK PRINCIPAL (JAN/2026) — SUPERFÍCIE ALABASTRO
              </div>
              <div className="my-10 flex items-center justify-center">
                <Image
                  src={CURATED_LOGOS.wordmarkDark}
                  alt="DUACE 2026 Dark Wordmark"
                  width={340}
                  height={61}
                  className="h-12 w-auto object-contain"
                />
              </div>
              <p className="text-xs text-muted-light">
                Uso: Seções editoriais claras, EPK impresso/PDF e documentos oficiais.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-graphite p-8">
              <div className="font-mono text-[10px] tracking-widest text-muted-dark uppercase">
                EMBLEMA / STAMP (SET/2025) — FUNDO ESCURO
              </div>
              <div className="my-10 flex items-center justify-center">
                <Image
                  src={CURATED_LOGOS.emblemLight}
                  alt="DUACE 2025 Light Emblem"
                  width={320}
                  height={76}
                  className="h-14 w-auto object-contain"
                />
              </div>
              <p className="text-xs text-muted-dark">
                Uso: Capas geradas no AI Cover Generator, visualizers 16:9, Reels 9:16 e plugins.
              </p>
            </div>

            <div className="rounded-2xl border border-hairline-light bg-alabaster p-8 text-carbon">
              <div className="font-mono text-[10px] tracking-widest text-muted-light uppercase">
                EMBLEMA / STAMP (SET/2025) — FUNDO CLARO
              </div>
              <div className="my-10 flex items-center justify-center">
                <Image
                  src={CURATED_LOGOS.emblemDark}
                  alt="DUACE 2025 Dark Emblem"
                  width={320}
                  height={76}
                  className="h-14 w-auto object-contain"
                />
              </div>
              <p className="text-xs text-muted-light">
                Uso: Selos de licenciamento, capas minimalistas claras e merchandising.
              </p>
            </div>
          </div>
        </section>

        {/* 2. Color Tokens */}
        <section className="mt-16">
          <div className="font-mono text-xs tracking-[0.2em] text-signal uppercase">
            02 // {locale === "pt" ? "Paleta Dual-Surface (Tokens CSS)" : "Dual-Surface Palette (CSS Tokens)"}
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {COLOR_TOKENS.map((c) => (
              <div
                key={c.token}
                className="overflow-hidden rounded-xl border border-white/10 bg-graphite"
              >
                <div
                  className="flex h-28 items-end justify-between p-4"
                  style={{ backgroundColor: c.hex }}
                >
                  <span
                    className={`font-display text-lg font-bold ${
                      c.darkText ? "text-carbon" : "text-alabaster"
                    }`}
                  >
                    {c.name}
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 font-mono text-xs ${
                      c.darkText
                        ? "bg-carbon/15 text-carbon"
                        : "bg-white/15 text-alabaster"
                    }`}
                  >
                    {c.hex}
                  </span>
                </div>
                <div className="p-4">
                  <div className="font-mono text-xs text-signal">{c.token}</div>
                  <div className="mt-1 text-xs text-muted-dark">{c.source}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Typography */}
        <section className="mt-16">
          <div className="font-mono text-xs tracking-[0.2em] text-signal uppercase">
            03 // {locale === "pt" ? "Sistema Tipográfico" : "Typography System"}
          </div>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-graphite p-6">
              <div className="font-mono text-[10px] tracking-widest text-muted-dark uppercase">
                DISPLAY // SYNE
              </div>
              <div className="mt-4 font-display text-4xl font-bold leading-none text-alabaster">
                SONIC ARCHITECTURE
              </div>
              <p className="mt-4 text-xs text-muted-dark">
                Títulos editoriais, Hero e manchetes de alto impacto.
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-graphite p-6">
              <div className="font-mono text-[10px] tracking-widest text-muted-dark uppercase">
                UI &amp; EDITORIAL // INTER
              </div>
              <div className="mt-4 font-sans text-xl font-medium leading-snug text-alabaster">
                Clareza absoluta para leitura longa, biografia, loja e checkout internacional.
              </div>
              <p className="mt-4 text-xs text-muted-dark">
                Corpo de texto, formulários, cards e painéis administrativos.
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-graphite p-6">
              <div className="font-mono text-[10px] tracking-widest text-muted-dark uppercase">
                AUDIO METADATA // JETBRAINS MONO
              </div>
              <div className="mt-4 font-mono text-lg text-signal">
                132 BPM • F# MIN • -8.9 LUFS • 24-BIT WAV
              </div>
              <p className="mt-4 text-xs text-muted-dark">
                Telemetria de áudio, códigos de licença, preços e estados do AI Beat Manager.
              </p>
            </div>
          </div>
        </section>

        {/* 4. Prisma PostgreSQL Architecture Map */}
        <section className="mt-16">
          <div className="flex items-center gap-2 font-mono text-xs tracking-[0.2em] text-signal uppercase">
            <Database className="h-4 w-4" />
            04 // {locale === "pt" ? "Arquitetura do Banco (prisma/schema.prisma — 29 Modelos)" : "Database Architecture (prisma/schema.prisma — 29 Models)"}
          </div>
          <div className="mt-6 grid gap-3 md:grid-cols-2">
            {SCHEMA_DOMAINS.map((domain) => (
              <div
                key={domain.name}
                className="flex items-start gap-3 rounded-xl border border-white/10 bg-graphite p-5"
              >
                <Shield className="mt-0.5 h-4 w-4 shrink-0 text-bronze-soft" />
                <div>
                  <h3 className="font-display text-base font-bold text-alabaster">
                    {domain.name}
                  </h3>
                  <p className="mt-1 font-mono text-xs leading-relaxed text-muted-dark">
                    {domain.tables}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

