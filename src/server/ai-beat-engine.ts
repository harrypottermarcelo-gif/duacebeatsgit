import type { AudioAnalysisResult } from "@/server/audio-analyzer";
import type { LicenseCode, StoreLicenseTier } from "@/data/store";

export interface BeatNamingResult {
  provider: "LOCAL_CONCEPTUAL" | "GEMINI" | "OPENAI";
  suggestions: string[];
  estimatedCostUsd: number;
}

export interface BeatCopyResult {
  provider: "LOCAL_CONCEPTUAL" | "GEMINI" | "OPENAI";
  commercialDescPt: string;
  commercialDescEn: string;
  artisticDescPt: string;
  artisticDescEn: string;
  tags: string[];
  seoKeywords: string[];
  seoTitlePt: string;
  seoTitleEn: string;
  estimatedCostUsd: number;
}

export interface SmartPricingRecommendation {
  tierCode: LicenseCode;
  namePt: string;
  recommendedBrl: number;
  recommendedUsd: number;
  rationalePt: string;
}

export interface AiPricingRules {
  highEnergyMultiplier: number; // e.g. 1.0 (default neutral, configurable by DUACE)
  wavMasterBonusBrl: number; // e.g. 0
  exclusiveMultiplier: number; // e.g. 1.0
  requireApprovalBeforePublish: boolean;
}

const CONCEPT_LEXICON: Record<string, { first: string[]; second: string[] }> = {
  "Funk Automotivo": {
    first: ["Voltagem", "Paredão", "Turbina", "Subsolo", "Asfalto", "Baile", "Chama", "Distrito", "Kripton", "Norte"],
    second: ["909", "Obsidian", "Nocturne", "Pulse", "Fúria", "Impacto", "Drive", "Vortex", "Neon", "Zero"],
  },
  "Phonk / Eletrônica": {
    first: ["Neon", "Mirage", "Kinetix", "Phantom", "Velvet", "Solaris", "Cromo", "Apex", "Hyper", "Eclipse"],
    second: ["Protocol", "Drift", "Signal", "Circuit", "Overdrive", "Horizon", "Pulse", "Static", "Laser", "Core"],
  },
  Trap: {
    first: ["Mármore", "Obsidiana", "Monólito", "Catedral", "Ouro", "Sombra", "Trono", "Vértice", "Noite", "Alabastro"],
    second: ["Nocturne", "808", "Reino", "Ritual", "Brisa", "Código", "Mirante", "Lux", "Velo", "Sinal"],
  },
  "Afro / Urban": {
    first: ["Atlântico", "Litoral", "Brisa", "Copacabana", "Ouro", "Solstício", "Savana", "Rota", "Maré", "Horizonte"],
    second: ["Express", "Groove", "Sunset", "Velvet", "Norte", "Baila", "Rhythm", "Seda", "Vibe", "Rio"],
  },
  "Rap / Boom Bap": {
    first: ["Vinil", "Avenida", "Concreto", "Crônica", "Estúdio", "Horizonte", "Lapa", "Legado", "Clássico", "Arquivo"],
    second: ["Gold", "Analog", "Tape", "Session", "Master", "Verse", "Cipher", "Roots", "Suite", "94"],
  },
};

