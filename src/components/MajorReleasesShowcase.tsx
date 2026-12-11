"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { Play, ExternalLink, ArrowUpRight } from "lucide-react";
import { FEATURED_RELEASES } from "@/data/duace";
import { KineticHeading } from "@/components/KineticHeading";
import { useAppPreferences } from "@/lib/i18n";

type FilterKey = "all" | "headliner" | "production" | "international";

export function MajorReleasesShowcase({ compact = false }: { compact?: boolean }) {
  const { locale } = useAppPreferences();
  const [filter, setFilter] = useState<FilterKey>("all");

  // Compact Home Mode: Ultra-clean curated 6-release cover gallery (minimal text, maximum elegance)
  if (compact) {
    const curated = FEATURED_RELEASES.slice(0, 6);
    return (
      <section id="releases" className="bg-obsidian py-28 text-silver">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <KineticHeading
            eyebrow={locale === "pt" ? "Lançamentos Selecionados" : "Selected Releases"}
            title={locale === "pt" ? "Grandes Colaborações." : "Selected Works."}
            theme="dark"
          />

          <div className="mt-14 grid justify-items-center gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {curated.map((release, idx) => (
              <motion.a
                key={release.id}
                href={release.youtubeUrl}
                target="_blank"
                rel="noreferrer"
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, delay: idx * 0.05 }}
                whileHover={{ y: -6 }}
                className="group flex w-full max-w-sm flex-col items-center text-center"
              >
                <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-white/10 bg-graphite transition-colors group-hover:border-signal/60">
                  <Image
                    src={release.cover}
                    alt={`${release.title} — ${release.artists}`}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-obsidian/0 transition-colors duration-300 group-hover:bg-obsidian/35" />
                  <div className="absolute bottom-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-signal text-obsidian opacity-90 shadow-lg transition-transform duration-300 group-hover:scale-110 group-hover:opacity-100">
                    <Play className="ml-0.5 h-4 w-4 fill-current" />
                  </div>
                </div>
                <h3 className="mt-4 font-display text-lg font-bold tracking-tight text-alabaster transition-colors group-hover:text-signal">
                  {release.title}
                </h3>
                <p className="mt-0.5 text-xs text-muted-dark">{release.artists}</p>
              </motion.a>
            ))}
          </div>

          <div className="mt-12 flex justify-center">
            <Link
              href="/portfolio"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 px-6 py-3 font-mono text-[11px] tracking-[0.18em] text-alabaster uppercase transition-all hover:border-signal hover:text-signal"
            >
              {locale === "pt"
                ? `Ver catálogo completo (${FEATURED_RELEASES.length})`
                : `View full catalog (${FEATURED_RELEASES.length})`}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>
    );
  }

  // Full Archive Mode (used on /portfolio)
  const items = FEATURED_RELEASES.filter((item) =>
    filter === "all" ? true : item.category === filter
  );

  const filters: { key: FilterKey; labelPt: string; labelEn: string }[] = [
    { key: "all", labelPt: `Todos (${FEATURED_RELEASES.length})`, labelEn: `All (${FEATURED_RELEASES.length})` },
    { key: "headliner", labelPt: "Grandes Feats", labelEn: "Major Feats" },
    { key: "production", labelPt: "Produções & Clipes", labelEn: "Productions & Videos" },
    { key: "international", labelPt: "Internacional", labelEn: "International" },
  ];

  return (
    <section id="releases" className="bg-obsidian py-20 text-silver">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-center gap-2">
          {filters.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`rounded-full border px-4 py-2 font-mono text-[11px] tracking-wider uppercase transition-all ${
                filter === f.key
                  ? "border-signal bg-signal text-obsidian font-semibold"
                  : "border-white/12 bg-graphite text-silver/80 hover:border-white/30 hover:text-alabaster"
              }`}
            >
              {locale === "pt" ? f.labelPt : f.labelEn}
            </button>
          ))}
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((release) => (
            <motion.a
              key={release.id}
              href={release.youtubeUrl}
              target="_blank"
              rel="noreferrer"
              whileHover={{ y: -5 }}
              className="group flex flex-col items-center overflow-hidden rounded-2xl border border-white/10 bg-graphite p-3 text-center transition-colors hover:border-signal/60"
            >
              <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-obsidian">
                <Image
                  src={release.cover}
                  alt={`${release.title} — ${release.artists}`}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-signal text-obsidian shadow-lg">
                  <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                </div>
              </div>
              <div className="mt-3.5 px-1 pb-2">
                <div className="font-mono text-[10px] text-signal uppercase">
                  {release.year} • {locale === "pt" ? release.rolePt : release.roleEn}
                </div>
                <h4 className="mt-1 font-display text-base font-bold text-alabaster">
                  {release.title}
                </h4>
                <p className="mt-0.5 text-xs text-muted-dark">{release.artists}</p>
                <span className="mt-3 inline-flex items-center gap-1 font-mono text-[10px] text-silver/75 uppercase group-hover:text-signal">
                  YouTube <ExternalLink className="h-3 w-3" />
                </span>
              </div>
            </motion.a>
          ))}
        </div>
      </div>
    </section>
  );
}
