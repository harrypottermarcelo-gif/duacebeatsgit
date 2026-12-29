"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  Check,
  Cpu,
  Download,
  History,
  KeyRound,
  Laptop,
  Pause,
  Play,
  ShieldCheck,
  ShoppingBag,
  Sliders,
} from "lucide-react";
import type { StorePlugin } from "@/data/store";
import { CURATED_LOGOS } from "@/data/duace";
import { useAppPreferences } from "@/lib/i18n";
import { IS_PANEL_ENABLED } from "@/lib/demo-mode";
import { useStore } from "@/lib/store-context";

function makeSaturationCurve(amount: number) {
  const k = Math.max(1, amount * 1.4);
  const n = 2048;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
  }
  return curve;
}

export function PluginDetailView({ plugin }: { plugin: StorePlugin }) {
  const { locale, formatPrice } = useAppPreferences();
  const { addPluginToCart } = useStore();

  // Interactive parameter sliders for tactile UI & live Web Audio DSP demonstration
  const [knobValues, setKnobValues] = useState<number[]>(plugin.knobs.map((k) => k.value));
  const [dspPlaying, setDspPlaying] = useState(false);
  const [bypassed, setBypassed] = useState(false);
  const [testKey, setTestKey] = useState("DUACE-XXXX-XXXX-XXXX");
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const paramsRef = useRef<{ knobs: number[]; bypass: boolean }>({
    knobs: plugin.knobs.map((k) => k.value),
    bypass: false,
  });

  useEffect(() => {
    paramsRef.current = { knobs: knobValues, bypass: bypassed };
  }, [knobValues, bypassed]);

  const stopDspDemo = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setDspPlaying(false);
  };

  useEffect(() => {
    return () => {
      stopDspDemo();
    };
  }, []);

  const toggleDspDemo = () => {
    if (dspPlaying) {
      stopDspDemo();
      return;
    }

    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;

    const ctx = new Ctx();
    audioCtxRef.current = ctx;
    setDspPlaying(true);

    const isSubForge = plugin.slug === "duace-sub-forge";
    const subNotes = [55.0, 55.0, 65.41, 49.0]; // A1, A1, C2, G1
    const voxNotes = [220.0, 261.63, 329.63, 293.66]; // A3, C4, E4, D4
    let step = 0;

    const triggerNote = () => {
      if (!audioCtxRef.current) return;
      const now = ctx.currentTime;
      const { knobs, bypass } = paramsRef.current;

      const osc = ctx.createOscillator();
      const shaper = ctx.createWaveShaper();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      if (isSubForge) {
        const subWeight = (knobs[0] ?? 78) / 100;
        const drive = knobs[1] ?? 64;
        const monoFreq = Math.max(40, knobs[2] ?? 110);
        const punch = (knobs[3] ?? 52) / 100;

        osc.type = "sine";
        const baseFreq = subNotes[step % subNotes.length];
        osc.frequency.setValueAtTime(bypass ? baseFreq : baseFreq * (1 + punch * 0.8), now);
        osc.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.08);

        shaper.curve = bypass ? makeSaturationCurve(0) : makeSaturationCurve(drive);
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(bypass ? 320 : 120 + monoFreq * 2.4, now);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(bypass ? 0.22 : 0.16 + subWeight * 0.22, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      } else {
        const comp = (knobs[0] ?? 68) / 100;
        const air = (knobs[1] ?? 46) / 100;
        const deEss = (knobs[2] ?? 38) / 100;

        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(voxNotes[step % voxNotes.length], now);

        shaper.curve = makeSaturationCurve(bypass ? 0 : comp * 22);
        filter.type = "highshelf";
        filter.frequency.setValueAtTime(2400, now);
        filter.gain.setValueAtTime(bypass ? 0 : air * 14 - deEss * 5, now);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(bypass ? 0.1 : 0.1 + comp * 0.1, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      }

      osc.connect(shaper);
      shaper.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.45);
      step += 1;
    };

    triggerNote();
    timerRef.current = setInterval(triggerNote, 480);
  };

  const handleVerifyTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifyMsg("...");
    try {
      const res = await fetch("/api/plugin-licensing/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          licenseKey: testKey,
          pluginSlug: plugin.slug,
          deviceHash: "browser-demo-device-fingerprint",
        }),
      });
      const data = await res.json();
      setVerifyMsg(data.note || data.error || "Checked.");
    } catch {
      setVerifyMsg("Erro de rede.");
    }
  };

  return (
    <div className="bg-obsidian pb-28 pt-24 text-silver">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Link
          href="/plugins"
          className="inline-flex items-center gap-2 font-mono text-xs tracking-wider text-muted-dark uppercase hover:text-signal"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {locale === "pt" ? "Voltar para Plugins" : "Back to Plugins"}
        </Link>

        <div className="mt-6 grid gap-8 lg:grid-cols-12">
          {/* Interactive Hardware Plugin UI Faceplate */}
          <div className="hardware-panel rounded-2xl p-6 sm:p-8 lg:col-span-7">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="font-mono text-[11px] tracking-[0.2em] text-signal uppercase">
                {plugin.category} // v{plugin.latestVersion}
              </div>
              <Image
                src={CURATED_LOGOS.emblemLight}
                alt="DUACE"
                width={90}
                height={21}
                className="h-4 w-auto object-contain"
              />
            </div>

            <h1 className="mt-5 font-display text-3xl font-bold text-alabaster sm:text-5xl">
              {plugin.name}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-silver/80 sm:text-base">
              {locale === "pt" ? plugin.descriptionPt : plugin.descriptionEn}
            </p>

            {/* Interactive Controls + Real Web Audio DSP Demo */}
            <div className="mt-8 rounded-2xl border border-white/12 bg-obsidian p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 font-mono text-[10px] tracking-widest text-muted-dark uppercase">
                  <Sliders className="h-3.5 w-3.5 text-signal" />
                  <span>
                    {locale === "pt"
                      ? "DEMONSTRAÇÃO DSP AO VIVO — AJUSTE OS CONTROLES"
                      : "LIVE WEB AUDIO DSP DEMO — ADJUST CONTROLS"}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBypassed((b) => !b)}
                    className={`rounded-full border px-3 py-1 font-mono text-[10px] font-semibold uppercase transition-colors ${
                      bypassed
                        ? "border-bronze bg-bronze/20 text-bronze-soft"
                        : "border-white/15 bg-graphite text-silver hover:border-white/30"
                    }`}
                  >
                    {bypassed ? "BYPASS: ON" : "A/B ACTIVE"}
                  </button>
                  <button
                    type="button"
                    onClick={toggleDspDemo}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 font-mono text-[10px] font-bold uppercase transition-colors ${
                      dspPlaying
                        ? "bg-alabaster text-carbon"
                        : "bg-signal text-obsidian hover:bg-signal-hover"
                    }`}
                  >
                    {dspPlaying ? (
                      <>
                        <Pause className="h-3 w-3 fill-current" />
                        {locale === "pt" ? "Pausar Demo" : "Stop Demo"}
                      </>
                    ) : (
                      <>
                        <Play className="h-3 w-3 fill-current" />
                        {locale === "pt" ? "Ouvir Demo DSP" : "Play DSP Demo"}
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                {plugin.knobs.map((k, idx) => (
                  <div key={k.label} className="rounded-xl border border-white/8 bg-graphite p-4">
                    <div className="flex items-center justify-between font-mono text-xs">
                      <span className="text-muted-dark">{k.label}</span>
                      <span className="font-semibold text-signal">
                        {knobValues[idx]} {k.unit}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={k.unit === "Hz" ? 200 : 100}
                      value={knobValues[idx]}
                      onChange={(e) => {
                        const next = [...knobValues];
                        next[idx] = Number(e.target.value);
                        setKnobValues(next);
                      }}
                      className="mt-3 w-full accent-signal"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Purchase + Compatibility Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-white/12 bg-graphite p-6 lg:col-span-5">
            <div>
              <div className="flex items-baseline justify-between border-b border-white/10 pb-4">
                <div>
                  <div className="font-mono text-[10px] tracking-widest text-muted-dark uppercase">
                    {locale === "pt" ? "Licença Vitalícia" : "Perpetual License"}
                  </div>
                  <div className="mt-1 font-mono text-4xl font-bold text-alabaster">
                    {formatPrice(plugin.priceBrl, plugin.priceUsd)}
                  </div>
                </div>
                <span className="rounded bg-signal/15 px-2.5 py-1 font-mono text-[10px] text-signal uppercase">
                  {plugin.formats.join(" • ")}
                </span>
              </div>

              <div className="mt-5 space-y-2.5 text-xs text-silver/85">
                <div className="flex items-center gap-2">
                  <Laptop className="h-4 w-4 text-signal" />
                  <span>{plugin.osSupport.join(" / ")}</span>
                </div>
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-bronze-soft" />
                  <span>
                    {locale === "pt"
                      ? `Ativação por chave em até ${plugin.maxActivations} máquinas`
                      : `License key activation on up to ${plugin.maxActivations} machines`}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Download className="h-4 w-4 text-signal" />
                  <span>
                    {locale === "pt"
                      ? "Atualizações menores incluídas na Área do Cliente"
                      : "Minor updates included inside Client Area"}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => addPluginToCart(plugin)}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-md bg-signal py-3.5 font-mono text-xs font-semibold tracking-wider text-obsidian uppercase hover:bg-signal-hover"
              >
                <ShoppingBag className="h-4 w-4" />
                {locale === "pt" ? "Adicionar Plugin ao Carrinho" : "Add Plugin to Cart"}
              </button>
            </div>

            {/* Live Device License Verification Endpoint Tester */}
            <form
              onSubmit={handleVerifyTest}
              className="mt-6 rounded-xl border border-white/10 bg-obsidian p-4"
            >
              <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-widest text-bronze-soft uppercase">
                <ShieldCheck className="h-3.5 w-3.5" />
                API /api/plugin-licensing/verify
              </div>
              <div className="mt-2.5 flex gap-2">
                <input
                  type="text"
                  value={testKey}
                  onChange={(e) => setTestKey(e.target.value)}
                  className="min-w-0 flex-1 rounded border border-white/15 bg-graphite px-2.5 py-1.5 font-mono text-xs text-alabaster outline-none focus:border-signal"
                />
                <button
                  type="submit"
                  className="rounded bg-alabaster px-3 py-1.5 font-mono text-[10px] font-semibold text-carbon uppercase hover:bg-white"
                >
                  {locale === "pt" ? "Validar" : "Verify"}
                </button>
              </div>
              {verifyMsg && (
                <p className="mt-2 font-mono text-[10px] leading-relaxed text-muted-dark">
                  {verifyMsg}
                </p>
              )}
            </form>
          </div>
        </div>

        {/* Features, Requirements, Install Guide */}
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-graphite p-6">
            <div className="flex items-center gap-2 font-mono text-xs text-signal uppercase">
              <Cpu className="h-4 w-4" />
              {locale === "pt" ? "Funcionalidades" : "Key Features"}
            </div>
            <ul className="mt-4 space-y-2.5 text-sm text-silver/85">
              {(locale === "pt" ? plugin.featuresPt : plugin.featuresEn).map((f) => (
                <li key={f} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-signal" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-white/10 bg-graphite p-6">
            <div className="font-mono text-xs text-signal uppercase">
              {locale === "pt" ? "Requisitos & Instalação" : "Requirements & Installation"}
            </div>
            <ul className="mt-4 space-y-2 text-xs text-muted-dark">
              {(locale === "pt" ? plugin.requirementsPt : plugin.requirementsEn).map((r) => (
                <li key={r}>• {r}</li>
              ))}
            </ul>
            <ol className="mt-5 space-y-2 border-t border-white/10 pt-4 text-xs text-silver/85">
              {(locale === "pt" ? plugin.installStepsPt : plugin.installStepsEn).map((s, i) => (
                <li key={s}>
                  <span className="mr-2 font-mono text-signal">0{i + 1}.</span>
                  {s}
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Versions, Changelog & Protected Downloads (PARTE 4 — PLUGINS) */}
        <div className="mt-6 rounded-2xl border border-white/10 bg-graphite p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div className="flex items-center gap-2 font-mono text-xs text-signal uppercase">
              <History className="h-4 w-4" />
              {locale === "pt"
                ? "Versões, Atualizações & Downloads"
                : "Versions, Changelog & Downloads"}
            </div>
            {IS_PANEL_ENABLED && (
              <Link
                href="/minha-conta"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-obsidian px-3 py-1.5 font-mono text-[10px] text-alabaster uppercase hover:border-signal hover:text-signal"
              >
                <Download className="h-3.5 w-3.5" />
                {locale === "pt" ? "Acessar Downloads na Minha Conta" : "Access Downloads in Account"}
              </Link>
            )}
          </div>

          <div className="mt-4 space-y-3">
            {plugin.versions.map((ver) => (
              <div
                key={ver.version}
                className="flex flex-col justify-between gap-3 rounded-xl border border-white/8 bg-obsidian/70 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="rounded bg-signal/15 px-2 py-0.5 font-bold text-signal">
                      v{ver.version}
                    </span>
                    <span className="text-muted-dark">{ver.releasedAt}</span>
                  </div>
                  <p className="mt-1.5 text-xs text-silver/85">
                    {locale === "pt" ? ver.changelogPt : ver.changelogEn}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5 font-mono text-[10px] text-bronze-soft">
                  {ver.platforms.map((plat) => (
                    <span
                      key={plat}
                      className="rounded border border-bronze/30 bg-bronze/10 px-2.5 py-1"
                    >
                      {plat}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}


