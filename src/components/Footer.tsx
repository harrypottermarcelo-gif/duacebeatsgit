"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { CURATED_LOGOS, DUACE_BRAND } from "@/data/duace";
import { useAppPreferences } from "@/lib/i18n";

export function Footer() {
  const { locale } = useAppPreferences();

  return (
    <footer className="border-t border-white/8 bg-obsidian py-14 text-center text-silver">
      <div className="mx-auto flex max-w-4xl flex-col items-center px-4 sm:px-6 lg:px-8">
        <Image
          src={CURATED_LOGOS.wordmarkLight}
          alt="DUACE"
          width={134}
          height={24}
          className="h-5 w-auto object-contain opacity-90"
        />

        <nav className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11px] font-semibold tracking-[0.16em] text-muted-dark uppercase">
          <Link href="/about" className="transition-colors hover:text-alabaster">
            {locale === "pt" ? "Sobre" : "About"}
          </Link>
          <Link href="/portfolio" className="transition-colors hover:text-alabaster">
            {locale === "pt" ? "Portfólio" : "Portfolio"}
          </Link>
          <Link href="/press-kit" className="transition-colors hover:text-alabaster">
            Press Kit
          </Link>
          <Link href="/beats" className="transition-colors hover:text-signal">
            Beats
          </Link>
          <Link href="/plugins" className="transition-colors hover:text-signal">
            Plugins
          </Link>
          <Link href="/contact" className="transition-colors hover:text-alabaster">
            {locale === "pt" ? "Contato" : "Contact"}
          </Link>
        </nav>

        <div className="mt-7 font-mono text-[11px] text-muted-dark">
          {DUACE_BRAND.bookingEmail}  •  {DUACE_BRAND.bookingWhatsappDisplay}  •  © {new Date().getFullYear()} DUACE
        </div>
      </div>
    </footer>
  );
}
