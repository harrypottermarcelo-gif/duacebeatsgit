"use client";

import React, { useState } from "react";
import {
  Upload,
  Activity,
  Sparkles,
  Tag,
  Image as ImageIcon,
  Film,
  ShieldCheck,
  Send,
  Coins,
} from "lucide-react";
import { KineticHeading } from "@/components/KineticHeading";
import { useAppPreferences } from "@/lib/i18n";

const PIPELINE_STEPS = [
  {
    id: "upload",
    step: "01",
    icon: Upload,
    titlePt: "Upload Inteligente",
    titleEn: "Smart Upload",
    engine: "Cloudflare R2 Presigned PUT",
    cost: "$0.00",
    local: true,
    descPt:
      "Drag-and-drop individual ou em lote (.WAV / .MP3) direto para o bucket privado sem travar a interface. Validação ffprobe + hash SHA-256 anti-duplicidade.",
    descEn:
      "Single or batch drag-and-drop (.WAV / .MP3) straight to private storage without blocking the UI. ffprobe validation + SHA-256 duplicate guard.",
  },
  {
    id: "analysis",
    step: "02",
    icon: Activity,
    titlePt: "Análise Musical Local (MIR)",
    titleEn: "Local Audio Analysis (MIR)",
    engine: "Python + Essentia + librosa",
    cost: "$0.00",
    local: true,
    descPt:
      "Extrai BPM, tonalidade/escala, energia, LUFS, gênero, mood, instrumentação e melhor trecho para Reels com nível de confiança explícito — o WAV nunca sai do seu servidor.",
    descEn:
      "Extracts BPM, key/scale, energy, LUFS, genre, mood, instruments, and optimal Reels hook with explicit confidence scores — raw WAV never leaves your infrastructure.",
  },
  {
    id: "naming",
    step: "03",
    icon: Sparkles,
    titlePt: "Naming & Copy Bilíngue",
    titleEn: "Naming & Bilingual Copy",
    engine: "LLM Adapter (Gemini / OpenAI)",
    cost: "~$0.02",
    local: false,
    descPt:
      "Gera 5+ nomes originais coerentes com o universo DUACE (com checagem anti-duplicidade no catálogo) + descrições comerciais, artísticas, tags e SEO em PT-BR e EN.",
    descEn:
      "Generates 5+ original names aligned with DUACE's brand (checked against existing catalog) + commercial/editorial descriptions, tags, and SEO in PT-BR & EN.",
  },
  {
    id: "pricing",
    step: "04",
    icon: Tag,
    titlePt: "Precificação por Regras",
    titleEn: "Rules-Based Pricing",
    engine: "Deterministic Pricing Engine",
    cost: "$0.00",
    local: true,
    descPt:
      "Calcula sugestões para Basic, Premium, Unlimited e Exclusive em BRL e USD usando exclusivamente suas regras comerciais e histórico real da loja — sem inventar valores.",
    descEn:
      "Recommends Basic, Premium, Unlimited & Exclusive pricing in BRL and USD strictly from your authorized rules and real store history — never fabricated.",
  },
  {
    id: "cover",
    step: "05",
    icon: ImageIcon,
    titlePt: "AI Cover Generator",
    titleEn: "AI Cover Generator",
    engine: "Image Adapter (1:1 • 16:9 • 9:16)",
    cost: "~$0.08",
    local: false,
    descPt:
      "Cria capas artísticas coerentes com o mood do beat e travadas na paleta/identidade visual da marca DUACE nos formatos de loja (1:1), YouTube (16:9) e Reels (9:16).",
    descEn:
      "Generates cohesive cover art matched to the beat's atmosphere and locked to DUACE's visual system across Store (1:1), YouTube (16:9), and Reels (9:16).",
  },
  {
    id: "video",
    step: "06",
    icon: Film,
    titlePt: "Visualizer 16:9 & Reels 9:16",
    titleEn: "16:9 Visualizer & 9:16 Reels",
    engine: "Remotion + FFmpeg (+ AI Video opcional)",
    cost: "$0.00*",
    local: true,
    descPt:
      "Renderiza visualizers reativos ao áudio em 16:9 e múltiplas versões verticais 9:16 no melhor trecho do beat. Motor local autônomo com adapter opcional de vídeo IA.",
    descEn:
      "Renders audio-reactive 16:9 visualizers and multiple 9:16 vertical cuts on the strongest musical hook. Self-hosted local engine with optional AI video adapter.",
  },
  {
    id: "review",
    step: "07",
    icon: ShieldCheck,
    titlePt: "Revisão & Aprovação Humana",
    titleEn: "Human Review & Approval Gate",
    engine: "DUACE Admin Studio",
    cost: "$0.00",
    local: true,
    descPt:
      "Tudo nasce em status NEEDS_REVIEW. Você confere o preview com marca d'água, escolhe nome/capa/Reels, ajusta preços e autoriza a publicação em 1 clique.",
    descEn:
      "Every beat lands in NEEDS_REVIEW. Inspect the watermarked preview, pick name/cover/Reels variant, fine-tune pricing, and approve in one click.",
  },
  {
    id: "publish",
    step: "08",
    icon: Send,
    titlePt: "Loja + YouTube + Reels",
    titleEn: "Store + YouTube + Reels",
    engine: "YouTube API v3 • Meta Graph API • Manual Pack",
    cost: "$0.00",
    local: false,
    descPt:
      "Ativa o beat na loja e publica/agenda no YouTube, Shorts e Instagram Reels (com geração automática de Pacote Manual caso a API da Meta não esteja habilitada).",
    descEn:
      "Activates store checkout and publishes/schedules to YouTube, Shorts & Instagram Reels (with automatic Manual Export Pack fallback if Meta API isn't enabled).",
  },
] as const;

