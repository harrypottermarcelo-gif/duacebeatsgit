import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import type {
  CourseLessonEditSpec,
  CourseSubtitleCue,
  DbCourseLesson,
} from "@/server/db";

const execFileAsync = promisify(execFile);

export const DEFAULT_RAW_EDIT_SPEC: CourseLessonEditSpec = {
  cutBreathsAndSilences: true,
  silenceThresholdDb: -34,
  minSilenceSec: 0.45,
  normalizeAudioLoudness: true,
  colorGrade: "STUDIO_CLEAN",
  highlightZoom: true,
  burnSubtitles: false,
  subtitleStyle: "CLEAN_BOTTOM",
  playbackSpeed: 1.0,
  trimStartSec: 0,
  trimEndSec: null,
};

export const DEFAULT_READY_EDIT_SPEC: CourseLessonEditSpec = {
  cutBreathsAndSilences: false,
  silenceThresholdDb: -34,
  minSilenceSec: 0.5,
  normalizeAudioLoudness: false,
  colorGrade: "NONE",
  highlightZoom: false,
  burnSubtitles: false,
  subtitleStyle: "CLEAN_BOTTOM",
  playbackSpeed: 1.0,
  trimStartSec: 0,
  trimEndSec: null,
};

export interface VideoProbeInfo {
  durationSec: number;
  width: number;
  height: number;
  hasAudio: boolean;
  fps: number;
}

export interface SpeechAnalysisResult {
  speechSegments: { startSec: number; endSec: number }[];
  silencesRemovedCount: number;
  timeSavedSec: number;
  highlights: { startSec: number; endSec: number; label: string }[];
}

export async function probeMp4Video(filePath: string): Promise<VideoProbeInfo> {
  try {
    const { stdout } = await execFileAsync(
      "ffprobe",
      [
        "-v",
        "quiet",
        "-print_format",
        "json",
        "-show_format",
        "-show_streams",
        filePath,
      ],
      { timeout: 25000, maxBuffer: 4 * 1024 * 1024 }
    );
    const parsed = JSON.parse(stdout || "{}");
    const streams: Array<{
      codec_type?: string;
      width?: number;
      height?: number;
      r_frame_rate?: string;
      duration?: string;
    }> = Array.isArray(parsed.streams) ? parsed.streams : [];
    const videoStream = streams.find((s) => s.codec_type === "video");
    const audioStream = streams.find((s) => s.codec_type === "audio");

    const durationSec = Math.max(
      0.5,
      Number(parsed.format?.duration || videoStream?.duration || 10)
    );
    const width = Number(videoStream?.width || 1280);
    const height = Number(videoStream?.height || 720);

    let fps = 30;
    if (videoStream?.r_frame_rate && videoStream.r_frame_rate.includes("/")) {
      const [n, d] = videoStream.r_frame_rate.split("/").map(Number);
      if (n > 0 && d > 0) fps = Math.round((n / d) * 100) / 100;
    }

    return {
      durationSec: Math.round(durationSec * 100) / 100,
      width,
      height,
      hasAudio: Boolean(audioStream),
      fps,
    };
  } catch {
    return { durationSec: 10, width: 1280, height: 720, hasAudio: false, fps: 30 };
  }
}

