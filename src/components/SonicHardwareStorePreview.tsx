"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Check,
  Cpu,
  Disc3,
  FileText,
  Lock,
  Play,
  Pause,
  Sliders,
  CalendarClock,
} from "lucide-react";
import { CURATED_LOGOS, CURATED_PHOTOS, LICENSE_TIERS_PROTOTYPE } from "@/data/duace";
import { KineticHeading } from "@/components/KineticHeading";
import { useAppPreferences } from "@/lib/i18n";

const WAVEFORM_BARS = [
  24, 38, 62, 48, 84, 72, 95, 64, 52, 78, 88, 44, 68, 92, 81, 56, 74, 60, 96, 86,
  54, 42, 76, 90, 66, 58, 82, 49, 71, 88, 63, 45, 79, 94, 70, 52, 64, 40, 56, 32,
];

export function SonicHardwareStorePreview() {
  const { locale, currency, formatPrice } = useAppPreferences();
  const [selectedTier, setSelectedTier] = useState<string>("PREMIUM");
  const [previewPlaying, setPreviewPlaying] = useState(false);

  const activeTier =
    LICENSE_TIERS_PROTOTYPE.find((t) => t.code === selectedTier) ??
    LICENSE_TIERS_PROTOTYPE[1];

  return (
    <section id="store" className="relative bg-obsidian py-24 text-silver">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Centered Section Header */}
        <KineticHeading
          eyebrow={
            locale === "pt"
              ? "03 // Superfície Sonic Hardware • Music Store"
              : "03 // Sonic Hardware Surface • Music Store"
          }
          title={
            locale === "pt"
              ? "Beats, Plugins & Serviços de Estúdio."
              : "Beats, Audio Plugins & Studio Services."
          }
          theme="dark"
        />
        <div className="mt-5 flex justify-center">
          <div className="inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-graphite px-4 py-2 font-mono text-[11px] text-muted-dark">
            <Lock className="h-3.5 w-3.5 text-signal" />
            <span>
              {locale === "pt"
                ? `Licenciamento transparente em ${currency} • Contratos PDF automáticos`
                : `Transparent licensing in ${currency} • Instant PDF contracts`}
            </span>
          </div>
        </div>

        {/* Interactive Hardware Deck Prototype */}
        <div className="mt-12 grid gap-8 lg:grid-cols-12">
          {/* Left: Hardware Player Blueprint */}
          <div className="hardware-panel flex flex-col justify-between rounded-2xl p-6 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-2 font-mono text-[11px] tracking-[0.16em] text-muted-dark uppercase">
                  <span className="h-2 w-2 rounded-full bg-signal" />
                  DECK 01 // INTERFACE PROTOTYPE
                </div>
                <Image
                  src={CURATED_LOGOS.emblemLight}
                  alt="DUACE 2025 Emblem"
                  width={92}
                  height={22}
                  className="h-4 w-auto object-contain opacity-85"
                />
              </div>

              <div className="mt-5 flex items-center gap-4">
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-white/15">
                  <Image
                    src={CURATED_PHOTOS.boothCyan}
                    alt="Beat Cover Prototype"
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                </div>
                <div>
                  <span className="rounded bg-signal/15 px-2 py-0.5 font-mono text-[10px] tracking-widest text-signal uppercase">
                    {locale === "pt" ? "Aguardando Upload Real" : "Awaiting Master Upload"}
                  </span>
                  <h3 className="mt-1.5 font-display text-xl font-bold text-alabaster">
                    DUACE — Beat Player Blueprint
                  </h3>
                  <div className="mt-1 flex flex-wrap gap-2 font-mono text-[11px] text-muted-dark">
                    <span>132 BPM</span>
                    <span>•</span>
                    <span>F# MIN</span>
                    <span>•</span>
                    <span>24-BIT WAV</span>
                  </div>
                </div>
              </div>

              {/* Reactive Hardware Waveform Display */}
              <div className="mt-6 rounded-xl border border-white/10 bg-obsidian p-4">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => setPreviewPlaying((p) => !p)}
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-signal text-obsidian transition-transform hover:scale-105 hover:bg-signal-hover"
                    aria-label={previewPlaying ? "Pause preview animation" : "Play preview animation"}
                  >
                    {previewPlaying ? (
                      <Pause className="h-5 w-5 fill-current" />
                    ) : (
                      <Play className="ml-0.5 h-5 w-5 fill-current" />
                    )}
                  </button>

                  <div className="flex h-14 flex-1 items-end gap-[3px]">
                    {WAVEFORM_BARS.map((height, idx) => {
                      const isActive = previewPlaying && idx < 22;
                      return (
                        <motion.span
                          key={idx}
                          animate={
                            previewPlaying
                              ? {
                                  height: [
                                    `${Math.max(18, height - 18)}%`,
                                    `${height}%`,
                                    `${Math.max(22, height - 10)}%`,
                                  ],
                                }
                              : { height: `${height}%` }
                          }
                          transition={
                            previewPlaying
                              ? {
                                  duration: 0.7 + (idx % 5) * 0.12,
                                  repeat: Infinity,
                                  repeatType: "reverse",
                                }
                              : { duration: 0.3 }
                          }
                          className={`flex-1 rounded-full transition-colors ${
                            isActive
                              ? "bg-signal"
                              : idx < 12
                                ? "bg-alabaster/75"
                                : "bg-white/20"
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between font-mono text-[10px] tracking-wider text-muted-dark uppercase">
                  <span>
                    {previewPlaying
                      ? locale === "pt"
                        ? "DEMO VISUAL DO PLAYER (SEM ÁUDIO FAKE)"
                        : "VISUAL PLAYER DEMO (NO FAKE AUDIO)"
                      : locale === "pt"
                        ? "PREVIEW COM MARCA D'ÁGUA • FASE 4"
                        : "WATERMARKED PREVIEW • PHASE 4"}
                  </span>
                  <span>03:14</span>
                </div>
              </div>
            </div>

            <div className="mt-6 rounded-lg border border-bronze/25 bg-bronze/8 p-4 text-xs leading-relaxed text-silver/85">
              <div className="flex items-center gap-2 font-mono text-[10px] font-semibold tracking-widest text-bronze-soft uppercase">
                <FileText className="h-3.5 w-3.5" />
                {locale === "pt"
                  ? "Proteção de Masters & Contrato PDF"
                  : "Master Protection & PDF Licensing"}
              </div>
              <p className="mt-1.5 text-silver/75">
                {locale === "pt"
                  ? "Arquivos WAV e Stems originais ficam em bucket privado (Cloudflare R2). Liberação somente após confirmação via webhook (Mercado Pago PIX/Cartão ou Stripe USD) com URL assinada temporária e contrato PDF personalizado."
                  : "Original WAVs and stems stay in a private Cloudflare R2 bucket. Unlocked strictly after signed webhook confirmation (Mercado Pago BRL / Stripe USD) via expiring signed URLs and custom PDF contracts."}
              </p>
            </div>
          </div>

          {/* Right: Configurable License Tier Matrix */}
          <div className="lg:col-span-7">
            <div className="grid gap-3 sm:grid-cols-2">
              {LICENSE_TIERS_PROTOTYPE.map((tier) => {
                const isSelected = tier.code === selectedTier;
                return (
                  <button
                    key={tier.code}
                    type="button"
                    onClick={() => setSelectedTier(tier.code)}
                    className={`rounded-xl border p-5 text-left transition-all ${
                      isSelected
                        ? "border-signal bg-graphite shadow-[0_0_0_1px_rgba(255,107,0,0.45)]"
                        : "border-white/10 bg-graphite/55 hover:border-white/25"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] tracking-[0.18em] text-signal uppercase">
                        {tier.code}
                      </span>
                      {tier.highlight && (
                        <span className="rounded bg-bronze/20 px-2 py-0.5 font-mono text-[9px] tracking-widest text-bronze-soft uppercase">
                          {locale === "pt" ? "Mais escolhida" : "Most popular"}
                        </span>
                      )}
                    </div>
                    <div className="mt-2 flex items-baseline justify-between gap-2">
                      <h4 className="font-display text-lg font-bold text-alabaster">
                        {locale === "pt" ? tier.namePt : tier.nameEn}
                      </h4>
                      <span className="font-mono text-xl font-semibold text-alabaster">
                        {formatPrice(tier.priceBrl, tier.priceUsd)}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-muted-dark">
                      {locale === "pt" ? tier.streamsPt : tier.streamsEn}
                    </p>
                    <ul className="mt-4 space-y-1.5">
                      {tier.formats.map((fmt) => (
                        <li
                          key={fmt}
                          className="flex items-center gap-2 font-mono text-[11px] text-silver/85"
                        >
                          <Check className="h-3.5 w-3.5 text-signal" />
                          {fmt}
                        </li>
                      ))}
                    </ul>
                  </button>
                );
              })}
            </div>

            {/* Selected License Architecture Summary */}
            <div className="mt-4 flex flex-col items-start justify-between gap-4 rounded-xl border border-white/10 bg-graphite px-5 py-4 sm:flex-row sm:items-center">
              <div>
                <div className="font-mono text-[10px] tracking-[0.18em] text-muted-dark uppercase">
                  {locale === "pt" ? "Licença Selecionada no Protótipo" : "Selected Prototype License"}
                </div>
                <div className="mt-1 text-sm font-semibold text-alabaster">
                  {locale === "pt" ? activeTier.namePt : activeTier.nameEn} —{" "}
                  <span className="font-mono text-signal">
                    {formatPrice(activeTier.priceBrl, activeTier.priceUsd)}
                  </span>
                </div>
              </div>
              <span className="rounded border border-white/15 bg-obsidian px-3 py-1.5 font-mono text-[11px] text-muted-dark">
                {currency === "BRL"
                  ? "Mercado Pago • PIX & Cartão (Fase 5)"
                  : "Stripe • Card / Apple Pay (Phase 5)"}
              </span>
            </div>
          </div>
        </div>

        {/* 3 Commercial Ecosystem Pillars */}
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          <Link
            href="/beats"
            className="group rounded-xl border border-white/10 bg-graphite/70 p-6 transition-colors hover:border-signal/60"
          >
            <Disc3 className="h-5 w-5 text-signal" />
            <h3 className="mt-4 font-display text-lg font-bold text-alabaster group-hover:text-signal">
              {locale === "pt" ? "Loja de Beats & Contratos →" : "Beat Store & Licensing →"}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-dark">
              {locale === "pt"
                ? "Filtros por BPM, tonalidade, gênero e mood; 4 níveis de licença editáveis e contrato PDF personalizado."
                : "Filter by BPM, key, genre & mood; 4 configurable license tiers and instant custom PDF agreements."}
            </p>
          </Link>
          <Link
            href="/plugins"
            className="group rounded-xl border border-white/10 bg-graphite/70 p-6 transition-colors hover:border-bronze/60"
          >
            <Cpu className="h-5 w-5 text-bronze-soft" />
            <h3 className="mt-4 font-display text-lg font-bold text-alabaster group-hover:text-bronze-soft">
              {locale === "pt" ? "Plugins de Áudio & Chaves →" : "Audio Plugins & Keys →"}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-dark">
              {locale === "pt"
                ? "Instaladores macOS/Windows versionados, chaves de ativação por dispositivo, changelog e downloads."
                : "Versioned macOS/Windows installers, device-bound activation keys, changelogs, and downloads."}
            </p>
          </Link>
          <div className="rounded-xl border border-white/10 bg-graphite/70 p-6">
            <div className="flex items-center gap-2 text-signal">
              <Sliders className="h-5 w-5" />
              <CalendarClock className="h-5 w-5 text-bronze-soft" />
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-alabaster">
              {locale === "pt"
                ? "Mix & Master, Estúdio & Mentorias"
                : "Mix & Master, Studio & Mentorship"}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-dark">
              {locale === "pt"
                ? "Comparador A/B de áudio, upload seguro de stems e calendário integrado ao Google Calendar (Fase 5)."
                : "Synced A/B audio comparison, secure stems upload, and Google Calendar booking (Phase 5)."}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

