"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { CURATED_LOGOS, CURATED_PHOTOS } from "@/data/duace";
import { AnimatedSocialDock } from "@/components/AnimatedSocialDock";
import { useAppPreferences } from "@/lib/i18n";

const BG_SCENES = [
  {
    src: CURATED_PHOTOS.stageLedSteel,
    alt: "DUACE — Palco LED Cinematográfico",
  },
  {
    src: CURATED_PHOTOS.clubPioneer,
    alt: "DUACE — Deck Pioneer & Lasers",
  },
  {
    src: CURATED_PHOTOS.festivalCrowd,
    alt: "DUACE — Grande Festival",
  },
];

export function HeroPrototype() {
  const { locale } = useAppPreferences();
  const [bgIndex, setBgIndex] = useState(0);

  // Smooth cinematic background crossfade every 8s
  useEffect(() => {
    const timer = window.setInterval(() => {
      setBgIndex((prev) => (prev + 1) % BG_SCENES.length);
    }, 8000);
    return () => clearInterval(timer);
  }, []);

  const currentBg = BG_SCENES[bgIndex];

  return (
    <section className="relative flex min-h-[100svh] w-full flex-col items-center justify-center overflow-hidden bg-obsidian px-4 pt-24 pb-20 text-center sm:px-6 lg:px-8">
      {/* Full-Bleed Minimal Cinematic Background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <AnimatePresence mode="sync">
          <motion.div
            key={currentBg.src}
            initial={{ opacity: 0, scale: 1.06 }}
            animate={{ opacity: 0.44, scale: 1.0 }}
            exit={{ opacity: 0, scale: 1.03 }}
            transition={{ duration: 2.2, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0"
          >
            <Image
              src={currentBg.src}
              alt={currentBg.alt}
              fill
              priority
              sizes="100vw"
              className="object-cover object-center"
            />
          </motion.div>
        </AnimatePresence>

        {/* Clean Luxury Radial Vignette */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(14,14,13,0.45)_0%,rgba(14,14,13,0.88)_68%,#0e0e0d_100%)]" />
        <div className="absolute inset-0 bg-gradient-to-b from-obsidian/70 via-transparent to-obsidian" />

        {/* Subtle Single Ambient Aura */}
        <motion.div
          animate={{ opacity: [0.16, 0.28, 0.16], scale: [0.97, 1.04, 0.97] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          className="absolute left-1/2 top-1/2 h-[360px] w-[360px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,107,0,0.18)_0%,transparent_68%)] blur-3xl sm:h-[520px] sm:w-[520px]"
        />
      </div>

      {/* Single Ultra-Subtle Hairline Frame Ring */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <svg
          viewBox="0 0 700 700"
          className="animate-orb-spin h-[420px] w-[420px] opacity-20 sm:h-[600px] sm:w-[600px]"
          fill="none"
        >
          <circle
            cx="350"
            cy="350"
            r="310"
            stroke="rgba(242,238,230,0.22)"
            strokeWidth="0.75"
            strokeDasharray="2 10"
          />
          <circle cx="350" cy="40" r="3" fill="#FF6B00" />
        </svg>
      </div>

      {/* Ultra-Clean Centered Focal Centerpiece */}
      <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-col items-center justify-center text-center">
        <motion.p
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="font-mono text-[10px] font-medium tracking-[0.34em] text-alabaster/70 uppercase sm:text-[11px]"
        >
          {locale === "pt"
            ? "Produtor Musical  ·  DJ  ·  Artista"
            : "Music Producer  ·  DJ  ·  Artist"}
        </motion.p>

        {/* Monumental Dead-Center DUACE Wordmark */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          className="mt-7 flex flex-col items-center"
        >
          <h1 className="sr-only">DUACE — Produtor Musical, DJ e Artista</h1>
          <Image
            src={CURATED_LOGOS.wordmarkLight}
            alt="DUACE"
            width={520}
            height={94}
            priority
            className="h-auto w-[250px] drop-shadow-[0_14px_45px_rgba(0,0,0,0.85)] sm:w-[380px] lg:w-[440px]"
          />
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.85, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6 h-[1.5px] w-32 bg-gradient-to-r from-transparent via-signal to-transparent sm:w-48"
          />
        </motion.div>

        {/* Clean Centered Primary CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mt-10 flex flex-wrap items-center justify-center gap-3.5"
        >
          <Link
            href="/press-kit"
            className="inline-flex items-center gap-2 rounded-full bg-alabaster px-7 py-3.5 text-[11px] font-bold tracking-[0.18em] text-carbon uppercase shadow-[0_14px_40px_-10px_rgba(242,238,230,0.3)] transition-all hover:-translate-y-0.5 hover:bg-white"
          >
            Press Kit
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/beats"
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-obsidian/50 px-7 py-3.5 text-[11px] font-bold tracking-[0.18em] text-alabaster uppercase backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-signal hover:text-signal"
          >
            Music Store
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </motion.div>

        {/* Compact Centered Social Icons */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-9"
        >
          <AnimatedSocialDock theme="dark" compact />
        </motion.div>
      </div>

      {/* Minimal Scroll Cue */}
      <motion.a
        href="#brands"
        aria-label="Scroll down"
        animate={{ y: [0, 5, 0] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
        className="absolute bottom-6 left-1/2 z-10 -translate-x-1/2 text-alabaster/45 transition-colors hover:text-signal"
      >
        <ChevronDown className="h-5 w-5" />
      </motion.a>
    </section>
  );
}
