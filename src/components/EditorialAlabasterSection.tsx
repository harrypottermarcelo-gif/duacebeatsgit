"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, Download } from "lucide-react";
import { DUACE_BRAND } from "@/data/duace";
import { KineticHeading } from "@/components/KineticHeading";
import { useAppPreferences } from "@/lib/i18n";
import { getPressKitPdfUrl } from "@/lib/demo-mode";

export function EditorialAlabasterSection() {
  const { locale } = useAppPreferences();

  const stats = [
    {
      value: "320k+",
      label: locale === "pt" ? "Público em festivais" : "Festival crowds",
    },
    {
      value: "80k",
      label: "Deixa em Off",
    },
    {
      value: "Gramado",
      label: "Noites Alienígenas • Netflix",
    },
    {
      value: "DJ Cia & MC Lan",
      label: locale === "pt" ? "Palco & Estúdio" : "Stage & Studio",
    },
  ];

  return (
    <section
      id="editorial"
      className="bg-editorial-grid bg-alabaster py-28 text-center text-carbon sm:py-36"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <KineticHeading
          eyebrow={locale === "pt" ? "O Artista" : "The Artist"}
          title={
            locale === "pt"
              ? "Do estúdio de precisão aos maiores palcos."
              : "From precision studio craft to the biggest stages."
          }
          theme="light"
        />

        <p className="mx-auto mt-8 max-w-2xl text-base leading-relaxed text-carbon/80 sm:text-xl sm:leading-relaxed">
          {locale === "pt" ? DUACE_BRAND.shortBioPt : DUACE_BRAND.shortBioEn}
        </p>

        {/* Clean Minimal 4-Column Telemetry Strip */}
        <div className="mt-14 grid grid-cols-2 justify-items-center gap-6 border-y border-hairline-light py-8 sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col items-center text-center">
              <div className="font-display text-2xl font-extrabold tracking-tight text-carbon sm:text-3xl">
                {s.value}
              </div>
              <div className="mt-1 font-mono text-[10px] tracking-[0.16em] text-muted-light uppercase">
                {s.label}
              </div>
            </div>
          ))}
        </div>

        {/* Clean Centered Links */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/about"
            className="inline-flex items-center gap-2 rounded-full bg-carbon px-6 py-3 text-[11px] font-bold tracking-[0.18em] text-alabaster uppercase transition-all hover:-translate-y-0.5 hover:bg-signal hover:text-obsidian"
          >
            {locale === "pt" ? "Biografia Completa" : "Full Biography"}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <a
            href={getPressKitPdfUrl(locale)}
            download={`DUACE-PressKit-${locale.toUpperCase()}.pdf`}
            className="inline-flex items-center gap-2 rounded-full border border-carbon/20 px-6 py-3 text-[11px] font-bold tracking-[0.18em] text-carbon uppercase transition-all hover:-translate-y-0.5 hover:border-carbon"
          >
            <Download className="h-3.5 w-3.5" />
            Press Kit PDF
          </a>
        </div>
      </div>
    </section>
  );
}
