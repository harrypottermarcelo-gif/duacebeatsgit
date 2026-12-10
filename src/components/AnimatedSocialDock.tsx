"use client";

import React from "react";
import { motion } from "framer-motion";
import { Mail, Globe } from "lucide-react";
import { DUACE_BRAND } from "@/data/duace";

interface AnimatedSocialDockProps {
  theme?: "dark" | "light";
  compact?: boolean;
  className?: string;
}

const SOCIAL_ITEMS = [
  {
    id: "instagram",
    label: "Instagram",
    handle: "@duaceoficial",
    href: DUACE_BRAND.instagramUrl,
    accent: "#E1306C",
    svg: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
        <circle cx="12" cy="12" r="4.2" />
        <circle cx="17.6" cy="6.4" r="1" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    id: "youtube",
    label: "YouTube",
    handle: "@Duace",
    href: DUACE_BRAND.youtubeChannelUrl,
    accent: "#FF0033",
    svg: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
        <path d="M21.8 8.001a2.75 2.75 0 0 0-1.94-1.95C18.15 5.6 12 5.6 12 5.6s-6.15 0-7.86.45A2.75 2.75 0 0 0 2.2 8.001C1.75 9.72 1.75 12 1.75 12s0 2.28.45 3.999a2.75 2.75 0 0 0 1.94 1.95C5.85 18.4 12 18.4 12 18.4s6.15 0 7.86-.451a2.75 2.75 0 0 0 1.94-1.95C22.25 14.28 22.25 12 22.25 12s0-2.28-.45-3.999ZM10 14.85V9.15L15.1 12 10 14.85Z" />
      </svg>
    ),
  },
  {
    id: "apple",
    label: "Apple Music",
    handle: "DUACE",
    href: DUACE_BRAND.appleMusicUrl,
    accent: "#FA243C",
    svg: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
        <path d="M18.5 3.2 9.5 5.3v10.1a3.1 3.1 0 1 0 1.8 2.82V9.45l5.4-1.26v5.7a3.1 3.1 0 1 0 1.8 2.82V3.2Z" />
      </svg>
    ),
  },
  {
    id: "spotify",
    label: "Spotify & Links",
    handle: "linktr.ee",
    href: DUACE_BRAND.linktreeUrl,
    accent: "#1DB954",
    svg: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
        <path d="M12 2a10 10 0 1 0 .001 20.001A10 10 0 0 0 12 2Zm4.58 14.42a.75.75 0 0 1-1.03.25c-2.82-1.72-6.37-2.11-10.55-1.15a.75.75 0 0 1-.33-1.46c4.57-1.05 8.5-.6 11.66 1.33a.75.75 0 0 1 .25 1.03Zm1.22-2.72a.94.94 0 0 1-1.29.31c-3.23-1.98-8.15-2.56-11.97-1.4a.94.94 0 0 1-.55-1.8c4.36-1.32 9.78-.68 13.5 1.6a.94.94 0 0 1 .31 1.29Zm.11-2.83C14.04 8.57 7.65 8.36 3.96 9.48a1.12 1.12 0 1 1-.65-2.14c4.24-1.29 11.29-1.04 15.74 1.6a1.12 1.12 0 1 1-1.14 1.93Z" />
      </svg>
    ),
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
    handle: "Booking",
    href: DUACE_BRAND.bookingWhatsappHref,
    accent: "#25D366",
    svg: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />
      </svg>
    ),
  },
  {
    id: "email",
    label: "E-mail",
    handle: "contato@duace.com.br",
    href: `mailto:${DUACE_BRAND.bookingEmail}`,
    accent: "#FF6B00",
    svg: <Mail className="h-5 w-5" />,
  },
  {
    id: "links",
    label: "Hub Oficial",
    handle: "duace.com.br",
    href: DUACE_BRAND.linktreeUrl,
    accent: "#B88B4A",
    svg: <Globe className="h-5 w-5" />,
  },
];

export function AnimatedSocialDock({
  theme = "dark",
  compact = false,
  className = "",
}: AnimatedSocialDockProps) {
  const isDark = theme === "dark";

  return (
    <div className={`flex flex-wrap items-center justify-center gap-3 ${className}`}>
      {SOCIAL_ITEMS.map((item, idx) => (
        <motion.a
          key={item.id}
          href={item.href}
          target={item.href.startsWith("mailto:") ? undefined : "_blank"}
          rel={item.href.startsWith("mailto:") ? undefined : "noreferrer"}
          aria-label={`${item.label} — ${item.handle}`}
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45, delay: idx * 0.05 }}
          whileHover={{ y: -6, scale: 1.09 }}
          whileTap={{ scale: 0.94 }}
          className={`group relative flex items-center justify-center rounded-full border transition-all duration-300 ${
            compact ? "h-11 w-11" : "h-13 w-13"
          } ${
            isDark
              ? "border-white/15 bg-graphite/90 text-alabaster hover:border-signal hover:bg-obsidian"
              : "border-carbon/15 bg-alabaster text-carbon hover:border-signal hover:bg-carbon hover:text-alabaster"
          }`}
        >
          {/* Animated orbital sonar pulse on hover */}
          <span
            className="pointer-events-none absolute inset-0 rounded-full border border-signal/0 opacity-0 transition-all duration-300 group-hover:animate-orb-sonar group-hover:border-signal/70 group-hover:opacity-100"
            style={{ borderColor: item.accent }}
          />

          {/* Subtle ambient glow */}
          <span
            className="pointer-events-none absolute inset-0 rounded-full opacity-0 blur-md transition-opacity duration-300 group-hover:opacity-35"
            style={{ backgroundColor: item.accent }}
          />

          {/* Animated icon */}
          <span className="relative z-10 transition-transform duration-300 group-hover:rotate-[-8deg] group-hover:scale-110">
            {item.svg}
          </span>

          {/* Floating tooltip label */}
          <span
            className={`pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider uppercase opacity-0 shadow-lg transition-all duration-200 group-hover:-top-10 group-hover:opacity-100 ${
              isDark ? "bg-alabaster text-carbon" : "bg-carbon text-alabaster"
            }`}
          >
            {item.label}
          </span>
        </motion.a>
      ))}
    </div>
  );
}

