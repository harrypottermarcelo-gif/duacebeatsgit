"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { Award, ArrowUpRight, Disc3, Film, Globe, MapPin, FileDown } from "lucide-react";
import {
  CAREER_MILESTONES,
  CURATED_LOGOS,
  CURATED_PHOTOS,
  DUACE_BRAND,
  VERIFIED_COLLABORATORS,
} from "@/data/duace";
import { useAppPreferences } from "@/lib/i18n";

export function AboutView() {
  const { locale } = useAppPreferences();
  const paragraphs = locale === "pt" ? DUACE_BRAND.fullBioPt : DUACE_BRAND.fullBioEn;

  return (
    <div className="pt-16">
      {/* Editorial Hero — Stage Obsidian */}
      <section className="relative overflow-hidden bg-obsidian py-20 text-silver lg:py-28">
        <div className="bg-led-matrix absolute inset-0 opacity-30" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65 }}
              className="lg:col-span-7"
            >
              <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.22em] text-signal uppercase">
                <span>ABOUT //</span>
                <span>MARCELO FAVILLA — DUACE</span>
              </div>
              <h1 className="mt-4 font-display text-4xl font-bold leading-[1.03] tracking-tight text-alabaster sm:text-6xl">
                {locale === "pt"
                  ? "Arquitetura sonora brasileira com alcance internacional."
                  : "Brazilian sonic architecture built for the global stage."}
              </h1>
              <p className="mt-6 max-w-2xl text-base leading-relaxed text-silver/80 sm:text-lg">
                {locale === "pt" ? DUACE_BRAND.shortBioPt : DUACE_BRAND.shortBioEn}
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/press-kit"
                  className="inline-flex items-center gap-2 rounded-md bg-signal px-5 py-3 text-xs font-semibold tracking-[0.16em] text-obsidian uppercase transition-colors hover:bg-signal-hover"
                >
                  <FileDown className="h-4 w-4" />
                  {locale === "pt" ? "Acessar Press Kit & PDF" : "Open Press Kit & PDF"}
                </Link>
                <Link
                  href="/portfolio"
                  className="inline-flex items-center gap-2 rounded-md border border-white/20 bg-graphite px-5 py-3 text-xs font-semibold tracking-[0.16em] text-alabaster uppercase transition-colors hover:border-alabaster"
                >
                  <Disc3 className="h-4 w-4 text-signal" />
                  {locale === "pt" ? "Ver Portfólio Completo" : "Explore Full Portfolio"}
                </Link>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.75, delay: 0.1 }}
              className="lg:col-span-5"
            >
              <div className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-bronze/35 shadow-2xl">
                <Image
                  src={CURATED_PHOTOS.editorialStairs}
                  alt="DUACE — Retrato Editorial"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover object-top"
                />
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-lg bg-obsidian/80 px-4 py-2.5 font-mono text-[10px] tracking-[0.16em] text-alabaster uppercase backdrop-blur-md">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-signal" />
                    {locale === "pt" ? DUACE_BRAND.originPt : DUACE_BRAND.originEn}
                  </span>
                  <span className="text-bronze-soft">DUACE.COM.BR</span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Full Biography & International Vision — Marble Alabaster */}
      <section className="bg-editorial-grid bg-alabaster py-24 text-carbon">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <Image
                src={CURATED_LOGOS.wordmarkDark}
                alt="DUACE"
                width={150}
                height={27}
                className="h-6 w-auto object-contain"
              />
              <h2 className="mt-6 font-display text-3xl font-bold tracking-tight text-carbon">
                {locale === "pt" ? "Biografia Oficial" : "Official Biography"}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-light">
                {locale === "pt"
                  ? "Texto verificado a partir do Mídia Kit oficial, créditos de lançamento e imprensa nacional."
                  : "Verified biography consolidated from DUACE's official Media Kit, release credits, and press."}
              </p>

              <div className="mt-8 grid grid-cols-2 gap-3">
                <div className="relative aspect-[3/4] overflow-hidden rounded-lg border border-hairline-light">
                  <Image
                    src={CURATED_PHOTOS.editorialRail}
                    alt="DUACE Editorial"
                    fill
                    sizes="20vw"
                    className="object-cover object-top"
                  />
                </div>
                <div className="relative aspect-[3/4] overflow-hidden rounded-lg border border-hairline-light">
                  <Image
                    src={CURATED_PHOTOS.paris}
                    alt="DUACE em Paris"
                    fill
                    sizes="20vw"
                    className="object-cover"
                  />
                  <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded bg-obsidian/80 px-2 py-0.5 font-mono text-[9px] text-alabaster uppercase">
                    <Globe className="h-2.5 w-2.5 text-signal" /> Paris
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-8">
              <div className="space-y-6 text-base leading-relaxed text-carbon/85 sm:text-lg">
                {paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>

              {/* 3 Pillars of Positioning */}
              <div className="mt-12 grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-hairline-light bg-travertine p-5">
                  <div className="font-mono text-[10px] font-semibold tracking-[0.2em] text-signal uppercase">
                    01 // STUDIO
                  </div>
                  <h3 className="mt-2 font-display text-lg font-bold text-carbon">
                    {locale === "pt" ? "Produtor & Beatmaker" : "Producer & Beatmaker"}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted-light">
                    {locale === "pt"
                      ? "Assinatura que cruza funk, trap, rap, phonk e música eletrônica em lançamentos de grandes gravadoras e cena independente."
                      : "Signature production bridging funk, trap, hip-hop, phonk, and electronic music across major labels and independent hits."}
                  </p>
                </div>
                <div className="rounded-xl border border-hairline-light bg-travertine p-5">
                  <div className="font-mono text-[10px] font-semibold tracking-[0.2em] text-signal uppercase">
                    02 // LIVE
                  </div>
                  <h3 className="mt-2 font-display text-lg font-bold text-carbon">
                    {locale === "pt" ? "DJ de Grandes Palcos" : "Main-Stage DJ"}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted-light">
                    {locale === "pt"
                      ? "DJ Oficial do MC Lan, braço direito do DJ Cia e mais de 320 mil pessoas nos principais festivais e blocos do país."
                      : "Official DJ for MC Lan, right-hand to DJ Cia, and 320k+ combined audience across Brazil's flagship festivals."}
                  </p>
                </div>
                <div className="rounded-xl border border-hairline-light bg-travertine p-5">
                  <div className="font-mono text-[10px] font-semibold tracking-[0.2em] text-signal uppercase">
                    03 // CINEMA
                  </div>
                  <h3 className="mt-2 font-display text-lg font-bold text-carbon">
                    {locale === "pt" ? "Artista & Ator" : "Artist & Actor"}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted-light">
                    {locale === "pt"
                      ? "Presença no premiado longa 'Noites Alienígenas' — Melhor Filme no Festival de Gramado e catálogo da Netflix."
                      : "Featured in the Gramado Film Festival Best Film winner 'Noites Alienígenas' (Alien Nights) on Netflix."}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Career Timeline — Studio Graphite */}
      <section className="border-t border-white/10 bg-graphite py-24 text-silver">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="font-mono text-[11px] font-semibold tracking-[0.22em] text-signal uppercase">
            TIMELINE // {locale === "pt" ? "Marcos Verificados" : "Verified Milestones"}
          </div>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-alabaster sm:text-5xl">
            {locale === "pt" ? "Linha do Tempo Artística." : "Artistic Timeline."}
          </h2>

          <div className="mt-12 grid gap-6 md:grid-cols-2">
            {CAREER_MILESTONES.map((m) => (
              <div
                key={m.period}
                className="hardware-panel rounded-2xl p-6"
              >
                <div className="font-mono text-xs font-semibold tracking-[0.2em] text-signal">
                  {m.period}
                </div>
                <h3 className="mt-2 font-display text-xl font-bold text-alabaster">
                  {locale === "pt" ? m.titlePt : m.titleEn}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-dark">
                  {locale === "pt" ? m.descPt : m.descEn}
                </p>
              </div>
            ))}
          </div>

          {/* Cinema & Collaborator Strip */}
          <div className="mt-12 grid gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-bronze/30 bg-obsidian p-6 lg:col-span-5">
              <div className="flex items-center gap-2 font-mono text-xs text-bronze-soft uppercase">
                <Film className="h-4 w-4" />
                <span>Noites Alienígenas</span>
              </div>
              <h3 className="mt-3 font-display text-2xl font-bold text-alabaster">
                {locale === "pt"
                  ? "Melhor Filme • Festival de Gramado"
                  : "Best Film • Gramado Film Festival"}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-dark">
                {locale === "pt"
                  ? "Primeiro longa-metragem filmado integralmente no Acre, com exibição nacional nos cinemas e distribuição pela Netflix Brasil."
                  : "First feature film shot entirely in Acre, screened nationwide in theaters and streaming on Netflix."}
              </p>
              <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-bronze/15 px-3 py-1 font-mono text-[10px] tracking-widest text-bronze-soft uppercase">
                <Award className="h-3 w-3" /> Gramado + Netflix
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-obsidian p-6 lg:col-span-7">
              <div className="font-mono text-[11px] tracking-[0.18em] text-signal uppercase">
                {locale === "pt"
                  ? "Rede Artística • Colaborações, Mesmo Palco & Eventos"
                  : "Artistic Network • Collaborations, Same Stages & Events"}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {VERIFIED_COLLABORATORS.map((name) => (
                  <span
                    key={name}
                    className="rounded-md border border-white/12 bg-graphite px-3 py-1.5 font-mono text-xs text-alabaster"
                  >
                    {name}
                  </span>
                ))}
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-1.5 rounded-md bg-alabaster px-4 py-2.5 text-xs font-semibold tracking-wider text-carbon uppercase transition-colors hover:bg-white"
                >
                  {locale === "pt" ? "Contato Profissional & Booking" : "Booking & Professional Contact"}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

