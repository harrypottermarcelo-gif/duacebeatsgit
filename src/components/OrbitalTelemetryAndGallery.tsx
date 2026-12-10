"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Expand, X, ArrowUpRight } from "lucide-react";
import { PRESS_PHOTOS_ARCHIVE } from "@/data/duace";
import { KineticHeading } from "@/components/KineticHeading";
import { useAppPreferences } from "@/lib/i18n";

export function OrbitalTelemetryAndGallery() {
  const { locale } = useAppPreferences();
  const [activeIdx, setActiveIdx] = useState(0);
  const [lightbox, setLightbox] = useState<{ src: string; title: string } | null>(null);

  const gallery = PRESS_PHOTOS_ARCHIVE.slice(0, 7);
  const prev = () => setActiveIdx((i) => (i - 1 + gallery.length) % gallery.length);
  const next = () => setActiveIdx((i) => (i + 1) % gallery.length);

  return (
    <>
      <section className="relative overflow-hidden bg-obsidian py-28 text-silver">
        <div className="mx-auto max-w-6xl px-4 text-center sm:px-6 lg:px-8">
          <KineticHeading
            eyebrow={locale === "pt" ? "Arquivo Visual" : "Visual Archive"}
            title={locale === "pt" ? "Palcos & Editorial." : "Stages & Editorial."}
            theme="dark"
          />

          {/* Centered 3D Perspective Stage Carousel */}
          <div
            className="relative mx-auto mt-14 flex h-[370px] max-w-4xl items-center justify-center sm:h-[450px]"
            style={{ perspective: "1300px" }}
          >
            {gallery.map((photo, idx) => {
              const total = gallery.length;
              let offset = idx - activeIdx;
              if (offset > total / 2) offset -= total;
              if (offset < -total / 2) offset += total;
              const abs = Math.abs(offset);
              if (abs > 2) return null;

              const isCenter = offset === 0;
              return (
                <motion.div
                  key={photo.id}
                  animate={{
                    x: offset * 205,
                    scale: isCenter ? 1 : abs === 1 ? 0.8 : 0.62,
                    rotateY: offset * -24,
                    opacity: isCenter ? 1 : abs === 1 ? 0.65 : 0.28,
                    zIndex: 30 - abs * 10,
                  }}
                  transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  onClick={() =>
                    isCenter
                      ? setLightbox({
                          src: photo.src,
                          title: locale === "pt" ? photo.titlePt : photo.titleEn,
                        })
                      : setActiveIdx(idx)
                  }
                  className={`absolute h-[330px] w-[250px] cursor-pointer overflow-hidden rounded-2xl border bg-graphite shadow-2xl sm:h-[410px] sm:w-[310px] ${
                    isCenter
                      ? "border-white/25 shadow-[0_32px_90px_-20px_rgba(0,0,0,0.9)]"
                      : "border-white/10"
                  }`}
                >
                  <Image
                    src={photo.src}
                    alt={locale === "pt" ? photo.titlePt : photo.titleEn}
                    fill
                    sizes="320px"
                    className="object-cover object-top"
                  />
                  {isCenter && (
                    <span className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-obsidian/70 text-alabaster backdrop-blur-sm">
                      <Expand className="h-3.5 w-3.5" />
                    </span>
                  )}
                </motion.div>
              );
            })}
          </div>

          {/* Minimal Orbit Controls */}
          <div className="mt-8 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={prev}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-graphite/60 text-alabaster transition-colors hover:border-signal hover:text-signal"
              aria-label="Previous photo"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-1.5">
              {gallery.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActiveIdx(i)}
                  aria-label={`Photo ${i + 1}`}
                  className={`h-1.5 rounded-full transition-all ${
                    i === activeIdx ? "w-6 bg-signal" : "w-1.5 bg-white/25 hover:bg-white/50"
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={next}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-graphite/60 text-alabaster transition-colors hover:border-signal hover:text-signal"
              aria-label="Next photo"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-7">
            <Link
              href="/press-kit"
              className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.18em] text-muted-dark uppercase transition-colors hover:text-alabaster"
            >
              {locale === "pt" ? "Press Kit • Fotos em Alta" : "Press Kit • High-Res Photos"}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/95 p-4 backdrop-blur-md"
          onClick={() => setLightbox(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-5xl overflow-hidden rounded-2xl border border-white/15 bg-graphite"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <span className="font-mono text-xs text-alabaster">{lightbox.title}</span>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                className="rounded p-1 text-muted-dark hover:bg-white/10 hover:text-alabaster"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="relative h-[74vh] w-[86vw] max-w-4xl">
              <Image src={lightbox.src} alt={lightbox.title} fill sizes="90vw" className="object-contain" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