export function AiBeatManagerPreview() {
  const { locale } = useAppPreferences();
  const [activeIdx, setActiveIdx] = useState(1);
  const current = PIPELINE_STEPS[activeIdx];
  const Icon = current.icon;

  return (
    <section
      id="ai-os"
      className="border-t border-white/10 bg-graphite py-24 text-silver"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <KineticHeading
          eyebrow="04 // AI BEAT MANAGER — ARCHITECTURE BLUEPRINT"
          title={
            locale === "pt"
              ? "Um upload WAV. Ecossistema inteiro em movimento."
              : "One WAV upload. Your entire release engine in motion."
          }
          theme="dark"
        />

        <div className="mt-6 flex justify-center">
          <div className="inline-flex items-center gap-3 rounded-full border border-signal/30 bg-obsidian px-5 py-2.5 font-mono text-xs">
            <Coins className="h-4 w-4 text-signal" />
            <span className="text-muted-dark">
              {locale === "pt" ? "Custo Estimado (Local-First):" : "Estimated Cost (Local-First):"}
            </span>
            <span className="font-semibold text-alabaster">~$0.05 – $0.25 / beat</span>
          </div>
        </div>

        {/* Interactive Stepper */}
        <div className="mt-12 grid gap-6 lg:grid-cols-12">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:col-span-7 lg:grid-cols-2">
            {PIPELINE_STEPS.map((item, idx) => {
              const StepIcon = item.icon;
              const active = idx === activeIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-all ${
                    active
                      ? "border-signal bg-obsidian shadow-[0_0_0_1px_rgba(255,107,0,0.4)]"
                      : "border-white/8 bg-obsidian/45 hover:border-white/20"
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      active ? "bg-signal text-obsidian" : "bg-charcoal text-silver"
                    }`}
                  >
                    <StepIcon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 font-mono text-[10px] text-muted-dark">
                      <span className="text-signal">{item.step}</span>
                      <span>•</span>
                      <span>{item.cost}</span>
                    </div>
                    <div className="mt-0.5 text-xs font-semibold text-alabaster sm:text-sm">
                      {locale === "pt" ? item.titlePt : item.titleEn}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Inspector Panel */}
          <div className="hardware-panel flex flex-col justify-between rounded-2xl p-6 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between border-b border-white/10 pb-4 font-mono text-[11px] uppercase">
                <span className="text-signal">STEP {current.step} / 08</span>
                <span
                  className={`rounded px-2 py-0.5 text-[10px] ${
                    current.local
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "bg-bronze/20 text-bronze-soft"
                  }`}
                >
                  {current.local
                    ? locale === "pt"
                      ? "Processamento Local (Privado)"
                      : "Local Processing (Private)"
                    : locale === "pt"
                      ? "API Desacoplada (Adapter)"
                      : "Decoupled API Adapter"}
                </span>
              </div>

              <div className="mt-6 flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-signal/15 text-signal">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-2xl font-bold text-alabaster">
                    {locale === "pt" ? current.titlePt : current.titleEn}
                  </h3>
                  <div className="font-mono text-xs text-muted-dark">{current.engine}</div>
                </div>
              </div>

              <p className="mt-6 text-sm leading-relaxed text-silver/85 sm:text-base">
                {locale === "pt" ? current.descPt : current.descEn}
              </p>
            </div>

            <div className="mt-8 space-y-2 border-t border-white/10 pt-4 font-mono text-[11px] text-muted-dark">
              <div className="flex items-center justify-between">
                <span>{locale === "pt" ? "Retomada granular:" : "Resumable checkpoint:"}</span>
                <span className="text-alabaster">BullMQ + PostgreSQL</span>
              </div>
              <div className="flex items-center justify-between">
                <span>{locale === "pt" ? "Custo desta etapa:" : "Estimated step cost:"}</span>
                <span className="text-signal">{current.cost}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>{locale === "pt" ? "Implementação:" : "Roadmap phase:"}</span>
                <span className="text-bronze-soft">Fases 7, 8 &amp; 9</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