function normalizeTitle(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function generateLocalNames(
  analysis: AudioAnalysisResult,
  existingTitles: string[],
  excludeNames: string[] = []
): string[] {
  const blocked = new Set([...existingTitles, ...excludeNames].map(normalizeTitle));
  const pool = CONCEPT_LEXICON[analysis.probableGenre] || CONCEPT_LEXICON["Trap"];

  // Deterministic + randomized combinations avoiding generic or duplicate titles
  const candidates: string[] = [];
  const seed = Math.floor(Math.random() * 97) + analysis.bpm;

  for (let attempt = 0; attempt < 60 && candidates.length < 6; attempt++) {
    const f = pool.first[(seed + attempt * 3) % pool.first.length];
    const s = pool.second[(seed + attempt * 5 + Math.floor(attempt / 4)) % pool.second.length];
    if (f === s) continue;
    const name = `${f} ${s}`;
    const norm = normalizeTitle(name);
    if (!blocked.has(norm) && !candidates.some((c) => normalizeTitle(c) === norm)) {
      candidates.push(name);
    }
  }

  while (candidates.length < 5) {
    const fallback = `DUACE Vault ${analysis.bpm} ${String(Math.floor(10 + Math.random() * 89))}`;
    if (!blocked.has(normalizeTitle(fallback))) candidates.push(fallback);
  }

  return candidates.slice(0, 5);
}

/**
 * Naming Engine — generates at least 5 original non-duplicate beat titles.
 * Uses local conceptual engine ($0.00) by default; calls Gemini/OpenAI ONLY when
 * explicitly enabled by DUACE with API key + consent (sending ONLY technical metadata, never raw audio!).
 */
export async function generateBeatNames(params: {
  analysis: AudioAnalysisResult;
  existingTitles: string[];
  excludeNames?: string[];
  providerPreference: "LOCAL_ONLY" | "GEMINI" | "OPENAI";
  allowExternalLlmMetadata: boolean;
}): Promise<BeatNamingResult> {
  const { analysis, existingTitles, excludeNames = [], providerPreference, allowExternalLlmMetadata } =
    params;

  if (
    allowExternalLlmMetadata &&
    providerPreference === "GEMINI" &&
    process.env.GEMINI_API_KEY
  ) {
    try {
      const prompt = `Você é o diretor criativo do produtor musical brasileiro DUACE (estética luxo arquitetônico + palco de festival + tecnologia musical).
Sugira EXATAMENTE 5 nomes originais, curtos (1 a 3 palavras), memoráveis e sofisticados para um instrumental com:
- Gênero: ${analysis.probableGenre} (${analysis.probableSubgenre})
- BPM: ${analysis.bpm}, Tom: ${analysis.musicalKey} ${analysis.scale}
- Moods: ${analysis.moods.join(", ")}
- Energia: ${analysis.energyScore}/100
Evite clichês genéricos e NÃO repita nenhum destes nomes: ${[...existingTitles, ...excludeNames].slice(0, 40).join(", ")}.
Retorne APENAS um array JSON de 5 strings.`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.9, responseMimeType: "application/json" },
          }),
        }
      );

      if (res.ok) {
        const json = (await res.json()) as {
          candidates?: { content?: { parts?: { text?: string }[] } }[];
        };
        const text = json.candidates?.[0]?.content?.parts?.[0]?.text || "[]";
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed)) {
          const blocked = new Set([...existingTitles, ...excludeNames].map(normalizeTitle));
          const clean = parsed
            .map((x) => String(x).trim())
            .filter((x) => x.length >= 2 && x.length <= 48 && !blocked.has(normalizeTitle(x)));
          if (clean.length >= 5) {
            return { provider: "GEMINI", suggestions: clean.slice(0, 5), estimatedCostUsd: 0.0008 };
          }
        }
      }
    } catch {
      // Fall back cleanly to local conceptual naming engine
    }
  }

  if (
    allowExternalLlmMetadata &&
    providerPreference === "OPENAI" &&
    process.env.OPENAI_API_KEY
  ) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.9,
          messages: [
            {
              role: "system",
              content:
                "You name beats for Brazilian music producer DUACE. Return ONLY a JSON array of 5 original 1-3 word titles.",
            },
            {
              role: "user",
              content: `Genre: ${analysis.probableGenre} (${analysis.probableSubgenre}), ${analysis.bpm} BPM, ${analysis.musicalKey} ${analysis.scale}, Moods: ${analysis.moods.join(", ")}. Avoid: ${[...existingTitles, ...excludeNames].slice(0, 30).join(", ")}.`,
            },
          ],
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
        const raw = (json.choices?.[0]?.message?.content || "").replace(/```json|```/g, "").trim();
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length >= 5) {
          const blocked = new Set([...existingTitles, ...excludeNames].map(normalizeTitle));
          const clean = parsed
            .map((x) => String(x).trim())
            .filter((x) => x.length >= 2 && !blocked.has(normalizeTitle(x)));
          if (clean.length >= 5) {
            return { provider: "OPENAI", suggestions: clean.slice(0, 5), estimatedCostUsd: 0.0012 };
          }
        }
      }
    } catch {
      // Fall back cleanly
    }
  }

  return {
    provider: "LOCAL_CONCEPTUAL",
    suggestions: generateLocalNames(analysis, existingTitles, excludeNames),
    estimatedCostUsd: 0,
  };
}

