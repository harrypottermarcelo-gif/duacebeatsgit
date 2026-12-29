"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowUpRight, Download } from "lucide-react";
import { CURATED_LOGOS, DUACE_BRAND } from "@/data/duace";
import { AnimatedSocialDock } from "@/components/AnimatedSocialDock";
import { useAppPreferences } from "@/lib/i18n";
import { getPressKitPdfUrl } from "@/lib/demo-mode";

export function OrbitalClosingCta() {
  const { locale } = useAppPreferences();

  return (
    <section className="relative flex min-h-[78svh] flex-col items-center justify-center overflow-hidden border-t border-white/10 bg-obsidian px-4 py-24 text-center text-silver sm:px-6 lg:px-8">
      {/* Gyroscope Background Rings (Órbita Closing Effect) */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <svg
          viewBox="0 0 700 700"
          className="animate-orb-spin h-[460px] w-[460px] opacity-35 sm:h-[640px] sm:w-[640px]"
          fill="none"
        >
          <ellipse cx="350" cy="350" rx="300" ry="110" stroke="#FF6B00" strokeWidth="1.2" transform="rotate(-18 350 350)" />
          <ellipse cx="350" cy="350" rx="300" ry="110" stroke="#B88B4A" strokeWidth="1" transform="rotate(24 350 350)" />
          <circle cx="350" cy="350" r="210" stroke="rgba(242,238,230,0.14)" strokeWidth="1" strokeDasharray="3 9" />
        </svg>
      </div>

      <div className="relative z-10 mx-auto flex max-w-4xl flex-col items-center">
        <Image
          src={CURATED_LOGOS.emblemLight}
          alt="DUACE 2025 Emblem"
          width={140}
          height={33}
          className="animate-orb-float h-7 w-auto object-contain opacity-90"
        />

        <motion.h2
          initial={{ opacity: 0, rotateX: -45, y: 20 }}
          whileInView={{ opacity: 1, rotateX: 0, y: 0 }}
          viewport={{ once: true, amount: 0.45 }}
          transition={{ duration: 0.7 }}
          className="mt-7 font-display text-4xl font-extrabold leading-[0.98] tracking-tight text-alabaster sm:text-6xl"
        >
          {locale === "pt"
            ? "Vamos levar o som do DUACE para o seu palco ou lançamento."
            : "Bring DUACE's sound to your stage, release, or brand."}
        </motion.h2>

        {/* Signature Horizontal Beam */}
        <motion.div
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.15 }}
          className="my-8 h-[2px] w-full max-w-xl bg-gradient-to-r from-transparent via-signal to-transparent"
        />

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 rounded-full bg-signal px-7 py-4 text-xs font-bold tracking-[0.16em] text-obsidian uppercase shadow-[0_12px_40px_-10px_rgba(255,107,0,0.65)] transition-all hover:-translate-y-0.5 hover:bg-signal-hover"
          >
            {locale === "pt" ? "Booking & Projetos" : "Booking & Projects"}
            <ArrowUpRight className="h-4 w-4" />
          </Link>
          <a
            href={getPressKitPdfUrl(locale)}
            download={`DUACE-PressKit-${locale.toUpperCase()}.pdf`}
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-graphite/80 px-6 py-4 text-xs font-bold tracking-[0.16em] text-alabaster uppercase backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-alabaster hover:bg-alabaster hover:text-carbon"
          >
            <Download className="h-4 w-4 text-signal" />
            {locale === "pt" ? "Baixar Press Kit PDF" : "Download Press Kit PDF"}
          </a>
        </div>

        {/* Centered Animated Social Icons */}
        <div className="mt-10">
          <AnimatedSocialDock theme="dark" />
        </div>

        <div className="mt-6 font-mono text-xs text-muted-dark">
          {DUACE_BRAND.bookingEmail} • {DUACE_BRAND.bookingWhatsappDisplay}
        </div>
      </div>
    </section>
  );
}

