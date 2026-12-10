"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Check,
  Disc3,
  FileText,
  Pause,
  Play,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  ArrowUpRight,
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

const GENRES = [
  "ALL",
  "Phonk / Eletrônica",
  "Trap",
  "Funk Automotivo",
  "Afro / Urban",
  "Rap / Boom Bap",
] as const;

export function BeatsStoreView() {
  const { locale, currency, formatPrice } = useAppPreferences();
  const {
    licenseTiers,
    marketplaceProducts,
    currentBeat,
    isPlaying,
    currentTime,
    duration,
    togglePlay,
    seekTo,
    addBeatToCart,
    addDigitalProductToCart,
  } = useStore();

  const extraMarketplaceItems = useMemo(() => {
    const staticIds = new Set(STORE_BEATS_CATALOG.map((b) => b.id));
    return marketplaceProducts.filter((p) => p.type !== "PLUGIN" && !staticIds.has(p.id));
  }, [marketplaceProducts]);

  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState<string>("ALL");
  const [selectedLicenseModalBeat, setSelectedLicenseModalBeat] = useState<StoreBeat | null>(null);
  const [modalTier, setModalTier] = useState<LicenseCode>("PREMIUM");

  const filteredBeats = useMemo(() => {
    const q = query.trim().toLowerCase();
    return STORE_BEATS_CATALOG.filter((b) => {
      if (genre !== "ALL" && b.genre !== genre) return false;
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.genre.toLowerCase().includes(q) ||
        b.subgenre.toLowerCase().includes(q) ||
        b.musicalKey.toLowerCase().includes(q) ||
        String(b.bpm).includes(q) ||
        b.moods.some((m) => m.toLowerCase().includes(q)) ||
        b.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [query, genre]);

  return (
    <div className="pt-16">
      {/* Header — Stage Obsidian */}
      <section className="relative overflow-hidden bg-obsidian pb-12 pt-20 text-silver">
        <div className="bg-led-matrix absolute inset-0 opacity-30" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.22em] text-signal uppercase">
                <Disc3 className="h-3.5 w-3.5" />
                <span>DUACE MUSIC STORE // BEATS CATALOG</span>
              </div>
              <h1 className="mt-4 font-display text-4xl font-bold leading-[1.03] tracking-tight text-alabaster sm:text-6xl">
                {locale === "pt"
                  ? "Instrumentais prontos para lançamento global."
                  : "Release-ready instrumentals engineered for impact."}
              </h1>
              <p className="mt-4 max-w-2xl text-base text-muted-dark">
                {locale === "pt"
                  ? "Licenciamento transparente em BRL e USD com contrato PDF personalizado e entrega segura pós-pagamento. Clique no play para testar o player global persistente."
                  : "Transparent licensing in BRL & USD with custom PDF contracts and instant post-payment delivery. Hit play to test the global persistent player."}
              </p>
            </div>
            <Link
              href="/plugins"
              className="inline-flex items-center gap-2 self-start rounded-md border border-bronze/40 bg-bronze/10 px-4 py-2.5 font-mono text-xs tracking-wider text-bronze-soft uppercase hover:border-bronze lg:self-auto"
            >
              {locale === "pt" ? "Ver Loja de Plugins" : "Browse Audio Plugins"}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Search & Genre Filter Console */}
          <div className="hardware-panel mt-10 rounded-2xl p-4 sm:p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-dark" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    locale === "pt"
                      ? "Buscar por nome, BPM (ex: 132), tonalidade, gênero ou mood..."
                      : "Search by title, BPM (e.g. 132), key, genre, or mood..."
                  }
                  className="w-full rounded-lg border border-white/12 bg-obsidian py-2.5 pl-10 pr-4 text-sm text-alabaster outline-none placeholder:text-muted-dark focus:border-signal"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <SlidersHorizontal className="mr-1 hidden h-4 w-4 text-muted-dark sm:block" />
                {GENRES.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGenre(g)}
                    className={`rounded-md border px-3 py-1.5 font-mono text-[11px] uppercase transition-colors ${
                      genre === g
                        ? "border-signal bg-signal text-obsidian font-semibold"
                        : "border-white/12 bg-obsidian/70 text-silver/80 hover:border-white/30"
                    }`}
                  >
                    {g === "ALL" ? (locale === "pt" ? "Todos" : "All") : g}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Beats Hardware Deck List — Stage Obsidian */}
      <section className="bg-obsidian pb-20 text-silver">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-4 flex items-center justify-between font-mono text-[11px] text-muted-dark">
            <span>
              {filteredBeats.length}{" "}
              {locale === "pt" ? "instrumentais no catálogo" : "beats in catalog"}
            </span>
            <span className="text-bronze-soft">
              {locale === "pt"
                ? "Áudio: Motor Synth Tempo Preview (substituído automaticamente no upload WAV na Fase 7)"
                : "Audio: Synth Tempo Preview Engine (auto-swaps to watermarked MP3 on Phase 7 WAV upload)"}
            </span>
          </div>

          <div className="space-y-3">
            {filteredBeats.map((beat) => {
              const active = currentBeat?.id === beat.id;
              const playingThis = active && isPlaying;
              const progressPct =
                active && duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
              const basicPrice = getBeatPriceForTier(beat, "BASIC", licenseTiers);

              return (
                <div
                  key={beat.id}
                  className={`rounded-2xl border p-4 transition-all sm:p-5 ${
                    active
                      ? "border-signal/60 bg-graphite shadow-[0_0_0_1px_rgba(255,107,0,0.25)]"
                      : "border-white/10 bg-graphite/60 hover:border-white/25"
                  }`}
                >
                  <div className="grid items-center gap-4 lg:grid-cols-12">
                    {/* Play + Cover + Info */}
                    <div className="flex items-center gap-4 lg:col-span-4">
                      <button
                        type="button"
                        onClick={() => togglePlay(beat)}
                        className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border transition-transform hover:scale-105 ${
                          active ? "border-signal" : "border-white/15"
                        }`}
                        aria-label={`Play ${beat.title}`}
                      >
                        <Image
                          src={beat.cover}
                          alt={beat.title}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-obsidian/55">
                          {playingThis ? (
                            <Pause className="h-5 w-5 fill-current text-signal" />
                          ) : (
                            <Play className="ml-0.5 h-5 w-5 fill-current text-alabaster" />
                          )}
                        </div>
                      </button>

                      <div className="min-w-0">
                        <Link
                          href={`/beats/${beat.slug}`}
                          className="block truncate font-display text-lg font-bold text-alabaster transition-colors hover:text-signal"
                        >
                          {beat.title}
                        </Link>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-dark">
                          <span className="text-signal">{beat.bpm} BPM</span>
                          <span>•</span>
                          <span>
                            {beat.musicalKey} {beat.scale}
                          </span>
                          <span>•</span>
                          <span>{formatDuration(beat.durationSec)}</span>
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          <span className="rounded bg-obsidian px-2 py-0.5 font-mono text-[10px] text-silver/80">
                            {beat.genre}
                          </span>
                          {beat.moods.slice(0, 2).map((m) => (
                            <span
                              key={m}
                              className="rounded border border-white/10 px-2 py-0.5 font-mono text-[10px] text-muted-dark"
                            >
                              {m}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Interactive Seekable Waveform */}
                    <div className="lg:col-span-5">
                      <div className="flex h-12 items-end gap-[3px] rounded-xl border border-white/8 bg-obsidian/70 px-3 py-2">
                        {beat.waveform.map((h, i) => {
                          const barPct = ((i + 1) / beat.waveform.length) * 100;
                          const passed = active && barPct <= progressPct;
                          return (
                            <button
                              key={i}
                              type="button"
                              onClick={() => {
                                if (!active) togglePlay(beat);
                                seekTo((i / beat.waveform.length) * beat.durationSec);
                              }}
                              className="flex h-full flex-1 items-end"
                              aria-label={`Seek ${beat.title} to ${Math.round(barPct)}%`}
                            >
                              <span
                                style={{ height: `${h}%` }}
                                className={`w-full rounded-full transition-colors ${
                                  passed
                                    ? "bg-signal"
                                    : active
                                      ? "bg-alabaster/45 hover:bg-signal/70"
                                      : "bg-white/20 hover:bg-white/45"
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-2 lg:col-span-3 lg:justify-end">
                      <Link
                        href={`/beats/${beat.slug}`}
                        className="rounded-md border border-white/12 bg-obsidian px-3 py-2 font-mono text-[11px] text-silver hover:border-white/30 hover:text-alabaster"
                      >
                        {locale === "pt" ? "Detalhes" : "Details"}
                      </Link>
                      <button
                        type="button"
                        disabled={beat.isExclusiveSold}
                        onClick={() => {
                          setSelectedLicenseModalBeat(beat);
                          setModalTier("PREMIUM");
                        }}
                        className="inline-flex items-center gap-2 rounded-md bg-signal px-4 py-2 font-mono text-xs font-semibold text-obsidian transition-colors hover:bg-signal-hover disabled:opacity-45"
                      >
                        <ShoppingBag className="h-3.5 w-3.5" />
                        {beat.isExclusiveSold
                          ? locale === "pt"
                            ? "Exclusivo Vendido"
                            : "Exclusive Sold"
                          : `${formatPrice(basicPrice.brl, basicPrice.usd)}+`}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {/* Extra Digital Products Published via DUACE Super Admin Marketplace (Sound Kits, Sample Packs, Presets, New Beats) */}
          {extraMarketplaceItems.length > 0 && (
            <div className="mt-12 border-t border-white/10 pt-10">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <div className="font-mono text-[10px] font-semibold tracking-[0.2em] text-signal uppercase">
                    DUACE MARKETPLACE // {locale === "pt" ? "NOVIDADES PUBLICADAS" : "NEW RELEASES"}
                  </div>
                  <h2 className="mt-1 font-display text-2xl font-bold text-alabaster">
                    {locale === "pt"
                      ? "Sound Kits, Presets, Sample Packs & Novos Instrumentais"
                      : "Sound Kits, Presets, Sample Packs & New Instrumentals"}
                  </h2>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {extraMarketplaceItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between rounded-2xl border border-white/10 bg-graphite p-5 transition-colors hover:border-signal/50"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase">
                        <span className="rounded bg-signal/15 px-2 py-0.5 text-signal">
                          {item.type.replace("_", " ")}
                        </span>
                        <span className="text-muted-dark">{item.category}</span>
                      </div>
                      <h3 className="mt-3 font-display text-xl font-bold text-alabaster">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-muted-dark">
                        {locale === "pt" ? item.descriptionPt : item.descriptionEn}
                      </p>
                      {(item.bpm || item.musicalKey) && (
                        <div className="mt-3 font-mono text-[11px] text-bronze-soft">
                          {item.bpm ? `${item.bpm} BPM` : ""}{" "}
                          {item.musicalKey ? `• ${item.musicalKey}` : ""}
                        </div>
                      )}
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
                      <span className="font-mono text-lg font-bold text-alabaster">
                        {formatPrice(item.promoPriceBrl ?? item.priceBrl, item.promoPriceUsd ?? item.priceUsd)}
                      </span>
                      <button
                        type="button"
                        onClick={() => addDigitalProductToCart(item)}
                        className="inline-flex items-center gap-1.5 rounded-md bg-signal px-3.5 py-2 font-mono text-[11px] font-semibold text-obsidian uppercase hover:bg-signal-hover"
                      >
                        <ShoppingBag className="h-3.5 w-3.5" />
                        {locale === "pt" ? "Comprar" : "Buy"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* License Tiers Comparison — Marble Alabaster */}
      <section className="bg-editorial-grid border-t border-hairline-light bg-alabaster py-20 text-carbon">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="font-mono text-[11px] font-semibold tracking-[0.2em] text-signal uppercase">
                LICENSING MATRIX // BRL &amp; USD
              </div>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-carbon sm:text-4xl">
                {locale === "pt"
                  ? "Licenças transparentes + Contrato PDF automático."
                  : "Transparent licensing + Instant PDF agreements."}
              </h2>
            </div>
            <span className="font-mono text-xs text-muted-light">
              {locale === "pt"
                ? `Moeda ativa: ${currency} • Configurável no painel Admin`
                : `Active currency: ${currency} • Configurable in Admin`}
            </span>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {licenseTiers.map((tier) => (
              <div
                key={tier.code}
                className={`flex flex-col justify-between rounded-2xl border p-6 ${
                  tier.recommended
                    ? "border-signal bg-carbon text-alabaster shadow-xl"
                    : "border-hairline-light bg-travertine text-carbon"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-semibold tracking-[0.18em] text-signal uppercase">
                      {tier.code}
                    </span>
                    {tier.recommended && (
                      <span className="rounded bg-signal px-2 py-0.5 font-mono text-[9px] font-semibold text-obsidian uppercase">
                        {locale === "pt" ? "Recomendada" : "Recommended"}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 font-display text-xl font-bold">
                    {locale === "pt" ? tier.namePt : tier.nameEn}
                  </h3>
                  <div className="mt-3 font-mono text-3xl font-bold">
                    {formatPrice(tier.priceBrl, tier.priceUsd)}
                  </div>

                  <ul className="mt-5 space-y-2 text-xs">
                    {tier.formats.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-signal" />
                        <span>{f}</span>
                      </li>
                    ))}
                    <li className="border-t border-current/10 pt-2 opacity-80">
                      {locale === "pt" ? tier.streamLimitPt : tier.streamLimitEn}
                    </li>
                    <li className="opacity-80">
                      {locale === "pt" ? tier.salesLimitPt : tier.salesLimitEn}
                    </li>
                    <li className="opacity-80">
                      {locale === "pt" ? tier.musicVideoLimitPt : tier.musicVideoLimitEn}
                    </li>
                  </ul>
                </div>

                <a
                  href={`/api/contracts/preview?beatSlug=${STORE_BEATS_CATALOG[0].slug}&tier=${tier.code}&lang=${locale}&currency=${currency}`}
                  target="_blank"
                  rel="noreferrer"
                  className={`mt-6 inline-flex items-center justify-center gap-1.5 rounded-md border py-2.5 font-mono text-[11px] uppercase transition-colors ${
                    tier.recommended
                      ? "border-white/20 bg-white/5 text-alabaster hover:border-signal hover:text-signal"
                      : "border-carbon/20 bg-alabaster text-carbon hover:border-carbon"
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" />
                  {locale === "pt" ? "Ver Modelo de Contrato PDF" : "Preview Contract PDF"}
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Quick License Selection Modal */}
      {selectedLicenseModalBeat && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/85 p-4 backdrop-blur-md"
          onClick={() => setSelectedLicenseModalBeat(null)}
        >
          <div
            className="hardware-panel w-full max-w-2xl rounded-2xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <div className="font-mono text-[10px] tracking-[0.18em] text-signal uppercase">
                  {locale === "pt" ? "Escolher Licença" : "Select License"}
                </div>
                <h3 className="mt-1 font-display text-2xl font-bold text-alabaster">
                  {selectedLicenseModalBeat.title}
                </h3>
                <div className="font-mono text-xs text-muted-dark">
                  {selectedLicenseModalBeat.bpm} BPM • {selectedLicenseModalBeat.musicalKey}{" "}
                  {selectedLicenseModalBeat.scale}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLicenseModalBeat(null)}
                className="rounded border border-white/15 px-2.5 py-1 font-mono text-xs text-muted-dark hover:text-alabaster"
              >
                ESC
              </button>
            </div>

            <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
              {licenseTiers.map((tier) => {
                const pr = getBeatPriceForTier(selectedLicenseModalBeat, tier.code, licenseTiers);
                const selected = modalTier === tier.code;
                return (
                  <button
                    key={tier.code}
                    type="button"
                    onClick={() => setModalTier(tier.code)}
                    className={`rounded-xl border p-4 text-left transition-all ${
                      selected
                        ? "border-signal bg-obsidian shadow-[0_0_0_1px_rgba(255,107,0,0.45)]"
                        : "border-white/10 bg-obsidian/45 hover:border-white/25"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-base font-bold text-alabaster">
                        {locale === "pt" ? tier.namePt : tier.nameEn}
                      </span>
                      <span className="font-mono text-sm font-semibold text-signal">
                        {formatPrice(pr.brl, pr.usd)}
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-[10px] text-muted-dark">
                      {tier.formats.slice(0, 2).join(" • ")}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
              <a
                href={`/api/contracts/preview?beatSlug=${selectedLicenseModalBeat.slug}&tier=${modalTier}&lang=${locale}&currency=${currency}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 font-mono text-xs text-bronze-soft hover:underline"
              >
                <FileText className="h-3.5 w-3.5" />
                {locale === "pt" ? "Visualizar Contrato PDF" : "Preview License PDF"}
              </a>
              <button
                type="button"
                onClick={() => {
                  addBeatToCart(selectedLicenseModalBeat, modalTier);
                  setSelectedLicenseModalBeat(null);
                }}
                className="inline-flex items-center gap-2 rounded-md bg-signal px-5 py-2.5 font-mono text-xs font-semibold text-obsidian uppercase hover:bg-signal-hover"
              >
                <ShoppingBag className="h-4 w-4" />
                {locale === "pt" ? "Adicionar ao Carrinho" : "Add to Cart"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