export function generateBeatCopyBilingual(
  chosenTitle: string,
  analysis: AudioAnalysisResult
): BeatCopyResult {
  const moodStr = analysis.moods.join(", ");
  const keyStr = `${analysis.musicalKey} ${analysis.scale}`;

  const commercialDescPt = `Instrumental profissional "${chosenTitle}" produzido por DUACE em ${analysis.bpm} BPM (${keyStr}), estética ${analysis.probableSubgenre} com energia ${analysis.energyScore}/100 e atmosfera ${moodStr}. Mixagem limpa pronta para gravação vocal, distribuição em plataformas digitais e licenciamento imediato em BRL ou USD com contrato PDF.`;
  const commercialDescEn = `Release-ready instrumental "${chosenTitle}" produced by DUACE at ${analysis.bpm} BPM (${keyStr}), crafted in ${analysis.probableSubgenre} style with ${analysis.energyScore}/100 energy and ${moodStr} atmosphere. Mixed for instant vocal tracking and global streaming with automatic PDF licensing in BRL or USD.`;

  const artisticDescPt = `Construído sobre ${analysis.rhythmProfile.toLowerCase()} e ${analysis.probableInstrumentation.join(", ").toLowerCase()}, "${chosenTitle}" entrega presença de graves calibrada para paredões, fones e palcos de festival — preservando espaço cirúrgico para a voz principal.`;
  const artisticDescEn = `Built around ${analysis.rhythmProfile.toLowerCase()} with ${analysis.probableInstrumentation.join(", ").toLowerCase()}, "${chosenTitle}" balances club-grade low-end weight with open vocal pocket engineered for main-stage performance.`;

  const tags = Array.from(
    new Set([
      analysis.probableGenre.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      analysis.probableSubgenre.toLowerCase().split(" ")[0],
      `${analysis.bpm}bpm`,
      `${analysis.musicalKey.toLowerCase()}-${analysis.scale.toLowerCase()}`,
      ...analysis.moods.map((m) => m.toLowerCase().replace(/[^a-z0-9]+/g, "-")),
      "duace",
    ])
  ).slice(0, 8);

  const seoKeywords = [
    `beat ${analysis.probableGenre.toLowerCase()}`,
    `instrumental ${analysis.bpm} bpm`,
    `${chosenTitle.toLowerCase()} beat`,
    `duace beats`,
    `comprar beat ${analysis.probableGenre.toLowerCase()}`,
    `buy ${analysis.probableSubgenre.toLowerCase()} beat`,
  ];

  return {
    provider: "LOCAL_CONCEPTUAL",
    commercialDescPt,
    commercialDescEn,
    artisticDescPt,
    artisticDescEn,
    tags,
    seoKeywords,
    seoTitlePt: `${chosenTitle} — Beat ${analysis.probableGenre} ${analysis.bpm} BPM (${keyStr}) | DUACE`,
    seoTitleEn: `${chosenTitle} — ${analysis.probableGenre} Instrumental ${analysis.bpm} BPM (${keyStr}) | DUACE`,
    estimatedCostUsd: 0,
  };
}

/**
 * Smart Pricing Recommendation strictly anchored to DUACE's configured license tiers & rules.
 * Never invents arbitrary market prices or publishes without explicit artist approval.
 */
export function computeSmartPricing(params: {
  analysis: AudioAnalysisResult;
  baseTiers: StoreLicenseTier[];
  rules: AiPricingRules;
}): SmartPricingRecommendation[] {
  const { analysis, baseTiers, rules } = params;
  const energyFactor = analysis.energyScore >= 78 ? rules.highEnergyMultiplier : 1.0;
  const wavBonusBrl = analysis.format === "WAV" ? rules.wavMasterBonusBrl : 0;
  const wavBonusUsd = Math.round(wavBonusBrl / 5);

  return baseTiers.map((tier) => {
    const mult = tier.code === "EXCLUSIVE" ? rules.exclusiveMultiplier * energyFactor : energyFactor;
    const recommendedBrl = Math.max(0, Math.round(tier.priceBrl * mult + wavBonusBrl));
    const recommendedUsd = Math.max(0, Math.round(tier.priceUsd * mult + wavBonusUsd));

    return {
      tierCode: tier.code,
      namePt: tier.namePt,
      recommendedBrl,
      recommendedUsd,
      rationalePt:
        mult === 1 && wavBonusBrl === 0
          ? `Baseado na tabela oficial configurada por DUACE (${tier.namePt}).`
          : `Tabela oficial DUACE × fator configurado (${mult.toFixed(2)}x${wavBonusBrl > 0 ? ` + R$ ${wavBonusBrl} WAV` : ""}).`,
    };
  });
}

