"use client";

import React from "react";
import { useAppPreferences } from "@/lib/i18n";

interface BrandMark {
  id: string;
  name: string;
  sublabelPt: string;
  sublabelEn: string;
  accent: string;
  renderSvg: () => React.ReactNode;
}

export const PARTNER_BRANDS: BrandMark[] = [
  {
    id: "latin-grammys",
    name: "Latin GRAMMYs",
    sublabelPt: "Academia Latina da Gravação",
    sublabelEn: "The Latin Recording Academy",
    accent: "#D4AF37",
    renderSvg: () => (
      <svg viewBox="0 0 220 56" className="h-10 w-auto" fill="none">
        {/* Stylized Gramophone Horn + Base */}
        <g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M24 38h20v4H24z" fill="currentColor" opacity="0.2" />
          <path d="M28 38v-5h12v5" />
          <path d="M34 33c0-7 4-13 11-18" />
          <ellipse cx="45" cy="15" rx="6.5" ry="9" transform="rotate(-32 45 15)" fill="currentColor" opacity="0.16" />
          <path d="M25 33h18" />
        </g>
        <text x="64" y="25" fill="currentColor" fontSize="11" fontWeight="600" letterSpacing="2.4" fontFamily="serif">
          LATIN
        </text>
        <text x="64" y="42" fill="currentColor" fontSize="17" fontWeight="800" letterSpacing="1.8" fontFamily="sans-serif">
          GRAMMYs
        </text>
      </svg>
    ),
  },
  {
    id: "universal-music",
    name: "Universal Music",
    sublabelPt: "Gravadora Global",
    sublabelEn: "Global Record Label",
    accent: "#EAE8E3",
    renderSvg: () => (
      <svg viewBox="0 0 220 56" className="h-10 w-auto" fill="none">
        <g stroke="currentColor" strokeWidth="1.5">
          <circle cx="30" cy="28" r="14" />
          <ellipse cx="30" cy="28" rx="6.5" ry="14" />
          <path d="M16 28h28M18.5 21h23M18.5 35h23" />
        </g>
        <text x="54" y="26" fill="currentColor" fontSize="15.5" fontWeight="800" letterSpacing="2.2" fontFamily="sans-serif">
          UNIVERSAL
        </text>
        <text x="54" y="40" fill="currentColor" opacity="0.72" fontSize="9.5" fontWeight="600" letterSpacing="3.4" fontFamily="sans-serif">
          MUSIC GROUP
        </text>
      </svg>
    ),
  },
  {
    id: "warner-chappell",
    name: "Warner Chappell",
    sublabelPt: "Editora Musical",
    sublabelEn: "Music Publishing",
    accent: "#3B82F6",
    renderSvg: () => (
      <svg viewBox="0 0 230 56" className="h-10 w-auto" fill="none">
        {/* Stylized W-Wave Emblem */}
        <path
          d="M16 18l6 20 6-13 6 13 6-20"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text x="52" y="26" fill="currentColor" fontSize="14" fontWeight="800" letterSpacing="1.6" fontFamily="sans-serif">
          WARNER
        </text>
        <text x="52" y="40" fill="currentColor" opacity="0.78" fontSize="11" fontWeight="600" letterSpacing="2.4" fontFamily="sans-serif">
          CHAPPELL MUSIC
        </text>
      </svg>
    ),
  },
  {
    id: "sony-music",
    name: "Sony Music",
    sublabelPt: "Gravadora Global",
    sublabelEn: "Global Record Label",
    accent: "#EF4444",
    renderSvg: () => (
      <svg viewBox="0 0 210 56" className="h-10 w-auto" fill="none">
        {/* Precision Wave S-Emblem */}
        <circle cx="28" cy="28" r="13" stroke="currentColor" strokeWidth="1.6" opacity="0.85" />
        <path d="M22 33c3-6 9-6 12-12" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        <text x="52" y="29" fill="currentColor" fontSize="19" fontWeight="700" letterSpacing="3.2" fontFamily="serif">
          SONY
        </text>
        <text x="53" y="42" fill="currentColor" opacity="0.74" fontSize="10" fontWeight="600" letterSpacing="4.2" fontFamily="sans-serif">
          MUSIC
        </text>
      </svg>
    ),
  },
  {
    id: "festival-gramado",
    name: "Festival de Gramado",
    sublabelPt: "Melhor Filme • Kikito",
    sublabelEn: "Best Film • Kikito",
    accent: "#D2AD72",
    renderSvg: () => (
      <svg viewBox="0 0 230 56" className="h-10 w-auto" fill="none">
        {/* Minimalist Kikito Trophy Silhouette */}
        <g stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="28" cy="16" r="5" fill="currentColor" opacity="0.22" />
          <path d="M21 23l7 3 7-3M28 21v17M22 41h12" />
          <path d="M20 12l2 2M36 12l-2 2M28 8v2" />
        </g>
        <text x="48" y="25" fill="currentColor" opacity="0.78" fontSize="9.5" fontWeight="600" letterSpacing="2.4" fontFamily="sans-serif">
          FESTIVAL DE CINEMA DE
        </text>
        <text x="48" y="41" fill="currentColor" fontSize="16" fontWeight="800" letterSpacing="2.2" fontFamily="sans-serif">
          GRAMADO
        </text>
      </svg>
    ),
  },
  {
    id: "oscars",
    name: "The Oscars",
    sublabelPt: "Academia • Cinema",
    sublabelEn: "The Academy • Cinema",
    accent: "#E5C158",
    renderSvg: () => (
      <svg viewBox="0 0 210 56" className="h-10 w-auto" fill="none">
        {/* Minimalist Oscar Statuette Silhouette */}
        <g fill="currentColor">
          <circle cx="30" cy="13" r="3.4" />
          <path d="M25.5 18.5h9l-1.6 18.5h-5.8l-1.6-18.5Z" opacity="0.9" />
          <rect x="23" y="38" width="14" height="4.5" rx="1" />
        </g>
        <text x="52" y="23" fill="currentColor" opacity="0.72" fontSize="8.5" fontWeight="600" letterSpacing="3.4" fontFamily="sans-serif">
          THE ACADEMY
        </text>
        <text x="52" y="40" fill="currentColor" fontSize="18" fontWeight="800" letterSpacing="3" fontFamily="serif">
          OSCARS
        </text>
      </svg>
    ),
  },
  {
    id: "netflix",
    name: "Netflix",
    sublabelPt: "Noites Alienígenas",
    sublabelEn: "Alien Nights",
    accent: "#E50914",
    renderSvg: () => (
      <svg viewBox="0 0 180 56" className="h-10 w-auto" fill="none">
        <text
          x="90"
          y="37"
          textAnchor="middle"
          fill="currentColor"
          fontSize="26"
          fontWeight="900"
          letterSpacing="3.8"
          fontFamily="sans-serif"
        >
          NETFLIX
        </text>
      </svg>
    ),
  },
];

