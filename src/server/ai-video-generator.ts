import fs from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { AudioAnalysisResult } from "@/server/audio-analyzer";

const execFileAsync = promisify(execFile);

export type VisualizerTemplate = "SIGNAL_WAVES" | "SPECTRUM_BARS" | "ORBITAL_DUAL";

export interface RenderedVideoAsset {
  format: "YOUTUBE_16_9" | "REELS_9_16";
  template: VisualizerTemplate;
  provider: "LOCAL_FFMPEG_VISUALIZER" | "EXTERNAL_VIDEO_AI";
  videoUrl: string;
  fileSizeBytes: number;
  width: number;
  height: number;
  startSec: number;
  durationSec: number;
  estimatedCostUsd: number;
  renderedAt: string;
}

export async function isFfmpegAvailable(): Promise<boolean> {
  try {
    await execFileAsync("ffmpeg", ["-version"], { timeout: 5000 });
    return true;
  } catch {
    return false;
  }
}

/**
 * Automatically selects the highest-energy musical highlight window (e.g. Drop / Chorus)
 * from the real DSP energy curve, strictly clamping within [0, totalDuration].
 */
export function selectBestHighlightWindow(
  analysis: AudioAnalysisResult,
  requestedDurationSec = 15
): { startSec: number; durationSec: number; reasonPt: string } {
  const total = Math.max(2, Math.floor(analysis.durationSec));
  const clipDur = Math.min(total, Math.max(3, requestedDurationSec));

  if (total <= clipDur) {
    return {
      startSec: 0,
      durationSec: total,
      reasonPt: `Duração completa do beat (${total}s) utilizada no clipe promocional.`,
    };
  }

  // Find peak energy section from DSP structure
  let bestSection = analysis.structure[0];
  for (const sec of analysis.structure) {
    if (!bestSection || sec.energy > bestSection.energy) {
      bestSection = sec;
    }
  }

  const rawStart = bestSection ? bestSection.startSec : Math.floor(total * 0.45);
  const startSec = Math.max(0, Math.min(total - clipDur, rawStart));

  return {
    startSec,
    durationSec: clipDur,
    reasonPt: `Trecho de pico energético (${bestSection?.section || "Drop"} • energia ${bestSection?.energy ?? analysis.energyScore}/100) de ${startSec}s até ${startSec + clipDur}s.`,
  };
}

function buildAudioReactiveFilter(params: {
  width: number;
  height: number;
  template: VisualizerTemplate;
  isVertical: boolean;
}): string {
  const { width: W, height: H, template, isVertical } = params;
  const waveW = Math.round(W * 0.88);
  const waveH = isVertical ? 260 : 180;
  const waveX = Math.round((W - waveW) / 2);
  const waveY = isVertical ? Math.round(H * 0.44) : Math.round(H * 0.36);

  // [0:v] is the high-res PNG cover image; [1:a] is the beat audio stream
  if (template === "SPECTRUM_BARS") {
    return [
      `[0:v]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},format=rgba[bg]`,
      `[1:a]showfreqs=s=${waveW}x${waveH}:mode=bar:fscale=log:ascale=sqrt:colors=0xFF6B00|0xD2AD72:win_size=2048,format=rgba,colorkey=0x000000:0.12:0.2[spec]`,
      `[bg][spec]overlay=${waveX}:${waveY}:format=auto,format=yuv420p[vout]`,
    ].join(";");
  }

  if (template === "ORBITAL_DUAL") {
    const scopeSize = isVertical ? 320 : 250;
    const scopeX = Math.round((W - scopeSize) / 2);
    const scopeY = isVertical ? Math.round(H * 0.24) : Math.round(H * 0.16);
    return [
      `[0:v]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},format=rgba[bg]`,
      `[1:a]asplit=2[a1][a2]`,
      `[a1]avectorscope=s=${scopeSize}x${scopeSize}:mode=polar:draw=line:rc=255:gc=107:bc=0,format=rgba,colorkey=0x000000:0.15:0.25[scope]`,
      `[a2]showwaves=s=${waveW}x120:mode=cline:rate=25:colors=0xF2EEE6|0xFF6B00,format=rgba,colorkey=0x000000:0.12:0.2[wave]`,
      `[bg][scope]overlay=${scopeX}:${scopeY}:format=auto[tmp]`,
      `[tmp][wave]overlay=${waveX}:${Math.round(H * 0.56)}:format=auto,format=yuv420p[vout]`,
    ].join(";");
  }

  // Default: SIGNAL_WAVES (Audio-reactive dual-channel line wave in Signal Orange & Champagne Bronze)
  return [
    `[0:v]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},format=rgba[bg]`,
    `[1:a]showwaves=s=${waveW}x${waveH}:mode=cline:rate=25:colors=0xFF6B00|0xD2AD72,format=rgba,colorkey=0x000000:0.12:0.2[wave]`,
    `[bg][wave]overlay=${waveX}:${waveY}:format=auto,format=yuv420p[vout]`,
  ].join(";");
}

/**
 * Renders a real H.264 + AAC .MP4 audio-reactive visualizer video using FFmpeg.
 */
export async function renderBeatVisualizerMp4(params: {
  projectId: string;
  audioFilePath: string;
  coverImagePath: string;
  format: "YOUTUBE_16_9" | "REELS_9_16";
  template: VisualizerTemplate;
  startSec: number;
  durationSec: number;
}): Promise<RenderedVideoAsset> {
  const { projectId, audioFilePath, coverImagePath, format, template, startSec, durationSec } = params;

  const hasFfmpeg = await isFfmpegAvailable();
  if (!hasFfmpeg) {
    throw new Error(
      "FFmpeg não encontrado no servidor. Instale o FFmpeg ou configure um provedor externo (RUNWAY_API_KEY / REPLICATE_API_TOKEN)."
    );
  }

  const isVertical = format === "REELS_9_16";
  const width = isVertical ? 720 : 1280;
  const height = isVertical ? 1280 : 720;

  const outDir = path.join(process.cwd(), "public", "uploads", "ai-media", projectId);
  await fs.mkdir(outDir, { recursive: true });

  const suffix = isVertical ? "reels-9x16" : "youtube-16x9";
  const fileName = `${suffix}-${template.toLowerCase()}.mp4`;
  const outPath = path.join(outDir, fileName);

  const filterComplex = buildAudioReactiveFilter({ width, height, template, isVertical });

  const args = [
    "-y",
    "-loop",
    "1",
    "-i",
    coverImagePath,
    "-ss",
    String(startSec),
    "-t",
    String(durationSec),
    "-i",
    audioFilePath,
    "-filter_complex",
    filterComplex,
    "-map",
    "[vout]",
    "-map",
    "1:a",
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    "23",
    "-r",
    "25",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-movflags",
    "+faststart",
    "-shortest",
    outPath,
  ];

  await execFileAsync("ffmpeg", args, { timeout: 120000, maxBuffer: 10 * 1024 * 1024 });

  const stat = await fs.stat(outPath);
  const v = Date.now();

  return {
    format,
    template,
    provider: "LOCAL_FFMPEG_VISUALIZER",
    videoUrl: `/uploads/ai-media/${projectId}/${fileName}?v=${v}`,
    fileSizeBytes: stat.size,
    width,
    height,
    startSec,
    durationSec,
    estimatedCostUsd: 0,
    renderedAt: new Date().toISOString(),
  };
}