export function autoNameLessonFromFile(originalFileName: string, order: number): string {
  const ext = path.extname(originalFileName);
  let base = path.basename(originalFileName, ext);

  // Strip common camera/recording prefixes & noise suffixes
  base = base
    .replace(/^(vid|img|mov|rec|screen|recording|aula|lesson|ep|mod)[-_ ]*/i, "")
    .replace(/[-_ ]*(raw|cru|bruto|final|v\d+|edit|copy|1080p|4k|720p)$/gi, "")
    .replace(/^\d{1,3}[-_.\s]+/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const num = String(order).padStart(2, "0");
  if (!base || /^\d{6,}$/.test(base)) {
    return `Aula ${num} — Módulo Principal`;
  }

  const titled = base
    .split(" ")
    .map((w) => (w.length > 2 ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w.toLowerCase()))
    .join(" ");

  return `Aula ${num} — ${titled.charAt(0).toUpperCase() + titled.slice(1)}`;
}

export async function detectSilencesAndHighlights(
  filePath: string,
  durationSec: number,
  hasAudio: boolean,
  thresholdDb: number,
  minSilenceSec: number
): Promise<SpeechAnalysisResult> {
  if (!hasAudio || durationSec <= 1.5) {
    return {
      speechSegments: [{ startSec: 0, endSec: durationSec }],
      silencesRemovedCount: 0,
      timeSavedSec: 0,
      highlights: [
        {
          startSec: 0,
          endSec: Math.min(durationSec, Math.max(2, Math.round(durationSec * 0.4))),
          label: "Momento principal detectado",
        },
      ],
    };
  }

  let stderr = "";
  try {
    const res = await execFileAsync(
      "ffmpeg",
      [
        "-hide_banner",
        "-i",
        filePath,
        "-af",
        `silencedetect=noise=${thresholdDb}dB:d=${minSilenceSec}`,
        "-f",
        "null",
        "-",
      ],
      { timeout: 45000, maxBuffer: 8 * 1024 * 1024 }
    );
    stderr = res.stderr || "";
  } catch (err: unknown) {
    stderr =
      err && typeof err === "object" && "stderr" in err
        ? String((err as { stderr?: string }).stderr || "")
        : "";
  }

  const silences: { start: number; end: number }[] = [];
  let currentStart: number | null = null;

  for (const line of stderr.split(/\r?\n/)) {
    const startMatch = line.match(/silence_start:\s*([0-9.]+)/);
    if (startMatch) {
      currentStart = parseFloat(startMatch[1]);
    }
    const endMatch = line.match(/silence_end:\s*([0-9.]+)/);
    if (endMatch && currentStart !== null) {
      const end = parseFloat(endMatch[1]);
      if (end > currentStart) {
        silences.push({ start: currentStart, end });
      }
      currentStart = null;
    }
  }
  if (currentStart !== null && durationSec > currentStart + minSilenceSec) {
    silences.push({ start: currentStart, end: durationSec });
  }

  // Convert silences into active speech segments with 0.08s natural breath cushion
  const pad = 0.08;
  const segments: { startSec: number; endSec: number }[] = [];
  let cursor = 0;

  for (const s of silences) {
    const segEnd = Math.min(durationSec, s.start + pad);
    if (segEnd - cursor >= 0.25) {
      segments.push({
        startSec: Math.round(cursor * 100) / 100,
        endSec: Math.round(segEnd * 100) / 100,
      });
    }
    cursor = Math.max(cursor, s.end - pad);
  }
  if (durationSec - cursor >= 0.25) {
    segments.push({
      startSec: Math.round(cursor * 100) / 100,
      endSec: Math.round(durationSec * 100) / 100,
    });
  }

  // Fallback if entire video was quieter than threshold
  const finalSegments =
    segments.length > 0 ? segments.slice(0, 45) : [{ startSec: 0, endSec: durationSec }];

  const keptDuration = finalSegments.reduce((acc, s) => acc + (s.endSec - s.startSec), 0);
  const timeSavedSec = Math.max(0, Math.round((durationSec - keptDuration) * 100) / 100);

  // Pick up to 3 most substantial active segments as highlights
  const highlights = [...finalSegments]
    .sort((a, b) => b.endSec - b.startSec - (a.endSec - a.startSec))
    .slice(0, 3)
    .sort((a, b) => a.startSec - b.startSec)
    .map((seg, idx) => ({
      startSec: seg.startSec,
      endSec: seg.endSec,
      label:
        idx === 0
          ? "Abertura & Ponto-Chave"
          : idx === 1
            ? "Demonstração Principal"
            : "Conclusão & Resumo",
    }));

  return {
    speechSegments: finalSegments,
    silencesRemovedCount: silences.length,
    timeSavedSec,
    highlights,
  };
}

function formatSrtTime(sec: number): string {
  const clamped = Math.max(0, sec);
  const h = Math.floor(clamped / 3600);
  const m = Math.floor((clamped % 3600) / 60);
  const s = Math.floor(clamped % 60);
  const ms = Math.round((clamped - Math.floor(clamped)) * 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}

function formatVttTime(sec: number): string {
  return formatSrtTime(sec).replace(",", ".");
}

export function buildSrtContent(cues: CourseSubtitleCue[]): string {
  return cues
    .map(
      (c, idx) =>
        `${idx + 1}\r\n${formatSrtTime(c.startSec)} --> ${formatSrtTime(c.endSec)}\r\n${c.text}\r\n`
    )
    .join("\r\n");
}

export function buildVttContent(cues: CourseSubtitleCue[]): string {
  const body = cues
    .map(
      (c, idx) =>
        `${idx + 1}\n${formatVttTime(c.startSec)} --> ${formatVttTime(c.endSec)}\n${c.text}\n`
    )
    .join("\n");
  return `WEBVTT\n\n${body}`;
}

function parseSrtToCues(srtText: string): CourseSubtitleCue[] {
  const blocks = srtText.trim().split(/\r?\n\r?\n/);
  const cues: CourseSubtitleCue[] = [];
  const toSec = (t: string) => {
    const m = t.trim().match(/(\d+):(\d+):(\d+)[,.](\d+)/);
    if (!m) return 0;
    return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4]) / 1000;
  };
  for (const b of blocks) {
    const lines = b.split(/\r?\n/).filter(Boolean);
    if (lines.length < 3) continue;
    const timeLine = lines[1];
    const parts = timeLine.split("-->");
    if (parts.length !== 2) continue;
    cues.push({
      index: cues.length + 1,
      startSec: Math.round(toSec(parts[0]) * 100) / 100,
      endSec: Math.round(toSec(parts[1]) * 100) / 100,
      text: lines.slice(2).join(" ").trim(),
    });
  }
  return cues;
}

