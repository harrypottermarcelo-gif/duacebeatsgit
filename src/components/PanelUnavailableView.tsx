"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Construction, FileText, Mail } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useAppPreferences } from "@/lib/i18n";

export function PanelUnavailableView() {
  const { locale } = useAppPreferences();

  return (
    <div className="min-h-screen bg-obsidian text-silver">
      <Navbar />
      <main className="flex min-h-[78vh] items-center justify-center px-4 pt-24 pb-16">
        <div className="w-full max-w-lg rounded-3xl border border-white/10 bg-graphite/80 p-8 text-center shadow-2xl backdrop-blur-xl sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-signal/35 bg-signal/15 text-signal">
            <Construction className="h-7 w-7" />
          </div>

          <div className="mt-5 inline-flex items-center rounded-full border border-white/10 bg-obsidian px-3.5 py-1 font-mono text-[10px] font-semibold tracking-[0.2em] text-muted-dark uppercase">
            {locale === "pt" ? "Versão Demonstrativa" : "Showcase Preview"}
          </div>

          <h1 className="mt-4 font-display text-2xl font-bold text-alabaster sm:text-3xl">
            {locale === "pt"
              ? "Área do Painel em Construção"
              : "Dashboard Area Under Construction"}
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-muted-dark">
            {locale === "pt"
              ? "Esta versão pública é um demonstrativo do site oficial, portfólio, press kit e loja de DUACE. O painel administrativo e a área do cliente estão sendo finalizados localmente e serão liberados em uma próxima atualização."
              : "This public version is a showcase of DUACE's official website, portfolio, press kit, and store. The admin dashboard and client area are being finalized and will launch in an upcoming release."}
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full bg-signal px-5 py-2.5 text-xs font-bold tracking-wider text-obsidian uppercase transition-colors hover:bg-signal-hover"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {locale === "pt" ? "Voltar ao Início" : "Back Home"}
            </Link>
            <Link
              href="/press-kit"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-obsidian px-5 py-2.5 text-xs font-semibold tracking-wider text-alabaster uppercase transition-colors hover:border-signal hover:text-signal"
            >
              <FileText className="h-3.5 w-3.5" />
              Press Kit
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-obsidian px-5 py-2.5 text-xs font-semibold tracking-wider text-alabaster uppercase transition-colors hover:border-signal hover:text-signal"
            >
              <Mail className="h-3.5 w-3.5" />
              {locale === "pt" ? "Contato" : "Contact"}
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
