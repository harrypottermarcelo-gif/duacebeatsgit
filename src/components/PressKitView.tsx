"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Layers,
  Mail,
  MessageCircle,
  Play,
} from "lucide-react";
import {
  DUACE_BRAND,
  FEATURED_RELEASES,
  MAIN_SHOWS,
  PRESS_LOGOS_ARCHIVE,
  PRESS_PHOTOS_ARCHIVE,
  VERIFIED_COLLABORATORS,
  VERIFIED_PRESS,
} from "@/data/duace";
import { PartnerBrandsShowcase } from "@/components/PartnerBrandsShowcase";
import { AnimatedSocialDock } from "@/components/AnimatedSocialDock";
import { useAppPreferences } from "@/lib/i18n";
import { getPressKitPdfUrl } from "@/lib/demo-mode";

export function PressKitView() {
  const { locale } = useAppPreferences();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [photoFilter, setPhotoFilter] = useState<"all" | "editorial" | "stage" | "studio">("all");

  const shortBio = locale === "pt" ? DUACE_BRAND.shortBioPt : DUACE_BRAND.shortBioEn;
  const fullBio = (locale === "pt" ? DUACE_BRAND.fullBioPt : DUACE_BRAND.fullBioEn).join("\n\n");

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2400);
    } catch {
      setCopiedKey(null);
    }
  };

  const filteredPhotos = PRESS_PHOTOS_ARCHIVE.filter((p) =>
    photoFilter === "all" ? true : p.category === photoFilter
  );

  return (
    <div className="pt-16">
      {/* Press Kit Hero & Direct PDF Downloads — Stage Obsidian (Centered) */}
      <section className="relative overflow-hidden bg-obsidian py-24 text-center text-silver">
        <div className="bg-led-matrix absolute inset-0 opacity-35" />
        <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-signal/35 bg-signal/10 px-4 py-1 font-mono text-[10px] font-semibold tracking-[0.22em] text-signal uppercase">
              <FileText className="h-3.5 w-3.5" />
              <span>OFFICIAL ELECTRONIC PRESS KIT (EPK)</span>
            </div>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.02] tracking-tight text-alabaster sm:text-6xl">
              DUACE — Press Kit Oficial.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-dark">
              {locale === "pt"
                ? "Central oficial para contratantes, festivais, marcas e imprensa: release atualizado (PT/EN), fotos em alta resolução, logotipos em PNG transparente, lançamentos e PDF pronto para download."
                : "Official hub for promoters, festivals, brands, and press: updated bilingual release, high-resolution photos, transparent PNG logos, featured releases, and ready-to-download PDF."}
            </p>

            {/* Real Backend PDF Download CTAs */}
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <a
                href={getPressKitPdfUrl("pt")}
                download="DUACE-PressKit-PT.pdf"
                className="inline-flex items-center gap-2 rounded-full bg-signal px-6 py-3.5 text-xs font-bold tracking-[0.15em] text-obsidian uppercase transition-all hover:-translate-y-0.5 hover:bg-signal-hover"
              >
                <Download className="h-4 w-4" />
                Baixar PDF (PT-BR)
              </a>
              <a
                href={getPressKitPdfUrl("en")}
                download="DUACE-PressKit-EN.pdf"
                className="inline-flex items-center gap-2 rounded-full border border-alabaster/30 bg-graphite px-6 py-3.5 text-xs font-bold tracking-[0.15em] text-alabaster uppercase transition-all hover:-translate-y-0.5 hover:border-alabaster hover:bg-alabaster hover:text-carbon"
              >
                <Download className="h-4 w-4" />
                Download PDF (EN)
              </a>
            </div>

            <div className="mt-8">
              <AnimatedSocialDock theme="dark" compact />
            </div>
          </div>

          {/* Quick Fact Sheet */}
          <div className="mt-12 grid grid-cols-2 gap-4 border-t border-white/10 pt-8 md:grid-cols-4">
            <div className="rounded-xl border border-white/10 bg-graphite p-4">
              <div className="font-mono text-[10px] tracking-widest text-muted-dark uppercase">
                {locale === "pt" ? "Nome / Civil" : "Artist / Name"}
              </div>
              <div className="mt-1 font-display text-lg font-bold text-alabaster">
                DUACE (Marcelo Favilla)
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-graphite p-4">
              <div className="font-mono text-[10px] tracking-widest text-muted-dark uppercase">
                {locale === "pt" ? "Booking Direto" : "Direct Booking"}
              </div>
              <a
                href={`mailto:${DUACE_BRAND.bookingEmail}`}
                className="mt-1 block truncate font-mono text-sm font-semibold text-signal hover:underline"
              >
                {DUACE_BRAND.bookingEmail}
              </a>
            </div>
            <div className="rounded-xl border border-white/10 bg-graphite p-4">
              <div className="font-mono text-[10px] tracking-widest text-muted-dark uppercase">
                WhatsApp Agenda
              </div>
              <a
                href={DUACE_BRAND.bookingWhatsappHref}
                target="_blank"
                rel="noreferrer"
                className="mt-1 block font-mono text-sm font-semibold text-alabaster hover:text-signal"
              >
                {DUACE_BRAND.bookingWhatsappDisplay}
              </a>
            </div>
            <div className="rounded-xl border border-white/10 bg-graphite p-4">
              <div className="font-mono text-[10px] tracking-widest text-muted-dark uppercase">
                Instagram / YouTube
              </div>
              <div className="mt-1 font-mono text-sm font-semibold text-bronze-soft">
                @duaceoficial
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Partner Brands & Awards Strip inside Press Kit */}
      <PartnerBrandsShowcase theme="dark" showGrid={false} />

      {/* Biographies (Short & Full with 1-click Copy) — Marble Alabaster */}
      <section className="bg-editorial-grid bg-alabaster py-20 text-carbon">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Short Bio */}
            <div className="rounded-2xl border border-hairline-light bg-travertine p-6 lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold tracking-[0.2em] text-signal uppercase">
                  01 // {locale === "pt" ? "Biografia Curta" : "Short Bio"}
                </span>
                <button
                  type="button"
                  onClick={() => copyText("short", shortBio)}
                  className="inline-flex items-center gap-1.5 rounded bg-carbon px-3 py-1.5 font-mono text-[10px] tracking-wider text-alabaster uppercase hover:bg-signal hover:text-obsidian"
                >
                  {copiedKey === "short" ? (
                    <>
                      <Check className="h-3 w-3" /> {locale === "pt" ? "Copiado" : "Copied"}
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> {locale === "pt" ? "Copiar" : "Copy"}
                    </>
                  )}
                </button>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-carbon/85 sm:text-base">
                {shortBio}
              </p>

              <div className="mt-6 border-t border-hairline-light pt-5">
                <div className="font-mono text-[10px] font-semibold tracking-[0.18em] text-muted-light uppercase">
                  {locale === "pt" ? "Principais Palcos (Mídia Kit)" : "Main Stages"}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {MAIN_SHOWS.map((s) => (
                    <div
                      key={s.name}
                      className="rounded border border-hairline-light bg-alabaster px-3 py-2 text-xs"
                    >
                      <div className="font-semibold text-carbon">{s.name}</div>
                      <div className="font-mono text-[10px] text-signal">{s.crowd}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Full Press Release */}
            <div className="rounded-2xl border border-hairline-light bg-alabaster p-6 shadow-sm lg:col-span-7">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold tracking-[0.2em] text-signal uppercase">
                  02 // {locale === "pt" ? "Release Oficial Completo" : "Full Press Release"}
                </span>
                <button
                  type="button"
                  onClick={() => copyText("full", fullBio)}
                  className="inline-flex items-center gap-1.5 rounded bg-carbon px-3 py-1.5 font-mono text-[10px] tracking-wider text-alabaster uppercase hover:bg-signal hover:text-obsidian"
                >
                  {copiedKey === "full" ? (
                    <>
                      <Check className="h-3 w-3" /> {locale === "pt" ? "Copiado" : "Copied"}
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> {locale === "pt" ? "Copiar Texto" : "Copy Text"}
                    </>
                  )}
                </button>
              </div>

              <div className="mt-5 space-y-4 text-sm leading-relaxed text-carbon/85 sm:text-base">
                {(locale === "pt" ? DUACE_BRAND.fullBioPt : DUACE_BRAND.fullBioEn).map(
                  (para, i) => (
                    <p key={i}>{para}</p>
                  )
                )}
              </div>

              <div className="mt-6 border-t border-hairline-light pt-4">
                <div className="font-mono text-[10px] font-semibold tracking-[0.18em] text-muted-light uppercase">
                  {locale === "pt"
                    ? "Colaborações, Mesmo Palco & Eventos"
                    : "Collaborations, Same Stages & Events"}
                </div>
                <p className="mt-2 font-mono text-xs leading-relaxed text-carbon/80">
                  {VERIFIED_COLLABORATORS.join(" • ")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Official Press Photos with Individual Download — Stage Obsidian */}
      <section className="border-t border-white/10 bg-obsidian py-20 text-silver">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.2em] text-signal uppercase">
                <ImageIcon className="h-3.5 w-3.5" />
                <span>03 // {locale === "pt" ? "Fotografias Oficiais" : "Official Press Photos"}</span>
              </div>
              <h2 className="mt-2 font-display text-3xl font-bold text-alabaster">
                {locale === "pt"
                  ? "Alta resolução pronta para flyers e matérias."
                  : "High-resolution assets ready for flyers & press."}
              </h2>
            </div>

            <div className="flex flex-wrap gap-2 font-mono text-[11px]">
              {(
                [
                  { id: "all", pt: "Todas", en: "All" },
                  { id: "editorial", pt: "Editorial", en: "Editorial" },
                  { id: "stage", pt: "Palco", en: "Stage" },
                  { id: "studio", pt: "Estúdio/Deck", en: "Booth" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPhotoFilter(tab.id)}
                  className={`rounded border px-3 py-1.5 uppercase transition-colors ${
                    photoFilter === tab.id
                      ? "border-signal bg-signal text-obsidian font-semibold"
                      : "border-white/15 bg-graphite text-silver hover:border-white/35"
                  }`}
                >
                  {locale === "pt" ? tab.pt : tab.en}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {filteredPhotos.map((photo) => (
              <div
                key={photo.id}
                className="overflow-hidden rounded-xl border border-white/10 bg-graphite"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-obsidian">
                  <Image
                    src={photo.src}
                    alt={locale === "pt" ? photo.titlePt : photo.titleEn}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover object-top"
                  />
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between font-mono text-[10px] text-muted-dark">
                    <span>{photo.orientation}</span>
                    <span className="text-signal">{photo.resolution}</span>
                  </div>
                  <div className="mt-1 truncate text-xs font-semibold text-alabaster">
                    {locale === "pt" ? photo.titlePt : photo.titleEn}
                  </div>
                  <a
                    href={photo.src}
                    download={photo.downloadName}
                    className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-white/15 bg-obsidian py-2 font-mono text-[11px] text-alabaster uppercase transition-colors hover:border-signal hover:text-signal"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {locale === "pt" ? "Baixar JPG" : "Download JPG"}
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Official Logos PNG Download — Studio Graphite */}
      <section className="border-t border-white/10 bg-graphite py-20 text-silver">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.2em] text-signal uppercase">
            <Layers className="h-3.5 w-3.5" />
            <span>04 // {locale === "pt" ? "Logotipos Oficiais (PNG)" : "Official Logos (PNG)"}</span>
          </div>
          <h2 className="mt-2 font-display text-3xl font-bold text-alabaster">
            {locale === "pt"
              ? "Identidade visual pronta para aplicação."
              : "Brand marks ready for event artwork."}
          </h2>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PRESS_LOGOS_ARCHIVE.map((logo) => (
              <div
                key={logo.id}
                className="overflow-hidden rounded-xl border border-white/10 bg-obsidian"
              >
                <div
                  className={`flex h-36 items-center justify-center p-6 ${
                    logo.darkBg ? "bg-obsidian" : "bg-alabaster"
                  }`}
                >
                  <Image
                    src={logo.src}
                    alt={locale === "pt" ? logo.titlePt : logo.titleEn}
                    width={220}
                    height={54}
                    className="max-h-14 w-auto object-contain"
                  />
                </div>
                <div className="p-4">
                  <div className="text-xs font-medium text-alabaster">
                    {locale === "pt" ? logo.titlePt : logo.titleEn}
                  </div>
                  <a
                    href={logo.src}
                    download={logo.downloadName}
                    className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-white/15 bg-graphite py-2 font-mono text-[11px] text-alabaster uppercase transition-colors hover:border-signal hover:text-signal"
                  >
                    <Download className="h-3.5 w-3.5" />
                    PNG
                  </a>
                </div>
              </div>
            ))}
          </div>

          {/* Key Releases & Press Reference Table */}
          <div className="mt-16 grid gap-8 lg:grid-cols-12">
            <div className="rounded-2xl border border-white/10 bg-obsidian p-6 lg:col-span-7">
              <div className="font-mono text-[11px] font-semibold tracking-[0.2em] text-signal uppercase">
                05 // {locale === "pt" ? "Principais Lançamentos & YouTube" : "Key Releases & YouTube"}
              </div>
              <div className="mt-4 divide-y divide-white/8">
                {FEATURED_RELEASES.slice(0, 8).map((rel) => (
                  <div
                    key={rel.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Image
                        src={rel.cover}
                        alt={rel.title}
                        width={40}
                        height={40}
                        className="h-10 w-10 shrink-0 rounded object-cover"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-alabaster">
                          {rel.title} <span className="font-mono text-xs text-muted-dark">({rel.year})</span>
                        </div>
                        <div className="truncate text-xs text-muted-dark">{rel.artists}</div>
                      </div>
                    </div>
                    <a
                      href={rel.youtubeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 rounded border border-white/12 px-2.5 py-1.5 font-mono text-[10px] text-signal uppercase hover:border-signal"
                    >
                      <Play className="h-3 w-3 fill-current" /> YouTube
                    </a>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-obsidian p-6 lg:col-span-5">
              <div>
                <div className="font-mono text-[11px] font-semibold tracking-[0.2em] text-bronze-soft uppercase">
                  06 // {locale === "pt" ? "Imprensa & Booking" : "Press & Booking"}
                </div>
                <div className="mt-4 space-y-3">
                  {VERIFIED_PRESS.map((pr) => (
                    <div key={pr.outlet} className="border-b border-white/8 pb-3">
                      <div className="font-mono text-[10px] font-semibold text-signal uppercase">
                        {pr.outlet}
                      </div>
                      <div className="mt-1 text-xs text-silver/80">{pr.headline}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 space-y-2.5 pt-4">
                <a
                  href={`mailto:${DUACE_BRAND.bookingEmail}`}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-alabaster py-3 text-xs font-semibold tracking-wider text-carbon uppercase hover:bg-white"
                >
                  <Mail className="h-4 w-4" /> {DUACE_BRAND.bookingEmail}
                </a>
                <a
                  href={DUACE_BRAND.bookingWhatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-signal/50 bg-signal/15 py-3 font-mono text-xs font-semibold text-signal uppercase hover:bg-signal hover:text-obsidian"
                >
                  <MessageCircle className="h-4 w-4" /> WhatsApp: {DUACE_BRAND.bookingWhatsappDisplay}
                </a>
                <Link
                  href="/contact"
                  className="inline-flex w-full items-center justify-center gap-1.5 pt-2 font-mono text-[11px] text-muted-dark hover:text-alabaster"
                >
                  {locale === "pt" ? "Abrir formulário completo de booking" : "Open full booking form"}
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

