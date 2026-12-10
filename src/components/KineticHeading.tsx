"use client";

import React from "react";
import { motion } from "framer-motion";

interface KineticHeadingProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  theme?: "dark" | "light";
  className?: string;
}

export function KineticHeading({
  eyebrow,
  title,
  subtitle,
  theme = "dark",
  className = "",
}: KineticHeadingProps) {
  const isDark = theme === "dark";

  return (
    <div
      className={`mx-auto flex max-w-4xl flex-col items-center text-center ${className}`}
      style={{ perspective: "900px" }}
    >
      {eyebrow && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 rounded-full border border-signal/35 bg-signal/10 px-4 py-1 font-mono text-[10px] font-semibold tracking-[0.22em] text-signal uppercase"
        >
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-signal" />
          {eyebrow}
        </motion.div>
      )}

      <motion.h2
        initial={{ opacity: 0, rotateX: -52, y: 24 }}
        whileInView={{ opacity: 1, rotateX: 0, y: 0 }}
        viewport={{ once: true, amount: 0.45 }}
        transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
        style={{ transformOrigin: "50% 0%" }}
        className={`mt-4 font-display text-4xl font-extrabold leading-[0.98] tracking-tight sm:text-5xl lg:text-6xl ${
          isDark ? "text-alabaster" : "text-carbon"
        }`}
      >
        {title}
      </motion.h2>

      {subtitle && (
        <motion.p
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.6, delay: 0.12 }}
          className={`mt-4 max-w-2xl text-sm leading-relaxed sm:text-base ${
            isDark ? "text-muted-dark" : "text-muted-light"
          }`}
        >
          {subtitle}
        </motion.p>
      )}
    </div>
  );
}

