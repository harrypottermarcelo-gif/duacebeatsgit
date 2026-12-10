import fs from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { AudioAnalysisResult } from "@/server/audio-analyzer";

const execFileAsync = promisify(execFile);

export type CoverThemeStyle = "OBSIDIAN_SIGNAL" | "MARBLE_BRONZE" | "NEON_STUDIO";

export interface GeneratedCoverSet {
  provider: "LOCAL_STUDIO_ART" | "OPENAI_IMAGE" | "GEMINI_IMAGEN";
  style: CoverThemeStyle;
  conceptPrompt: string;
  squareUrl: string; // 1:1 (1080x1080) — Store
  landscapeUrl: string; // 16:9 (1280x720) — YouTube Thumbnail
  verticalUrl: string; // 9:16 (1080x1920) — Reels / Shorts
  squarePngPath: string;
  landscapePngPath: string;
  verticalPngPath: string;
  estimatedCostUsd: number;
  generatedAt: string;
}

const PALETTES: Record<
  CoverThemeStyle,
  { bg1: string; bg2: string; accent: string; secondary: string; ink: string; muted: string }
> = {
  OBSIDIAN_SIGNAL: {
    bg1: "#0E0E0D",
    bg2: "#1C1713",
    accent: "#FF6B00",
    secondary: "#B88B4A",
    ink: "#F2EEE6",
    muted: "#9C9890",
  },
  MARBLE_BRONZE: {
    bg1: "#161513",
    bg2: "#26221C",
    accent: "#D2AD72",
    secondary: "#FF6B00",
    ink: "#F2EEE6",
    muted: "#BDB5A6",
  },
  NEON_STUDIO: {
    bg1: "#090D10",
    bg2: "#121E24",
    accent: "#FF6B00",
    secondary: "#38BDF8",
    ink: "#F2EEE6",
    muted: "#94A3B8",
  },
};

function escXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function buildCoverConceptPrompt(
  title: string,
  analysis: AudioAnalysisResult,
  style: CoverThemeStyle
): string {
  return `Editorial luxury album cover artwork for music producer DUACE, track "${title}". Genre: ${analysis.probableGenre} (${analysis.probableSubgenre}), ${analysis.bpm} BPM, ${analysis.musicalKey} ${analysis.scale}, mood: ${analysis.moods.join(", ")}, energy ${analysis.energyScore}/100. Visual palette: ${style} (Stage Obsidian, Signal Orange #FF6B00, Champagne Bronze #B88B4A, architectural lighting, minimal ultra-clean high-fashion studio aesthetic, zero random clutter).`;
}

