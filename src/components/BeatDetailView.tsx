"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  FileText,
  Pause,
  Play,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import {
  formatDuration,
  getBeatPriceForTier,
  LicenseCode,
  STORE_BEATS_CATALOG,
  StoreBeat,
} from "@/data/store";
import { useAppPreferences } from "@/lib/i18n";
import { useStore } from "@/lib/store-context";

export function BeatDetailView({ beat }: { beat: StoreBeat }) {
  const { locale, currency, formatPrice } = useAppPreferences();
  const {
    licenseTiers,
    currentBeat,
    isPlaying,
    currentTime,
    duration,
    togglePlay,
    seekTo,
    addBeatToCart,
  } = useStore();

  const [selectedTier, setSelectedTier] = useState<LicenseCode>("PREMIUM");
  const tier = licenseTiers.find((t) => t.code === selectedTier) ?? licenseTiers[0];
  const price = getBeatPriceForTier(beat, selectedTier, licenseTiers);

  const active = currentBeat?.id === beat.id;
  const playingThis = active && isPlaying;
  const progressPct = active && duration > 0 ? (currentTime / duration) * 100 : 0;

  const related = STORE_BEATS_CATALOG.filter((b) => b.id !== beat.id).slice(0, 3);

  return (
    <div className="bg-obsidian pb-28 pt-24 text-silver">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Link
          href="/beats"
          className="inline-flex items-center gap-2 font-mono text-xs tracking-wider text-muted-dark uppercase hover:text-signal"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {locale === "pt" ? "Voltar para Loja de Beats" : "Back to Beats Store"}
        </Link>

        {/* Main Beat Hardware Deck */}
        <div className="hardware-panel mt-6 rounded-2xl p-6 sm:p-8">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <div className="relative aspect-square overflow-hidden rounded-xl border border-white/15">
                <Image
                  src={beat.cover}
                  alt={beat.title}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 33vw"
                  className="object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-8">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase">
                <span className="rounded bg-signal/15 px-2.5 py-1 text-signal">
                  {beat.genre}
                </span>
                <span className="rounded border border-white/12 px-2.5 py-1 text-muted-dark">
                  {beat.subgenre}
                </span>
                <span className="rounded border border-bronze/35 px-2.5 py-1 text-bronze-soft">
                  {beat.previewAudioUrl ? "WATERMARKED MP3" : "SYNTH TEMPO PREVIEW"}
                </span>
              </div>

              <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-alabaster sm:text-5xl">
                {beat.title}
              </h1>

              <div className="mt-3 flex flex-wrap items-center gap-4 font-mono text-xs text-muted-dark">
                <span className="text-alabaster">{beat.bpm} BPM</span>
                <span>•</span>
                <span className="text-alabaster">
                  {beat.musicalKey} {beat.scale}
                </span>
                <span>•</span>
                <span>{formatDuration(beat.durationSec)}</span>
              </div>

              <p className="mt-5 text-sm leading-relaxed text-silver/80 sm:text-base">
                {locale === "pt" ? beat.descriptionPt : beat.descriptionEn}
              </p>

              {/* Big Interactive Waveform */}
              <div className="mt-6 rounded-xl border border-white/10 bg-obsidian p-4">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => togglePlay(beat)}
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-signal text-obsidian transition-transform hover:scale-105 hover:bg-signal-hover"
                    aria-label={playingThis ? "Pause" : "Play"}
                  >
                    {playingThis ? (
                      <Pause className="h-6 w-6 fill-current" />
                    ) : (
                      <Play className="ml-0.5 h-6 w-6 fill-current" />
                    )}
                  </button>

                  <div className="flex h-16 flex-1 items-end gap-[4px]">
                    {beat.waveform.map((h, i) => {
                      const pct = ((i + 1) / beat.waveform.length) * 100;
                      const passed = active && pct <= progressPct;
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => {
                            if (!active) togglePlay(beat);
                            seekTo((i / beat.waveform.length) * beat.durationSec);
                          }}
                          className="flex h-full flex-1 items-end"
                        >
                          <span
                            style={{ height: `${h}%` }}
                            className={`w-full rounded-full transition-colors ${
                              passed ? "bg-signal" : "bg-white/25 hover:bg-signal/65"
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="mt-2.5 flex justify-between font-mono text-[10px] text-muted-dark">
                  <span>{formatDuration(active ? currentTime : 0)}</span>
                  <span>{formatDuration(beat.durationSec)}</span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {beat.tags.map((t) => (
                  <span
                    key={t}
                    className="rounded border border-white/8 bg-obsidian/70 px-2.5 py-1 font-mono text-[10px] text-muted-dark"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* License Selector & PDF Contract Preview */}
        <div className="mt-10 grid gap-8 lg:grid-cols-12">
          <div className="grid gap-3 sm:grid-cols-2 lg:col-span-7">
            {licenseTiers.map((item) => {
              const p = getBeatPriceForTier(beat, item.code, licenseTiers);
              const isSelected = item.code === selectedTier;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setSelectedTier(item.code)}
                  className={`rounded-xl border p-5 text-left transition-all ${
                    isSelected
                      ? "border-signal bg-graphite shadow-[0_0_0_1px_rgba(255,107,0,0.45)]"
                      : "border-white/10 bg-graphite/50 hover:border-white/25"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] text-signal uppercase">
                      {item.code}
                    </span>
                    <span className="font-mono text-lg font-bold text-alabaster">
                      {formatPrice(p.brl, p.usd)}
                    </span>
                  </div>
                  <div className="mt-1 font-display text-lg font-bold text-alabaster">
                    {locale === "pt" ? item.namePt : item.nameEn}
                  </div>
                  <div className="mt-2 text-xs text-muted-dark">
                    {locale === "pt" ? item.streamLimitPt : item.streamLimitEn}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Licensing Summary + Add to Cart + Live PDF Contract */}
          <div className="rounded-2xl border border-white/12 bg-graphite p-6 lg:col-span-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <div className="font-mono text-[10px] tracking-[0.18em] text-signal uppercase">
                  {locale === "pt" ? "Licença Selecionada" : "Selected License"}
                </div>
                <div className="mt-1 font-display text-2xl font-bold text-alabaster">
                  {locale === "pt" ? tier.namePt : tier.nameEn}
                </div>
              </div>
              <div className="font-mono text-2xl font-bold text-signal">
                {formatPrice(price.brl, price.usd)}
              </div>
            </div>

            <ul className="mt-5 space-y-2 text-xs text-silver/85">
              {tier.formats.map((f) => (
                <li key={f} className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-signal" />
                  <span>{f}</span>
                </li>
              ))}
              <li className="border-t border-white/10 pt-2.5 text-muted-dark">
                Streams: {locale === "pt" ? tier.streamLimitPt : tier.streamLimitEn}
              </li>
              <li className="text-muted-dark">
                {locale === "pt" ? "Vendas" : "Sales"}:{" "}
                {locale === "pt" ? tier.salesLimitPt : tier.salesLimitEn}
              </li>
              <li className="text-muted-dark">
                {locale === "pt" ? "Videoclipes" : "Music Videos"}:{" "}
                {locale === "pt" ? tier.musicVideoLimitPt : tier.musicVideoLimitEn}
              </li>
            </ul>

            <div className="mt-6 space-y-3">
              <button
                type="button"
                disabled={beat.isExclusiveSold}
                onClick={() => addBeatToCart(beat, selectedTier)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-signal py-3.5 font-mono text-xs font-semibold tracking-wider text-obsidian uppercase transition-colors hover:bg-signal-hover disabled:opacity-45"
              >
                <ShoppingBag className="h-4 w-4" />
                {locale === "pt" ? "Adicionar ao Carrinho" : "Add License to Cart"}
              </button>

              <a
                href={`/api/contracts/preview?beatSlug=${beat.slug}&tier=${selectedTier}&lang=${locale}&currency=${currency}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-white/15 bg-obsidian py-3 font-mono text-xs text-alabaster uppercase transition-colors hover:border-bronze hover:text-bronze-soft"
              >
                <FileText className="h-4 w-4" />
                {locale === "pt" ? "Visualizar Contrato desta Licença (PDF)" : "Preview License Contract (PDF)"}
              </a>
            </div>

            <div className="mt-4 flex items-start gap-2 text-[11px] text-muted-dark">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-bronze-soft" />
              <span>
                {locale === "pt"
                  ? "Arquivos protegidos liberados exclusivamente via URL assinada após confirmação de pagamento via webhook."
                  : "Protected masters unlocked strictly via signed URLs after webhook payment confirmation."}
              </span>
            </div>
          </div>
        </div>

        {/* Related Beats */}
        <div className="mt-16 border-t border-white/10 pt-10">
          <h2 className="font-display text-2xl font-bold text-alabaster">
            {locale === "pt" ? "Outros Beats do Catálogo" : "More from the Catalog"}
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {related.map((r) => (
              <Link
                key={r.id}
                href={`/beats/${r.slug}`}
                className="flex items-center gap-4 rounded-xl border border-white/10 bg-graphite p-4 transition-colors hover:border-signal/60"
              >
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg">
                  <Image src={r.cover} alt={r.title} fill sizes="56px" className="object-cover" />
                </div>
                <div className="min-w-0">
                  <div className="truncate font-display text-base font-bold text-alabaster">
                    {r.title}
                  </div>
                  <div className="font-mono text-[11px] text-muted-dark">
                    {r.bpm} BPM • {r.musicalKey} {r.scale}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

