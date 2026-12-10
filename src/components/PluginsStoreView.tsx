"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Check, Cpu, KeyRound, Laptop, ShoppingBag } from "lucide-react";
import { STORE_PLUGINS_CATALOG } from "@/data/store";
import { CURATED_LOGOS } from "@/data/duace";
import { useAppPreferences } from "@/lib/i18n";
import { useStore } from "@/lib/store-context";

export function PluginsStoreView() {
  const { locale, formatPrice } = useAppPreferences();
  const { addPluginToCart } = useStore();

  return (
    <div className="pt-16">
      <section className="relative overflow-hidden bg-obsidian pb-16 pt-20 text-silver">
        <div className="bg-led-matrix absolute inset-0 opacity-30" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.22em] text-signal uppercase">
                <Cpu className="h-3.5 w-3.5" />
                <span>DUACE AUDIO SOFTWARE // PLUGINS</span>
              </div>
              <h1 className="mt-4 font-display text-4xl font-bold leading-[1.03] tracking-tight text-alabaster sm:text-6xl">
                {locale === "pt"
                  ? "Ferramentas de estúdio com DNA de palco."
                  : "Studio plugins forged on main-stage sound systems."}
              </h1>
              <p className="mt-4 max-w-2xl text-base text-muted-dark">
                {locale === "pt"
                  ? "Infraestrutura completa para distribuição de plugins VST3 / AU / AAX com versionamento, chaves de ativação por dispositivo e downloads protegidos na Área do Cliente."
                  : "Complete VST3 / AU / AAX plugin storefront with semantic versioning, device-bound activation keys, and protected Client Area downloads."}
              </p>
            </div>
            <Link
              href="/beats"
              className="inline-flex items-center gap-2 self-start rounded-md border border-white/15 bg-graphite px-4 py-2.5 font-mono text-xs tracking-wider text-alabaster uppercase hover:border-signal hover:text-signal lg:self-auto"
            >
              {locale === "pt" ? "Ir para Loja de Beats" : "Go to Beats Store"}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Plugin Cards */}
          <div className="mt-14 grid gap-8 lg:grid-cols-2">
            {STORE_PLUGINS_CATALOG.map((plugin) => {
              const isSignal = plugin.accentColor === "signal";
              return (
                <article
                  key={plugin.id}
                  className="hardware-panel flex flex-col justify-between overflow-hidden rounded-2xl"
                >
                  {/* Visual Hardware Faceplate Preview */}
                  <div className="border-b border-white/10 bg-obsidian p-6">
                    <div className="flex items-center justify-between font-mono text-[10px] tracking-widest text-muted-dark uppercase">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            isSignal ? "bg-signal" : "bg-bronze"
                          }`}
                        />
                        {plugin.category}
                      </span>
                      <span>v{plugin.latestVersion} • {plugin.formats.join(" / ")}</span>
                    </div>

                    <div className="mt-5 flex items-center justify-between">
                      <h2 className="font-display text-2xl font-bold tracking-tight text-alabaster sm:text-3xl">
                        {plugin.name}
                      </h2>
                      <Image
                        src={CURATED_LOGOS.emblemLight}
                        alt="DUACE"
                        width={84}
                        height={20}
                        className="h-4 w-auto object-contain opacity-80"
                      />
                    </div>

                    {/* Hardware Dials Visual */}
                    <div className="mt-6 grid grid-cols-4 gap-3 rounded-xl border border-white/10 bg-graphite/90 p-4">
                      {plugin.knobs.map((k) => (
                        <div key={k.label} className="text-center">
                          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border-2 border-white/15 bg-obsidian shadow-inner">
                            <span
                              className={`font-mono text-xs font-bold ${
                                isSignal ? "text-signal" : "text-bronze-soft"
                              }`}
                            >
                              {k.value}
                            </span>
                          </div>
                          <div className="mt-2 font-mono text-[9px] tracking-wider text-muted-dark uppercase">
                            {k.label}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Product Info */}
                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <p className="text-sm font-medium text-alabaster">
                        {locale === "pt" ? plugin.taglinePt : plugin.taglineEn}
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-muted-dark">
                        {locale === "pt" ? plugin.descriptionPt : plugin.descriptionEn}
                      </p>

                      <ul className="mt-5 space-y-1.5 text-xs text-silver/85">
                        {(locale === "pt" ? plugin.featuresPt : plugin.featuresEn)
                          .slice(0, 3)
                          .map((feat) => (
                            <li key={feat} className="flex items-start gap-2">
                              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-signal" />
                              <span>{feat}</span>
                            </li>
                          ))}
                      </ul>

                      <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-white/10 pt-4 font-mono text-[10px] text-muted-dark">
                        <span className="inline-flex items-center gap-1">
                          <Laptop className="h-3.5 w-3.5 text-signal" /> macOS &amp; Windows
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <KeyRound className="h-3.5 w-3.5 text-bronze-soft" />{" "}
                          {plugin.maxActivations} {locale === "pt" ? "dispositivos" : "devices"}
                        </span>
                      </div>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
                      <div>
                        <div className="font-mono text-[10px] text-muted-dark uppercase">
                          {locale === "pt" ? "Licença Vitalícia" : "Perpetual License"}
                        </div>
                        <div className="font-mono text-2xl font-bold text-alabaster">
                          {formatPrice(plugin.priceBrl, plugin.priceUsd)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/plugins/${plugin.slug}`}
                          className="rounded-md border border-white/15 bg-obsidian px-4 py-2.5 font-mono text-xs text-silver uppercase hover:border-alabaster hover:text-alabaster"
                        >
                          {locale === "pt" ? "Especificações" : "Specs"}
                        </Link>
                        <button
                          type="button"
                          onClick={() => addPluginToCart(plugin)}
                          className="inline-flex items-center gap-2 rounded-md bg-signal px-4 py-2.5 font-mono text-xs font-semibold text-obsidian uppercase hover:bg-signal-hover"
                        >
                          <ShoppingBag className="h-3.5 w-3.5" />
                          {locale === "pt" ? "Comprar" : "Buy"}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