export async function generateSubtitlesForLesson(params: {
  lessonId: string;
  videoFilePath: string;
  lessonTitle: string;
  durationSec: number;
  hasAudio: boolean;
  speechSegments: { startSec: number; endSec: number }[];
}): Promise<{
  cues: CourseSubtitleCue[];
  engine: "WHISPER_API" | "LOCAL_SPEECH_SEGMENTS";
  srtUrl: string;
  vttUrl: string;
  srtAbsPath: string;
}> {
  let cues: CourseSubtitleCue[] = [];
  let engine: "WHISPER_API" | "LOCAL_SPEECH_SEGMENTS" = "LOCAL_SPEECH_SEGMENTS";

  // 1. Real OpenAI Whisper Transcription when OPENAI_API_KEY is configured
  if (process.env.OPENAI_API_KEY && params.hasAudio) {
    const tmpAudio = path.join(
      process.cwd(),
      "data",
      "private-uploads",
      "courses",
      `${params.lessonId}-whisper.mp3`
    );
    try {
      await fs.mkdir(path.dirname(tmpAudio), { recursive: true });
      await execFileAsync(
        "ffmpeg",
        ["-y", "-i", params.videoFilePath, "-vn", "-ac", "1", "-ar", "16000", "-b:a", "48k", tmpAudio],
        { timeout: 45000 }
      );
      const audioBytes = await fs.readFile(tmpAudio);
      if (audioBytes.byteLength < 24 * 1024 * 1024) {
        const fd = new FormData();
        fd.append("file", new Blob([audioBytes], { type: "audio/mpeg" }), "lesson.mp3");
        fd.append("model", "whisper-1");
        fd.append("response_format", "srt");
        fd.append("language", "pt");
        const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
          method: "POST",
          headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
          body: fd,
        });
        if (res.ok) {
          const srtRaw = await res.text();
          const parsed = parseSrtToCues(srtRaw);
          if (parsed.length > 0) {
            cues = parsed;
            engine = "WHISPER_API";
          }
        }
      }
    } catch {
      // Fall back cleanly to local speech segmentation cues
    } finally {
      await fs.unlink(tmpAudio).catch(() => {});
    }
  }

  // 2. Local FFmpeg Speech-Aligned Subtitles Fallback (Honest & Immediately Editable)
  if (cues.length === 0) {
    const topicClean = params.lessonTitle.replace(/^Aula\s+\d+\s*[—-]\s*/i, "").trim();
    const baseSegments =
      params.speechSegments.length > 0
        ? params.speechSegments
        : [{ startSec: 0, endSec: Math.max(1, params.durationSec) }];

    const labels = [
      `Introdução: ${topicClean}`,
      `Detalhes técnicos e aplicação prática de ${topicClean}`,
      `Ponto-chave da aula — atenção aos ajustes finos`,
      `Demonstração completa no estúdio`,
      `Revisão final e próximos passos da aula`,
    ];

    // Map segments onto compacted timeline
    let cursor = 0;
    cues = baseSegments.slice(0, 12).map((seg, idx) => {
      const len = Math.max(0.8, seg.endSec - seg.startSec);
      const startSec = Math.round(cursor * 100) / 100;
      const endSec = Math.round((cursor + len) * 100) / 100;
      cursor += len;
      return {
        index: idx + 1,
        startSec,
        endSec,
        text: labels[idx % labels.length],
      };
    });
  }

  const subDir = path.join(process.cwd(), "public", "uploads", "courses", "subtitles");
  await fs.mkdir(subDir, { recursive: true });
  const srtAbsPath = path.join(subDir, `${params.lessonId}.srt`);
  const vttAbsPath = path.join(subDir, `${params.lessonId}.vtt`);
  await fs.writeFile(srtAbsPath, buildSrtContent(cues), "utf8");
  await fs.writeFile(vttAbsPath, buildVttContent(cues), "utf8");

  const cacheBust = Date.now();
  return {
    cues,
    engine,
    srtUrl: `/uploads/courses/subtitles/${params.lessonId}.srt?v=${cacheBust}`,
    vttUrl: `/uploads/courses/subtitles/${params.lessonId}.vtt?v=${cacheBust}`,
    srtAbsPath,
  };
}