function buildEditorialCoverSvg(params: {
  width: number;
  height: number;
  title: string;
  bpm: number;
  keyStr: string;
  genre: string;
  moods: string[];
  waveform: number[];
  style: CoverThemeStyle;
  aspectLabel: "1:1" | "16:9" | "9:16";
}): string {
  const { width: W, height: H, title, bpm, keyStr, genre, moods, waveform, style, aspectLabel } = params;
  const pal = PALETTES[style];
  const cx = W / 2;
  const cy = aspectLabel === "9:16" ? H * 0.44 : H * 0.46;
  const minDim = Math.min(W, H);
  const rOuter = Math.round(minDim * 0.34);
  const rInner = Math.round(minDim * 0.24);

  const safeTitle = escXml(title.toUpperCase().slice(0, 26));
  const safeGenre = escXml(genre.toUpperCase());
  const safeMeta = escXml(`${bpm} BPM  •  ${keyStr.toUpperCase()}  •  ${moods.slice(0, 2).join(" / ").toUpperCase()}`);

  const titleFontSize =
    aspectLabel === "16:9"
      ? Math.max(46, Math.min(76, Math.round(920 / Math.max(8, safeTitle.length))))
      : aspectLabel === "9:16"
        ? Math.max(54, Math.min(86, Math.round(920 / Math.max(8, safeTitle.length))))
        : Math.max(52, Math.min(82, Math.round(880 / Math.max(8, safeTitle.length))));

  // Build crisp waveform bars along lower section
  const wfWidth = Math.round(W * 0.72);
  const wfStartX = Math.round((W - wfWidth) / 2);
  const wfBaseY = aspectLabel === "9:16" ? Math.round(H * 0.82) : Math.round(H * 0.84);
  const wfMaxH = Math.round(minDim * 0.11);
  const bars = waveform.length > 0 ? waveform : Array.from({ length: 32 }, (_, i) => 35 + ((i * 19) % 55));
  const stepX = wfWidth / bars.length;
  const barW = Math.max(4, Math.round(stepX * 0.56));

  const waveformRects = bars
    .map((val, idx) => {
      const h = Math.max(8, Math.round((val / 100) * wfMaxH));
      const x = Math.round(wfStartX + idx * stepX);
      const y = wfBaseY - h;
      const fill = idx % 3 === 0 ? pal.accent : pal.ink;
      const opacity = idx % 3 === 0 ? "0.92" : "0.42";
      return `<rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="${Math.round(barW / 2)}" fill="${fill}" fill-opacity="${opacity}" />`;
    })
    .join("\n    ");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <radialGradient id="bgGlow" cx="50%" cy="42%" r="65%">
      <stop offset="0%" stop-color="${pal.bg2}" />
      <stop offset="100%" stop-color="${pal.bg1}" />
    </radialGradient>
    <radialGradient id="accentHalo" cx="50%" cy="44%" r="42%">
      <stop offset="0%" stop-color="${pal.accent}" stop-opacity="0.34" />
      <stop offset="55%" stop-color="${pal.secondary}" stop-opacity="0.12" />
      <stop offset="100%" stop-color="${pal.bg1}" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${pal.accent}" stop-opacity="0.95" />
      <stop offset="50%" stop-color="${pal.secondary}" stop-opacity="0.6" />
      <stop offset="100%" stop-color="${pal.ink}" stop-opacity="0.2" />
    </linearGradient>
    <pattern id="ledGrid" width="24" height="24" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1" fill="${pal.ink}" fill-opacity="0.09" />
    </pattern>
  </defs>

  <rect width="${W}" height="${H}" fill="url(#bgGlow)" />
  <rect width="${W}" height="${H}" fill="url(#ledGrid)" />
  <rect width="${W}" height="${H}" fill="url(#accentHalo)" />

  <!-- Architectural frame border -->
  <rect x="34" y="34" width="${W - 68}" height="${H - 68}" rx="22" fill="none" stroke="${pal.ink}" stroke-opacity="0.12" stroke-width="1.5" />

  <!-- Orbital Geometry Rings (DUACE Visual DNA) -->
  <circle cx="${cx}" cy="${cy}" r="${rOuter}" fill="none" stroke="url(#ringGrad)" stroke-width="2.5" stroke-dasharray="14 8" />
  <circle cx="${cx}" cy="${cy}" r="${rInner}" fill="none" stroke="${pal.secondary}" stroke-opacity="0.38" stroke-width="1.5" />
  <ellipse cx="${cx}" cy="${cy}" rx="${Math.round(rOuter * 1.18)}" ry="${Math.round(rOuter * 0.36)}" transform="rotate(-14 ${cx} ${cy})" fill="none" stroke="${pal.accent}" stroke-opacity="0.55" stroke-width="2" />
  <circle cx="${cx + Math.round(rOuter * 0.85)}" cy="${cy - Math.round(rOuter * 0.45)}" r="7" fill="${pal.accent}" />
  <circle cx="${cx - Math.round(rOuter * 0.78)}" cy="${cy + Math.round(rOuter * 0.52)}" r="5" fill="${pal.secondary}" />

  <!-- Top Editorial Metadata -->
  <text x="68" y="92" font-family="Consolas, Courier New, monospace" font-size="18" font-weight="700" letter-spacing="5" fill="${pal.accent}">DUACE // OFFICIAL INSTRUMENTAL</text>
  <text x="${W - 68}" y="92" text-anchor="end" font-family="Consolas, Courier New, monospace" font-size="16" letter-spacing="3" fill="${pal.muted}">${safeGenre}</text>

  <!-- Central Brand Emblem & Track Title -->
  <text x="${cx}" y="${cy - 44}" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-size="22" letter-spacing="10" fill="${pal.secondary}">PROD. BY DUACE</text>
  <text x="${cx}" y="${cy + 22}" text-anchor="middle" font-family="Arial Black, Helvetica Neue, sans-serif" font-size="${titleFontSize}" font-weight="900" letter-spacing="2" fill="${pal.ink}">${safeTitle}</text>
  <text x="${cx}" y="${cy + 72}" text-anchor="middle" font-family="Consolas, Courier New, monospace" font-size="20" font-weight="600" letter-spacing="4" fill="${pal.accent}">${safeMeta}</text>

  <!-- Real Beat Waveform -->
  <g>
    ${waveformRects}
  </g>

  <!-- Bottom Bar -->
  <line x1="68" y1="${H - 96}" x2="${W - 68}" y2="${H - 96}" stroke="${pal.ink}" stroke-opacity="0.14" stroke-width="1" />
  <text x="68" y="${H - 60}" font-family="Consolas, Courier New, monospace" font-size="16" letter-spacing="3" fill="${pal.muted}">DUACE.COM.BR // MUSIC STORE</text>
  <text x="${W - 68}" y="${H - 60}" text-anchor="end" font-family="Consolas, Courier New, monospace" font-size="16" font-weight="700" letter-spacing="3" fill="${pal.ink}">${aspectLabel} EDITION</text>
</svg>`;
}

async function resolveDrawtextFontOption(): Promise<string> {
  const candidates = [
    "C:/Windows/Fonts/arialbd.ttf",
    "C:/Windows/Fonts/segoeui.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
  ];
  for (const c of candidates) {
    try {
      await fs.access(c);
      // Escape colon for FFmpeg drawtext filter on Windows
      const escaped = c.replace(/:/g, "\\:");
      return `fontfile='${escaped}':`;
    } catch {
      // Try next font
    }
  }
  return "";
}

async function renderPngWithFfmpeg(params: {
  width: number;
  height: number;
  title: string;
  bpm: number;
  keyStr: string;
  genre: string;
  style: CoverThemeStyle;
  outPngPath: string;
  sourcePhotoPath: string;
}): Promise<boolean> {
  const { width: W, height: H, title, bpm, keyStr, genre, style, outPngPath, sourcePhotoPath } = params;
  const pal = PALETTES[style];
  const safeTitle = title
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Z0-9 .\-]/g, "")
    .slice(0, 26);
  const safeSub = `${bpm} BPM  -  ${keyStr.toUpperCase()}  -  ${genre.toUpperCase()}`
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Z0-9 .\-/]/g, "");
  const fontSizeTitle = W > H ? 62 : 56;
  const fontSizeSub = W > H ? 22 : 24;
  const fontOpt = await resolveDrawtextFontOption();
  const logoPath = path.join(process.cwd(), "public", "media", "duace", "logos", "wordmark-2026-light.png");

  const bgHex = pal.bg1.replace("#", "0x");
  const accHex = pal.accent.replace("#", "0x");
  const secHex = pal.secondary.replace("#", "0x");

  const logoW = W > H ? 220 : 240;
  const filterComplex = [
    `[0:v]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},eq=brightness=-0.16:contrast=1.18:saturation=0.85,` +
      `drawbox=x=0:y=0:w=${W}:h=${H}:color=${bgHex}@0.56:t=fill,` +
      `drawbox=x=32:y=32:w=${W - 64}:h=${H - 64}:color=${accHex}@0.7:t=2,` +
      `drawbox=x=0:y=${Math.round(H * 0.72)}:w=${W}:h=${Math.round(H * 0.28)}:color=0x000000@0.68:t=fill,` +
      `drawtext=${fontOpt}text='${safeTitle}':fontcolor=white:fontsize=${fontSizeTitle}:x=(w-text_w)/2:y=${Math.round(H * 0.77)},` +
      `drawtext=${fontOpt}text='${safeSub}':fontcolor=${secHex}:fontsize=${fontSizeSub}:x=(w-text_w)/2:y=${Math.round(H * 0.88)}[base]`,
    `[1:v]scale=${logoW}:-1[logo]`,
    `[base][logo]overlay=(W-w)/2:66[out]`,
  ].join(";");

  try {
    await execFileAsync(
      "ffmpeg",
      [
        "-y",
        "-i",
        sourcePhotoPath,
        "-i",
        logoPath,
        "-filter_complex",
        filterComplex,
        "-map",
        "[out]",
        "-frames:v",
        "1",
        "-update",
        "1",
        outPngPath,
      ],
      { timeout: 25000 }
    );
    return true;
  } catch {
    return false;
  }
}

export async function generateBeatCoverSet(params: {
  projectId: string;
  title: string;
  analysis: AudioAnalysisResult;
  style?: CoverThemeStyle;
  preferExternalImageAi?: boolean;
}): Promise<GeneratedCoverSet> {
  const { projectId, title, analysis, style = "OBSIDIAN_SIGNAL", preferExternalImageAi = false } = params;
  const bpm = analysis.bpm;
  const keyStr = `${analysis.musicalKey} ${analysis.scale}`;
  const conceptPrompt = buildCoverConceptPrompt(title, analysis, style);

  const outDir = path.join(process.cwd(), "public", "uploads", "ai-media", projectId);
  await fs.mkdir(outDir, { recursive: true });

  // Pick a curated official DUACE photo matched to the selected theme as cinematic base for PNG exports
  const photoMap: Record<CoverThemeStyle, string> = {
    OBSIDIAN_SIGNAL: path.join(process.cwd(), "public", "media", "duace", "photos", "hero-led-monochrome.jpg"),
    MARBLE_BRONZE: path.join(process.cwd(), "public", "media", "duace", "photos", "editorial-tuxedo-stairs.jpg"),
    NEON_STUDIO: path.join(process.cwd(), "public", "media", "duace", "photos", "booth-cyan-closeup.jpg"),
  };
  let basePhotoPath = photoMap[style];
  let provider: GeneratedCoverSet["provider"] = "LOCAL_STUDIO_ART";
  let estimatedCostUsd = 0;

  // Optional external AI image generation (OpenAI gpt-image-1 / dall-e-3) when explicitly enabled + key present
  if (preferExternalImageAi && process.env.OPENAI_API_KEY) {
    try {
      const res = await fetch("https://api.openai.com/v1/images/generations", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-image-1",
          prompt: conceptPrompt,
          size: "1024x1024",
          n: 1,
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as { data?: { b64_json?: string; url?: string }[] };
        const b64 = json.data?.[0]?.b64_json;
        if (b64) {
          const aiBasePath = path.join(outDir, "ai-base-1024.png");
          await fs.writeFile(aiBasePath, Buffer.from(b64, "base64"));
          basePhotoPath = aiBasePath;
          provider = "OPENAI_IMAGE";
          estimatedCostUsd = 0.04;
        }
      }
    } catch {
      // Fallback cleanly to local studio art engine
    }
  }

  // 1. Always generate crisp vector SVG covers (zero dependencies, ultra-sharp preview)
  const specs: Array<{ name: string; w: number; h: number; aspect: "1:1" | "16:9" | "9:16" }> = [
    { name: "cover-1x1", w: 1080, h: 1080, aspect: "1:1" },
    { name: "cover-16x9", w: 1280, h: 720, aspect: "16:9" },
    { name: "cover-9x16", w: 1080, h: 1920, aspect: "9:16" },
  ];

  const urls: Record<string, string> = {};
  const pngPaths: Record<string, string> = {};

  for (const sp of specs) {
    const svgPath = path.join(outDir, `${sp.name}.svg`);
    const pngPath = path.join(outDir, `${sp.name}.png`);

    const svgContent = buildEditorialCoverSvg({
      width: sp.w,
      height: sp.h,
      title,
      bpm,
      keyStr,
      genre: analysis.probableGenre,
      moods: analysis.moods,
      waveform: analysis.waveform,
      style,
      aspectLabel: sp.aspect,
    });
    await fs.writeFile(svgPath, svgContent, "utf8");

    // Also render real high-res PNG via FFmpeg for YouTube Thumbnails, Instagram & MP4 Video compositing!
    const pngOk = await renderPngWithFfmpeg({
      width: sp.w,
      height: sp.h,
      title,
      bpm,
      keyStr,
      genre: analysis.probableGenre,
      style,
      outPngPath: pngPath,
      sourcePhotoPath: basePhotoPath,
    });

    const v = Date.now();
    urls[sp.name] = pngOk
      ? `/uploads/ai-media/${projectId}/${sp.name}.png?v=${v}`
      : `/uploads/ai-media/${projectId}/${sp.name}.svg?v=${v}`;
    pngPaths[sp.name] = pngOk ? pngPath : svgPath;
  }

  return {
    provider,
    style,
    conceptPrompt,
    squareUrl: urls["cover-1x1"],
    landscapeUrl: urls["cover-16x9"],
    verticalUrl: urls["cover-9x16"],
    squarePngPath: pngPaths["cover-1x1"],
    landscapePngPath: pngPaths["cover-16x9"],
    verticalPngPath: pngPaths["cover-9x16"],
    estimatedCostUsd,
    generatedAt: new Date().toISOString(),
  };
}
