"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Disc3,
  ExternalLink,
  Film,
  Newspaper,
  Play,
  X,
  ArrowUpRight,
  Camera,
} from "lucide-react";
import {
  DUACE_BRAND,
  MAIN_SHOWS,
  PRESS_PHOTOS_ARCHIVE,
  VERIFIED_DISCOGRAPHY,
  VERIFIED_PRESS,
} from "@/data/duace";
import { MajorReleasesShowcase } from "@/components/MajorReleasesShowcase";
import { useAppPreferences } from "@/lib/i18n";

export function PortfolioView() {
  const { locale } = useAppPreferences();
  const [lightboxSrc, setLightboxSrc] = useState<{ src: string; title: string } | null>(
    null
  );

  return (
    <div className="pt-16">
      {/* Portfolio Header */}
      <section className="relative overflow-hidden bg-obsidian pb-12 pt-20 text-silver">
        <div className="bg-led-matrix absolute inset-0 opacity-30" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.22em] text-signal uppercase">
            <Disc3 className="h-3.5 w-3.5" />
            <span>PORTFOLIO // DUACE ARCHIVE</span>
          </div>
          <h1 className="mt-4 max-w-4xl font-display text-4xl font-bold leading-[1.03] tracking-tight text-alabaster sm:text-6xl">
            {locale === "pt"
              ? "Produções, lançamentos, grandes palcos & cinema."
              : "Productions, releases, major festival stages & cinema."}
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-dark sm:text-lg">
            {locale === "pt"
              ? "Catálogo verificado de lançamentos com grandes nomes da música nacional e internacional, apresentações ao vivo para até 80 mil pessoas e presença na imprensa."
              : "Verified catalog of major national & international collaborations, live shows for up to 80,000 attendees, and press highlights."}
          </p>
        </div>
      </section>

      {/* Featured Releases with Covers & Verified YouTube Links */}
      <MajorReleasesShowcase />

      {/* Complete Discography + Main Shows — Marble Alabaster */}
      <section className="bg-editorial-grid bg-alabaster py-24 text-carbon">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12">
            {/* Discography Complete Ledger */}
            <div className="lg:col-span-7">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-mono text-[11px] font-semibold tracking-[0.2em] text-signal uppercase">
                    02 // {locale === "pt" ? "Catálogo & Discografia" : "Catalog & Discography"}
                  </div>
                  <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-carbon">
                    {locale === "pt"
                      ? `Registro Completo (${VERIFIED_DISCOGRAPHY.length})`
                      : `Complete Index (${VERIFIED_DISCOGRAPHY.length})`}
                  </h2>
                </div>
                <a
                  href={DUACE_BRAND.appleMusicUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-md border border-hairline-light bg-travertine px-3 py-2 font-mono text-[11px] text-carbon hover:border-carbon"
                >
                  Apple Music <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>

              <div className="mt-6 divide-y divide-hairline-light border-y border-hairline-light">
                {VERIFIED_DISCOGRAPHY.map((item) => (
                  <div
                    key={`${item.title}-${item.year}`}
                    className="flex flex-wrap items-center justify-between gap-2 py-3.5"
                  >
                    <div>
                      <span className="font-medium text-carbon">{item.title}</span>
                      {(item.notePt || item.noteEn) && (
                        <span className="ml-2 font-mono text-[11px] text-muted-light">
                          — {locale === "pt" ? item.notePt : item.noteEn}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 font-mono text-[11px]">
                      <span className="rounded bg-travertine px-2 py-0.5 text-muted-light">
                        {item.type}
                      </span>
                      <span className="font-semibold text-carbon">{item.year}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Main Shows + Cinema + Press */}
            <div className="lg:col-span-5">
              <div className="font-mono text-[11px] font-semibold tracking-[0.2em] text-signal uppercase">
                03 // {locale === "pt" ? "Grandes Palcos & Eventos" : "Main Stages & Events"}
              </div>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-carbon">
                {locale === "pt" ? "320k+ de público somado." : "320k+ combined crowd."}
              </h2>

              <div className="mt-6 space-y-3">
                {MAIN_SHOWS.map((show) => (
                  <div
                    key={show.name}
                    className="flex items-center justify-between rounded-xl border border-hairline-light bg-travertine px-5 py-4"
                  >
                    <div>
                      <div className="font-display text-lg font-bold text-carbon">
                        {show.name}
                      </div>
                      {show.year && (
                        <div className="font-mono text-[11px] text-muted-light">
                          {show.year}
                        </div>
                      )}
                    </div>
                    <span className="rounded bg-carbon px-3 py-1 font-mono text-xs font-semibold text-alabaster">
                      {show.crowd} {locale === "pt" ? "pessoas" : "people"}
                    </span>
                  </div>
                ))}
              </div>

              {/* Cinema */}
              <div className="mt-8 rounded-xl border border-hairline-light bg-carbon p-6 text-alabaster">
                <div className="flex items-center gap-2 font-mono text-[11px] text-bronze-soft uppercase">
                  <Film className="h-4 w-4" />
                  Cinema • Gramado &amp; Netflix
                </div>
                <h3 className="mt-2 font-display text-xl font-bold">
                  Noites Alienígenas (Alien Nights)
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-silver/75">
                  {locale === "pt"
                    ? "Longa vencedor de Melhor Filme no Festival de Cinema de Gramado, disponível no catálogo da Netflix Brasil."
                    : "Winner of Best Film at the Gramado Film Festival, streaming on Netflix."}
                </p>
              </div>

              {/* Press */}
              <div className="mt-8">
                <div className="flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.2em] text-muted-light uppercase">
                  <Newspaper className="h-3.5 w-3.5 text-signal" />
                  {locale === "pt" ? "Cobertura na Imprensa" : "Press Coverage"}
                </div>
                <div className="mt-3 space-y-2.5">
                  {VERIFIED_PRESS.map((pr) => (
                    <div
                      key={pr.outlet}
                      className="rounded-lg border border-hairline-light bg-travertine/70 p-3.5"
                    >
                      <div className="font-display text-xs font-bold text-carbon uppercase">
                        {pr.outlet}
                      </div>
                      <p className="mt-1 text-xs text-carbon/75">{pr.headline}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Stage & Editorial Photo Gallery — Stage Obsidian */}
      <section className="border-t border-white/10 bg-obsidian py-24 text-silver">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.22em] text-signal uppercase">
                <Camera className="h-3.5 w-3.5" />
                <span>04 // {locale === "pt" ? "Galeria Visual" : "Visual Gallery"}</span>
              </div>
              <h2 className="mt-2 font-display text-3xl font-bold text-alabaster sm:text-4xl">
                {locale === "pt" ? "Palcos, Estúdio & Editorial." : "Stages, Studio & Editorial."}
              </h2>
            </div>
            <Link
              href="/press-kit"
              className="inline-flex items-center gap-1.5 font-mono text-xs tracking-wider text-signal uppercase hover:underline"
            >
              {locale === "pt" ? "Baixar fotos em alta no Press Kit" : "Download high-res in Press Kit"}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PRESS_PHOTOS_ARCHIVE.slice(0, 8).map((photo) => (
              <button
                key={photo.id}
                type="button"
                onClick={() =>
                  setLightboxSrc({
                    src: photo.src,
                    title: locale === "pt" ? photo.titlePt : photo.titleEn,
                  })
                }
                className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-white/10 bg-graphite text-left"
              >
                <Image
                  src={photo.src}
                  alt={locale === "pt" ? photo.titlePt : photo.titleEn}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover object-top transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-obsidian/85 via-transparent to-transparent opacity-80" />
                <div className="absolute bottom-3 left-3 right-3">
                  <div className="font-mono text-[10px] text-signal uppercase">
                    {photo.resolution}
                  </div>
                  <div className="mt-0.5 truncate text-xs font-medium text-alabaster">
                    {locale === "pt" ? photo.titlePt : photo.titleEn}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Lightbox Modal */}
      {lightboxSrc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/92 p-4 backdrop-blur-md"
          onClick={() => setLightboxSrc(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-5xl overflow-hidden rounded-xl border border-white/15 bg-graphite"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <span className="font-mono text-xs text-alabaster">{lightboxSrc.title}</span>
              <button
                type="button"
                onClick={() => setLightboxSrc(null)}
                className="rounded p-1 text-muted-dark hover:bg-white/10 hover:text-alabaster"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="relative h-[75vh] w-[85vw] max-w-4xl">
              <Image
                src={lightboxSrc.src}
                alt={lightboxSrc.title}
                fill
                sizes="90vw"
                className="object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