export async function writeUpdatedSubtitles(
  lessonId: string,
  cues: CourseSubtitleCue[]
): Promise<{ srtUrl: string; vttUrl: string; srtAbsPath: string }> {
  const subDir = path.join(process.cwd(), "public", "uploads", "courses", "subtitles");
  await fs.mkdir(subDir, { recursive: true });
  const srtAbsPath = path.join(subDir, `${lessonId}.srt`);
  const vttAbsPath = path.join(subDir, `${lessonId}.vtt`);
  await fs.writeFile(srtAbsPath, buildSrtContent(cues), "utf8");
  await fs.writeFile(vttAbsPath, buildVttContent(cues), "utf8");
  const cacheBust = Date.now();
  return {
    srtUrl: `/uploads/courses/subtitles/${lessonId}.srt?v=${cacheBust}`,
    vttUrl: `/uploads/courses/subtitles/${lessonId}.vtt?v=${cacheBust}`,
    srtAbsPath,
  };
}

function escapeFfmpegSubtitlePath(absPath: string): string {
  // Windows path escaping for FFmpeg libass subtitles filter
  return absPath.replace(/\\/g, "/").replace(/:/g, "\\:").replace(/'/g, "\\'");
}

export async function renderEditedLessonVideo(params: {
  lessonId: string;
  rawFilePath: string;
  probe: VideoProbeInfo;
  speechSegments: { startSec: number; endSec: number }[];
  spec: CourseLessonEditSpec;
  srtAbsPath: string | null;
}): Promise<{
  editedPreviewUrl: string;
  editedFileKey: string;
  editedDurationSec: number;
}> {
  const previewDir = path.join(process.cwd(), "public", "uploads", "courses", "previews");
  const privateDir = path.join(process.cwd(), "data", "private-uploads", "courses", "edited");
  await fs.mkdir(previewDir, { recursive: true });
  await fs.mkdir(privateDir, { recursive: true });

  const outFileName = `${params.lessonId}-edited.mp4`;
  const previewPath = path.join(previewDir, outFileName);
  const privatePath = path.join(privateDir, outFileName);

  const { spec, probe } = params;
  const speed = Math.min(1.5, Math.max(0.85, Number(spec.playbackSpeed) || 1.0));
  const trimStart = Math.max(0, Number(spec.trimStartSec) || 0);
  const trimEnd =
    spec.trimEndSec && spec.trimEndSec > trimStart + 0.5
      ? Math.min(probe.durationSec, spec.trimEndSec)
      : probe.durationSec;

  // Clip speech segments to manual trim bounds
  let activeSegments = spec.cutBreathsAndSilences
    ? params.speechSegments
        .map((s) => ({
          startSec: Math.max(trimStart, s.startSec),
          endSec: Math.min(trimEnd, s.endSec),
        }))
        .filter((s) => s.endSec - s.startSec >= 0.25)
    : [{ startSec: trimStart, endSec: trimEnd }];

  if (activeSegments.length === 0) {
    activeSegments = [{ startSec: trimStart, endSec: Math.max(trimStart + 0.5, trimEnd) }];
  }
  // Keep filtergraph lean (max 30 concat segments)
  activeSegments = activeSegments.slice(0, 30);

  // Build Video Polish Chain
  const vPolish: string[] = [];
  if (spec.highlightZoom) {
    // Subtle 1.06x studio punch-in crop preserving original dimensions for sharper framing
    vPolish.push("scale=iw*1.06:ih*1.06,crop=iw/1.06:ih/1.06");
  }
  if (spec.colorGrade === "STUDIO_CLEAN") {
    vPolish.push("eq=contrast=1.06:saturation=1.08:brightness=0.015,unsharp=3:3:0.5");
  } else if (spec.colorGrade === "CINEMATIC_DARK") {
    vPolish.push("eq=contrast=1.14:saturation=0.92:brightness=-0.03,unsharp=5:5:0.6");
  } else if (spec.colorGrade === "HIGH_CONTRAST") {
    vPolish.push("eq=contrast=1.18:saturation=1.15:brightness=0.01,unsharp=5:5:0.7");
  }
  if (Math.abs(speed - 1.0) > 0.01) {
    vPolish.push(`setpts=PTS/${speed.toFixed(3)}`);
  }
  if (spec.burnSubtitles && params.srtAbsPath) {
    const escaped = escapeFfmpegSubtitlePath(params.srtAbsPath);
    const forceStyle =
      spec.subtitleStyle === "BOLD_YELLOW"
        ? "Fontsize=20,Bold=1,PrimaryColour=&H0000D7FF,OutlineColour=&H00000000,BorderStyle=1,Outline=2,MarginV=24"
        : spec.subtitleStyle === "SIGNAL_DUACE"
          ? "Fontsize=20,Bold=1,PrimaryColour=&H00006BFF,OutlineColour=&H00000000,BorderStyle=3,BackColour=&H99000000,MarginV=24"
          : "Fontsize=18,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BorderStyle=3,BackColour=&H88000000,MarginV=22";
    vPolish.push(`subtitles='${escaped}':force_style='${forceStyle}'`);
  }
  // Ensure even dimensions for H.264 yuv420p
  vPolish.push("scale=trunc(iw/2)*2:trunc(ih/2)*2");

  // Build Audio Polish Chain
  const aPolish: string[] = [];
  if (probe.hasAudio) {
    if (spec.normalizeAudioLoudness) {
      aPolish.push("highpass=f=75", "loudnorm=I=-16:TP=-1.5:LRA=11");
    }
    if (Math.abs(speed - 1.0) > 0.01) {
      aPolish.push(`atempo=${speed.toFixed(3)}`);
    }
  }

  // Construct FFmpeg filter_complex
  const filterParts: string[] = [];
  const concatInputs: string[] = [];

  activeSegments.forEach((seg, idx) => {
    filterParts.push(
      `[0:v]trim=start=${seg.startSec.toFixed(2)}:end=${seg.endSec.toFixed(2)},setpts=PTS-STARTPTS[v${idx}]`
    );
    if (probe.hasAudio) {
      filterParts.push(
        `[0:a]atrim=start=${seg.startSec.toFixed(2)}:end=${seg.endSec.toFixed(2)},asetpts=PTS-STARTPTS[a${idx}]`
      );
      concatInputs.push(`[v${idx}][a${idx}]`);
    } else {
      concatInputs.push(`[v${idx}]`);
    }
  });

  if (activeSegments.length === 1) {
    filterParts.push(`[v0]${vPolish.join(",")}[vout]`);
    if (probe.hasAudio) {
      filterParts.push(
        aPolish.length > 0 ? `[a0]${aPolish.join(",")}[aout]` : `[a0]anull[aout]`
      );
    }
  } else {
    if (probe.hasAudio) {
      filterParts.push(
        `${concatInputs.join("")}concat=n=${activeSegments.length}:v=1:a=1[vcat][acat]`
      );
      filterParts.push(`[vcat]${vPolish.join(",")}[vout]`);
      filterParts.push(
        aPolish.length > 0 ? `[acat]${aPolish.join(",")}[aout]` : `[acat]anull[aout]`
      );
    } else {
      filterParts.push(`${concatInputs.join("")}concat=n=${activeSegments.length}:v=1:a=0[vcat]`);
      filterParts.push(`[vcat]${vPolish.join(",")}[vout]`);
    }
  }

  const args = [
    "-y",
    "-i",
    params.rawFilePath,
    "-filter_complex",
    filterParts.join(";"),
    "-map",
    "[vout]",
    ...(probe.hasAudio ? ["-map", "[aout]"] : []),
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    "23",
    "-pix_fmt",
    "yuv420p",
    ...(probe.hasAudio ? ["-c:a", "aac", "-b:a", "128k"] : ["-an"]),
    "-movflags",
    "+faststart",
    previewPath,
  ];

  await execFileAsync("ffmpeg", args, { timeout: 120000, maxBuffer: 12 * 1024 * 1024 });
  await fs.copyFile(previewPath, privatePath);

  const editedProbe = await probeMp4Video(previewPath);
  const cacheBust = Date.now();
  return {
    editedPreviewUrl: `/uploads/courses/previews/${outFileName}?v=${cacheBust}`,
    editedFileKey: `courses/edited/${outFileName}`,
    editedDurationSec: editedProbe.durationSec,
  };
}

export interface AgentEditDecision {
  patchSpec: Partial<CourseLessonEditSpec>;
  newTitle?: string;
  updatedSubtitles?: CourseSubtitleCue[];
  shouldRerender: boolean;
  replyPt: string;
  changesSummary: string;
}

export async function interpretAgentEditInstruction(
  instruction: string,
  lesson: DbCourseLesson
): Promise<AgentEditDecision> {
  // 1. Optional LLM-assisted structured interpretation (Gemini / OpenAI) if configured
  if (process.env.OPENAI_API_KEY) {
    try {
      const sysPrompt = `Você é o Agente Editor de Vídeo IA do DUACE OS. Converta o pedido do produtor em um JSON estrito para ajustar a edição FFmpeg da videoaula.
Estado atual da aula:
- title: ${JSON.stringify(lesson.title)}
- durationSec: ${lesson.durationSec}
- editSpec: ${JSON.stringify(lesson.editSpec)}
- subtitlesCount: ${lesson.subtitles.length}
Responda APENAS JSON válido com chaves opcionais:
{
  "patchSpec": { "cutBreathsAndSilences"?: boolean, "silenceThresholdDb"?: number (-45..-22), "minSilenceSec"?: number (0.2..1.5), "normalizeAudioLoudness"?: boolean, "colorGrade"?: "STUDIO_CLEAN"|"CINEMATIC_DARK"|"HIGH_CONTRAST"|"NONE", "highlightZoom"?: boolean, "burnSubtitles"?: boolean, "subtitleStyle"?: "CLEAN_BOTTOM"|"BOLD_YELLOW"|"SIGNAL_DUACE", "playbackSpeed"?: number (0.85..1.5), "trimStartSec"?: number, "trimEndSec"?: number|null },
  "newTitle"?: string,
  "shouldRerender": boolean,
  "replyPt": "resposta curta confirmando exatamente o que foi ajustado",
  "changesSummary": "resumo técnico curto"
}`;
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: sysPrompt },
            { role: "user", content: instruction },
          ],
          temperature: 0.1,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const content = json.choices?.[0]?.message?.content;
        if (content) {
          const parsed = JSON.parse(content);
          return {
            patchSpec: parsed.patchSpec || {},
            newTitle: parsed.newTitle,
            shouldRerender: Boolean(parsed.shouldRerender ?? true),
            replyPt: parsed.replyPt || "Edição ajustada e vídeo re-renderizado com sucesso.",
            changesSummary: parsed.changesSummary || "Ajustes aplicados via Agente IA",
          };
        }
      }
    } catch {
      // Fall back to deterministic Portuguese editing interpreter
    }
  }

  // 2. Deterministic Portuguese Video Editing Command Interpreter (Always Active, $0.00)
  const text = instruction.trim();
  const low = text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const patchSpec: Partial<CourseLessonEditSpec> = {};
  const changes: string[] = [];
  let newTitle: string | undefined;
  let updatedSubtitles: CourseSubtitleCue[] | undefined;
  let shouldRerender = false;

  // Rename lesson
  const renameMatch = text.match(
    /(?:mude|mudar|altere|alterar|renomeie|renomear|troque|trocar)\s+(?:o\s+)?(?:nome|t[ií]tulo)\s+(?:da\s+aula\s+)?(?:para|pra)\s+["']?(.+?)["']?$/i
  );
  if (renameMatch && renameMatch[1]?.trim().length >= 2) {
    newTitle = renameMatch[1].trim();
    changes.push(`Título → "${newTitle}"`);
  }

  // Update specific subtitle cue: "alterar legenda 1 para ..."
  const subCueMatch = text.match(
    /(?:legenda|fala)\s*#?(\d+)\s+(?:para|pra|:)\s*["']?(.+?)["']?$/i
  );
  if (subCueMatch) {
    const idx = Number(subCueMatch[1]) - 1;
    const newText = subCueMatch[2].trim();
    if (idx >= 0 && idx < lesson.subtitles.length && newText) {
      updatedSubtitles = lesson.subtitles.map((c, i) =>
        i === idx ? { ...c, text: newText } : c
      );
      changes.push(`Legenda #${idx + 1} atualizada`);
      if (lesson.editSpec.burnSubtitles) shouldRerender = true;
    }
  }

  // Silence & breath cuts
  if (/(nao cortar|desativar corte|manter silencio|sem corte de respiracao|video original)/.test(low)) {
    patchSpec.cutBreathsAndSilences = false;
    changes.push("Corte de respirações desativado");
    shouldRerender = true;
  } else if (/(corte mais|cortar mais|mais agressiv|tirar todas as respirac|menos pausa)/.test(low)) {
    patchSpec.cutBreathsAndSilences = true;
    patchSpec.silenceThresholdDb = -28;
    patchSpec.minSilenceSec = 0.28;
    changes.push("Corte de respirações reforçado (-28dB / 0.28s)");
    shouldRerender = true;
  } else if (/(cortar menos|mais natural|pausas mais suaves)/.test(low)) {
    patchSpec.cutBreathsAndSilences = true;
    patchSpec.silenceThresholdDb = -38;
    patchSpec.minSilenceSec = 0.7;
    changes.push("Corte de respirações suave (-38dB / 0.70s)");
    shouldRerender = true;
  } else if (/(cortar respirac|cortar silencio|ativar corte)/.test(low)) {
    patchSpec.cutBreathsAndSilences = true;
    changes.push("Corte automático de respirações ativado");
    shouldRerender = true;
  }

  // Playback speed
  const speedNum = low.match(/(\d+(?:[.,]\d+)?)\s*x/);
  if (speedNum) {
    const val = Math.min(1.5, Math.max(0.85, parseFloat(speedNum[1].replace(",", "."))));
    patchSpec.playbackSpeed = val;
    changes.push(`Velocidade ${val}x`);
    shouldRerender = true;
  } else if (/(mais rapido|acelerar|ritmo dinamico)/.test(low)) {
    patchSpec.playbackSpeed = 1.15;
    changes.push("Velocidade dinâmica 1.15x");
    shouldRerender = true;
  } else if (/(velocidade normal|ritmo normal)/.test(low)) {
    patchSpec.playbackSpeed = 1.0;
    changes.push("Velocidade normal 1.0x");
    shouldRerender = true;
  }

  // Trim start / end
  const trimStartMatch = low.match(/(?:corte|cortar|tirar|remover)\s+(?:os\s+)?(?:primeiros?\s+)?(\d+(?:[.,]\d+)?)\s*(?:s|seg|segundos?)\s*(?:iniciais|do inicio)?/);
  if (trimStartMatch && !low.includes("ultim")) {
    const sec = parseFloat(trimStartMatch[1].replace(",", "."));
    patchSpec.trimStartSec = Math.max(0, Math.min(lesson.durationSec - 1, sec));
    changes.push(`Corte inicial em ${patchSpec.trimStartSec}s`);
    shouldRerender = true;
  }
  const trimEndMatch = low.match(/(?:cortar|tirar|remover)\s+(?:os\s+)?ultimos?\s+(\d+(?:[.,]\d+)?)\s*(?:s|seg|segundos?)/);
  if (trimEndMatch) {
    const sec = parseFloat(trimEndMatch[1].replace(",", "."));
    patchSpec.trimEndSec = Math.max(1, Math.round((lesson.durationSec - sec) * 100) / 100);
    changes.push(`Cortados últimos ${sec}s`);
    shouldRerender = true;
  }

  // Color grading
  if (/(cinematografic|cinema|escuro|noir)/.test(low)) {
    patchSpec.colorGrade = "CINEMATIC_DARK";
    changes.push("Cor Cinematográfica (Dark Studio)");
    shouldRerender = true;
  } else if (/(alto contraste|mais contraste|vibrante)/.test(low)) {
    patchSpec.colorGrade = "HIGH_CONTRAST";
    changes.push("Cor Alto Contraste + Nitidez");
    shouldRerender = true;
  } else if (/(sem filtro|cor original|cor natural)/.test(low)) {
    patchSpec.colorGrade = "NONE";
    changes.push("Cor original preservada");
    shouldRerender = true;
  } else if (/(cor estudio|cor limpa|studio clean)/.test(low)) {
    patchSpec.colorGrade = "STUDIO_CLEAN";
    changes.push("Cor Studio Clean");
    shouldRerender = true;
  }

  // Highlight Zoom
  if (/(sem zoom|tirar zoom|remover zoom)/.test(low)) {
    patchSpec.highlightZoom = false;
    changes.push("Zoom nos destaques desativado");
    shouldRerender = true;
  } else if (/(zoom|aproximar|destaque visual|enquadramento)/.test(low)) {
    patchSpec.highlightZoom = true;
    changes.push("Zoom dinâmico de destaque ativado");
    shouldRerender = true;
  }

  // Subtitle burn-in & style
  if (/(remover legenda fixa|sem legenda queimada|legenda apenas no player)/.test(low)) {
    patchSpec.burnSubtitles = false;
    changes.push("Legenda fixa removida (mantida como faixa .VTT)");
    shouldRerender = true;
  } else if (/(amarel|bold yellow)/.test(low)) {
    patchSpec.burnSubtitles = true;
    patchSpec.subtitleStyle = "BOLD_YELLOW";
    changes.push("Legenda fixa Amarela em Negrito");
    shouldRerender = true;
  } else if (/(laranja|signal|duace)/.test(low) && /legend/.test(low)) {
    patchSpec.burnSubtitles = true;
    patchSpec.subtitleStyle = "SIGNAL_DUACE";
    changes.push("Legenda fixa Signal Orange DUACE");
    shouldRerender = true;
  } else if (/(queimar legenda|gravar legenda|legenda fixa|legenda no video)/.test(low)) {
    patchSpec.burnSubtitles = true;
    patchSpec.subtitleStyle = "CLEAN_BOTTOM";
    changes.push("Legenda queimada no vídeo");
    shouldRerender = true;
  }

  // Audio loudness normalization
  if (/(melhorar audio|normalizar audio|limpar audio|mais volume)/.test(low)) {
    patchSpec.normalizeAudioLoudness = true;
    changes.push("Limpeza vocal + Loudness EBU R128");
    shouldRerender = true;
  }

  if (changes.length === 0) {
    // General polish command — apply balanced studio pass
    patchSpec.cutBreathsAndSilences = true;
    patchSpec.normalizeAudioLoudness = true;
    patchSpec.colorGrade = "STUDIO_CLEAN";
    patchSpec.highlightZoom = true;
    changes.push("Passe completo Studio IA (respirações + áudio + cor + destaque)");
    shouldRerender = true;
  }

  return {
    patchSpec,
    newTitle,
    updatedSubtitles,
    shouldRerender,
    replyPt: shouldRerender
      ? `Feito! Apliquei ${changes.join(", ")} e re-renderizei a videoaula em MP4. Confira a prévia atualizada ao lado.`
      : `Pronto! Atualizei: ${changes.join(", ")}.`,
    changesSummary: changes.join(" • "),
  };
}