export function PartnerBrandsShowcase({
  theme = "dark",
  showGrid = false,
}: {
  theme?: "dark" | "light";
  showGrid?: boolean;
}) {
  const { locale } = useAppPreferences();
  const isDark = theme === "dark";

  return (
    <section
      id="brands"
      className={`relative overflow-hidden border-y py-10 text-center ${
        isDark
          ? "border-white/8 bg-obsidian text-alabaster"
          : "border-hairline-light bg-travertine text-carbon"
      }`}
    >
      <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
        <p
          className={`font-mono text-[10px] font-medium tracking-[0.28em] uppercase ${
            isDark ? "text-muted-dark" : "text-muted-light"
          }`}
        >
          {locale === "pt"
            ? "Gravadoras, Premiações & Instituições"
            : "Labels, Awards & Global Institutions"}
        </p>
      </div>

      {/* Clean Infinite Seamless Orbital Marquee */}
      <div className="relative mt-7 overflow-hidden py-2">
        <div
          className={`pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r ${
            isDark ? "from-obsidian to-transparent" : "from-travertine to-transparent"
          }`}
        />
        <div
          className={`pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l ${
            isDark ? "from-obsidian to-transparent" : "from-travertine to-transparent"
          }`}
        />

        <div className="animate-orb-marquee flex items-center gap-12 sm:gap-16">
          {[...PARTNER_BRANDS, ...PARTNER_BRANDS].map((brand, idx) => (
            <div
              key={`${brand.id}-${idx}`}
              title={brand.name}
              className={`group flex h-14 shrink-0 items-center justify-center transition-all duration-300 ${
                isDark
                  ? "text-alabaster/55 hover:text-alabaster"
                  : "text-carbon/60 hover:text-carbon"
              }`}
            >
              <div className="transition-transform duration-300 group-hover:scale-105">
                {brand.renderSvg()}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Optional Minimal Centered Row (used only on Press Kit) */}
      {showGrid && (
        <div className="mx-auto mt-8 max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-center gap-3">
            {PARTNER_BRANDS.map((brand) => (
              <div
                key={brand.id}
                className={`rounded-full border px-4 py-1.5 font-mono text-[10px] tracking-[0.14em] uppercase ${
                  isDark
                    ? "border-white/10 bg-graphite/60 text-silver/80"
                    : "border-carbon/12 bg-alabaster text-carbon/80"
                }`}
              >
                {brand.name}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
