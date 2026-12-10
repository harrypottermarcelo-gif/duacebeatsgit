"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, CalendarClock, Cpu, Disc3, GraduationCap, Sliders } from "lucide-react";
import { KineticHeading } from "@/components/KineticHeading";
import { useAppPreferences } from "@/lib/i18n";

export function HomeStoreMinimal() {
  const { locale } = useAppPreferences();

  const services = [
    {
      icon: Sliders,
      href: "/services#mix-master",
      title: "Mix & Master",
      descPt: "Acabamento de estúdio calibrado para streaming e sistemas de festival.",
      descEn: "Mastering-grade polish engineered for streaming and main-stage club systems.",
    },
    {
      icon: CalendarClock,
      href: "/services#sessions",
      title: locale === "pt" ? "Sessões Presenciais" : "Studio Sessions",
      descPt: "Produção executiva, direção vocal e criação ao vivo em estúdio.",
      descEn: "Executive production, vocal direction, and live studio creation.",
    },
    {
      icon: GraduationCap,
      href: "/services#mentorship",
      title: locale === "pt" ? "Mentorias & Consultoria" : "Mentorship & Consulting",
      descPt: "Acompanhamento individual de produção, carreira e posicionamento.",
      descEn: "1-on-1 production coaching, career strategy, and artist positioning.",
    },
  ];

  return (
    <section id="store" className="border-t border-white/8 bg-graphite py-28 text-silver">
      <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
        <KineticHeading
          eyebrow="Music Store"
          title={locale === "pt" ? "Catálogo & Ferramentas." : "Catalog & Tools."}
          theme="dark"
        />

        <div className="mt-14 grid gap-6 md:grid-cols-2">
          <motion.div whileHover={{ y: -6 }} transition={{ duration: 0.25 }}>
            <Link
              href="/beats"
              className="group flex h-full flex-col items-center justify-between rounded-3xl border border-white/10 bg-obsidian p-10 text-center transition-colors hover:border-signal/60"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-signal/35 bg-signal/10 text-signal">
                <Disc3 className="h-5 w-5" />
              </div>
              <div className="mt-6">
                <h3 className="font-display text-2xl font-bold text-alabaster transition-colors group-hover:text-signal">
                  Beats Store
                </h3>
                <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-muted-dark">
                  {locale === "pt"
                    ? "Instrumentais com licenciamento em BRL e USD e contrato PDF imediato."
                    : "Release-ready instrumentals licensed in BRL & USD with instant PDF agreements."}
                </p>
              </div>
              <span className="mt-8 inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.18em] text-alabaster uppercase group-hover:text-signal">
                {locale === "pt" ? "Explorar Beats" : "Explore Beats"}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          </motion.div>

          <motion.div whileHover={{ y: -6 }} transition={{ duration: 0.25 }}>
            <Link
              href="/plugins"
              className="group flex h-full flex-col items-center justify-between rounded-3xl border border-white/10 bg-obsidian p-10 text-center transition-colors hover:border-bronze/60"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-bronze/35 bg-bronze/10 text-bronze-soft">
                <Cpu className="h-5 w-5" />
              </div>
              <div className="mt-6">
                <h3 className="font-display text-2xl font-bold text-alabaster transition-colors group-hover:text-bronze-soft">
                  Audio Plugins
                </h3>
                <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-muted-dark">
                  {locale === "pt"
                    ? "Software VST3, AU e AAX desenvolvido a partir da cadeia de estúdio do DUACE."
                    : "VST3, AU, and AAX audio software forged from DUACE's studio chain."}
                </p>
              </div>
              <span className="mt-8 inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.18em] text-alabaster uppercase group-hover:text-bronze-soft">
                {locale === "pt" ? "Ver Plugins" : "Explore Plugins"}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          </motion.div>
        </div>

        {/* Clean Minimal Services Strip (PARTE 3 — HOME: Serviços) */}
        <div className="mt-14 border-t border-white/10 pt-14">
          <div className="font-mono text-[10px] font-semibold tracking-[0.24em] text-signal uppercase">
            {locale === "pt" ? "Serviços Profissionais" : "Studio Services"}
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {services.map(({ icon: Icon, href, title, descPt, descEn }) => (
              <Link
                key={title}
                href={href}
                className="group flex flex-col items-center rounded-2xl border border-white/8 bg-obsidian/70 p-6 text-center transition-all hover:-translate-y-1 hover:border-white/25"
              >
                <Icon className="h-4 w-4 text-signal" />
                <h4 className="mt-3 font-display text-base font-bold text-alabaster group-hover:text-signal">
                  {title}
                </h4>
                <p className="mt-2 text-xs leading-relaxed text-muted-dark">
                  {locale === "pt" ? descPt : descEn}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

