"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { CURATED_LOGOS, CURATED_PHOTOS } from "@/data/duace";
import { AnimatedSocialDock } from "@/components/AnimatedSocialDock";
import { useAppPreferences } from "@/lib/i18n";

const ORBIT_TEXT = "DUACE • PRODUTOR • DJ • ARTISTA • ";

const BG_SCENES = [
  {
    src: CURATED_PHOTOS.stageLedSteel,
    alt: "DUACE — Palco LED Cinematográfico",
    pos: "object-center",
  },
  {
    src: CURATED_PHOTOS.clubPioneer,
    alt: "DUACE — Deck Pioneer & Lasers",
    pos: "object-center",
  },
  {
    src: CURATED_PHOTOS.festivalCrowd,
    alt: "DUACE — Grande Festival",
    pos: "object-center",
  },
];

export function HeroPrototype() {
  const { locale } = useAppPreferences();
  const [bgIndex, setBgIndex] = useState(0);
  const chars = Array.from(ORBIT_TEXT);

  // Smooth cinematic background crossfade every 7.5s
  useEffect(() => {
    const timer = window.setInterval(() => {
      setBgIndex((prev) => (prev + 1) % BG_SCENES.length);
    }, 7500);
    return () => clearInterval(timer);
  }, []);

  const currentBg = BG_SCENES[bgIndex];

  return (
    <section className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden bg-obsidian px-4 py-24 text-center sm:px-6 lg:px-8">
      {/* Full-Bleed Stylish Cinematic Background with Slow Ken Burns + Crossfade */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <AnimatePresence mode="sync">
          <motion.div
            key={currentBg.src}
            initial={{ opacity: 0, scale: 1.09 }}
            animate={{ opacity: 0.56, scale: 1.0 }}
            exit={{ opacity: 0, scale: 1.04 }}
            transition={{ duration: 2.2, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0"
          >
            <Image
              src={currentBg.src}
              alt={currentBg.alt}
              fill
              priority
              sizes="100vw"
              className={`object-cover ${currentBg.pos}`}
            />
          </motion.div>
        </AnimatePresence>

        {/* Cinematic LED Matrix + Luxury Dark Vignette + Warm Signal Glow */}
        <div className="bg-led-matrix absolute inset-0 opacity-45" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_48%,rgba(14,14,13,0.38)_0%,rgba(14,14,13,0.82)_62%,#0e0e0d_100%)]" />
        <div className="absolute inset-0 bg-gradient-to-b from-obsidian/70 via-transparent to-obsidian" />

        {/* Soft Breathing Signal Orange & Bronze Stage Aura */}
        <motion.div
          animate={{ opacity: [0.22, 0.38, 0.22], scale: [0.96, 1.06, 0.96] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
          className="absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,107,0,0.22)_0%,rgba(184,139,74,0.1)_42%,transparent_72%)] blur-3xl sm:h-[620px] sm:w-[620px]"
        />
      </div>

      {/* Concentric Animated Orbital SVG Rings Centered Behind Logo */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <svg
          viewBox="0 0 900 900"
          className="animate-orb-spin h-[540px] w-[540px] opacity-40 sm:h-[760px] sm:w-[760px] lg:h-[880px] lg:w-[880px]"
          fill="none"
        >
          <circle
            cx="450"
            cy="450"
            r="230"
            stroke="rgba(242,238,230,0.24)"
            strokeWidth="0.9"
            strokeDasharray="3 10"
          />
          <circle
            cx="450"
            cy="450"
            r="345"
            stroke="rgba(255,107,0,0.3)"
            strokeWidth="1"
          />
          <circle
            cx="450"
            cy="450"
            r="430"
            stroke="rgba(184,139,74,0.18)"
            strokeWidth="0.8"
            strokeDasharray="2 12"
          />
          <circle cx="450" cy="105" r="4" fill="#FF6B00" />
          <circle cx="795" cy="450" r="3" fill="#D2AD72" />
          <circle cx="220" cy="450" r="2.5" fill="#F2EEE6" />
        </svg>
      </div>

      {/* Centered Focal Centerpiece: Monumental Logo Inside 3D Orbital Typography */}
      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center justify-center">
        <motion.p
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65 }}
          className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-obsidian/55 px-4 py-1.5 font-mono text-[10px] font-medium tracking-[0.28em] text-alabaster/90 uppercase backdrop-blur-md sm:text-[11px]"
        >
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-signal" />
          {locale === "pt"
            ? "Produtor Musical  •  DJ  •  Artista"
            : "Music Producer  •  DJ  •  Artist"}
        </motion.p>

        {/* Centered Logo + 3D Orbiting Typography Ring Directly Around Logo */}
        <div
          className="relative my-8 flex h-[200px] w-full items-center justify-center sm:my-10 sm:h-[250px]"
          style={{ perspective: "1200px" }}
        >
          {/* Monumental Centered DUACE 2026 Wordmark */}
          <motion.div
            initial={{ opacity: 0, scale: 0.88, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex flex-col items-center"
          >
            <h1 className="sr-only">DUACE — Produtor Musical, DJ e Artista</h1>
            <Image
              src={CURATED_LOGOS.wordmarkLight}
              alt="DUACE"
              width={560}
              height={101}
              priority
              className="h-auto w-[270px] drop-shadow-[0_14px_45px_rgba(0,0,0,0.85)] sm:w-[420px] lg:w-[500px]"
            />
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.9, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="mt-5 h-[1.5px] w-44 bg-gradient-to-r from-transparent via-signal to-transparent sm:w-64"
            />
          </motion.div>

          {/* 3D Tilted Orbiting Typography Ring Orbiting Around the Logo */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 z-20 hidden -translate-x-1/2 -translate-y-1/2 sm:block"
            style={{
              transformStyle: "preserve-3d",
              transform: "rotateX(-18deg) rotateZ(-5deg)",
            }}
          >
            <div className="orb-ring-3d relative h-0 w-0 font-display text-[26px] font-bold tracking-wider uppercase lg:text-[30px]">
              {chars.map((char, i) => {
                const angle = (360 / chars.length) * i;
                return (
                  <span
                    key={i}
                    className="orb-ring-char"
                    style={{
                      transform: `rotateY(${angle}deg) translateZ(295px) translate(-50%, -50%)`,
                    }}
                  >
                    <span
                      className={`orb-ring-char-front ${
                        char === "•" ? "text-signal" : "text-alabaster/75"
                      }`}
                    >
                      {char}
                    </span>
                    <span className="orb-ring-char-back">{char}</span>
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {/* Centered Animated Interactive Social Dock */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.18 }}
          className="mt-2"
        >
          <AnimatedSocialDock theme="dark" />
        </motion.div>

        {/* Clean Centered Primary CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.28 }}
          className="mt-9 flex flex-wrap items-center justify-center gap-3.5"
        >
          <Link
            href="/press-kit"
            className="inline-flex items-center gap-2 rounded-full bg-alabaster px-7 py-3.5 text-[11px] font-bold tracking-[0.18em] text-carbon uppercase shadow-[0_14px_40px_-10px_rgba(242,238,230,0.35)] transition-all hover:-translate-y-0.5 hover:bg-white"
          >
            Press Kit
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/beats"
            className="inline-flex items-center gap-2 rounded-full border border-white/22 bg-obsidian/55 px-7 py-3.5 text-[11px] font-bold tracking-[0.18em] text-alabaster uppercase backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-signal hover:text-signal"
          >
            Music Store
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </motion.div>

        {/* Subtle Scene Indicator Dots */}
        <div className="mt-10 flex items-center justify-center gap-2">
          {BG_SCENES.map((scene, idx) => (
            <button
              key={scene.src}
              type="button"
              onClick={() => setBgIndex(idx)}
              aria-label={`Background ${idx + 1}`}
              className={`h-1 rounded-full transition-all duration-300 ${
                idx === bgIndex ? "w-8 bg-signal" : "w-2 bg-white/30 hover:bg-white/60"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Subtle Animated Scroll Cue */}
      <motion.a
        href="#brands"
        aria-label="Scroll down"
        animate={{ y: [0, 6, 0] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
        className="absolute bottom-6 left-1/2 z-10 -translate-x-1/2 text-alabaster/55 transition-colors hover:text-signal"
      >
        <ChevronDown className="h-5 w-5" />
      </motion.a>
    </section>
  );
}
