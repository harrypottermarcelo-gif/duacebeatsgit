"use client";

import React, { useState } from "react";
import {
  Check,
  Copy,
  Download,
  Film,
  Image as ImageIcon,
  Loader2,
  Megaphone,
  RefreshCw,
  Smartphone,
  Sparkles,
  Youtube,
} from "lucide-react";
import type { DbAiBeatProject } from "@/server/db";

interface AiBeatMediaStudioProps {
  project: DbAiBeatProject;
  ffmpegAvailable: boolean;
  onUpdated: () => Promise<void>;
  onFlash: (ok: boolean, text: string) => void;
}

export function AiBeatMediaStudio({
  project,
  ffmpegAvailable,
  onUpdated,
  onFlash,
}: AiBeatMediaStudioProps) {
  const [coverStyle, setCoverStyle] = useState<"OBSIDIAN_SIGNAL" | "MARBLE_BRONZE" | "NEON_STUDIO">(
    project.coverSet?.style || "OBSIDIAN_SIGNAL"
  );
  const [videoTemplate, setVideoTemplate] = useState<
    "SIGNAL_WAVES" | "SPECTRUM_BARS" | "ORBITAL_DUAL"
  >("SIGNAL_WAVES");
  const [reelsDuration, setReelsDuration] = useState<number>(15);
  const [contentLang, setContentLang] = useState<"pt" | "en">("pt");
  const [busy, setBusy] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Ignore clipboard permissions
    }
  };

  const runMediaAction = async (
    action:
      | "GENERATE_COVERS"
      | "RENDER_YOUTUBE_VIDEO"
      | "RENDER_REELS_VIDEO"
      | "REGENERATE_CONTENT_PACK",
    extra?: Record<string, unknown>
  ) => {
    setBusy(action);
    try {
      const res = await fetch(`/api/admin/ai-beats/${project.id}/media`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          coverStyle,
          template: videoTemplate,
          reelsDurationSec: reelsDuration,
          ...extra,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onFlash(false, data.error || "Erro ao gerar mídia.");
        return;
      }

      if (action === "GENERATE_COVERS") {
        onFlash(true, `Capas 1:1, 16:9 e 9:16 geradas no estilo ${coverStyle}!`);
      } else if (action === "RENDER_YOUTUBE_VIDEO") {
        onFlash(true, `Vídeo YouTube 16:9 (.MP4) renderizado com template ${videoTemplate}!`);
      } else if (action === "RENDER_REELS_VIDEO") {
        onFlash(true, `Vídeo Reels/Shorts 9:16 (.MP4) renderizado com o melhor trecho do beat!`);
      } else {
        onFlash(true, "Pacote de conteúdo PT/EN atualizado.");
      }

      await onUpdated();
    } catch {
      onFlash(false, "Erro de rede ao renderizar mídia.");
    } finally {
      setBusy(null);
    }
  };

  const pack = project.contentPack;

  return (
    <div className="space-y-5">
      {/* ==================== 5.7 AI COVER GENERATOR (1:1, 16:9, 9:16) ==================== */}
      <div className="rounded-2xl border border-white/10 bg-graphite p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-mono text-[10px] font-bold tracking-widest text-signal uppercase">
            <ImageIcon className="h-3.5 w-3.5" />
            <span>AI Cover Generator (1:1 Loja • 16:9 YouTube • 9:16 Reels)</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={coverStyle}
              onChange={(e) =>
                setCoverStyle(
                  e.target.value as "OBSIDIAN_SIGNAL" | "MARBLE_BRONZE" | "NEON_STUDIO"
                )
              }
              className="rounded-lg border border-white/15 bg-obsidian px-2.5 py-1.5 font-mono text-[10px] text-alabaster outline-none"
            >
              <option value="OBSIDIAN_SIGNAL">Estilo: Obsidian × Signal Orange</option>
              <option value="MARBLE_BRONZE">Estilo: Palace × Champagne Bronze</option>
              <option value="NEON_STUDIO">Estilo: Cyan Booth × Studio</option>
            </select>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => runMediaAction("GENERATE_COVERS")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-signal px-3.5 py-1.5 font-mono text-[10px] font-bold text-obsidian uppercase hover:bg-signal-hover disabled:opacity-50"
            >
              {busy === "GENERATE_COVERS" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              Gerar Capas (3 Formatos)
            </button>
          </div>
        </div>

        {project.coverSet ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {[
              { label: "1:1 Loja (1080×1080)", url: project.coverSet.squareUrl, aspect: "aspect-square" },
              { label: "16:9 YouTube (1280×720)", url: project.coverSet.landscapeUrl, aspect: "aspect-video" },
              { label: "9:16 Reels (1080×1920)", url: project.coverSet.verticalUrl, aspect: "aspect-[9/16] max-h-56 mx-auto" },
            ].map((item) => (
              <div
                key={item.label}
                className="flex flex-col justify-between rounded-xl border border-white/10 bg-obsidian p-3"
              >
                <div className="mb-2 font-mono text-[10px] text-muted-dark">{item.label}</div>
                <div className={`relative w-full overflow-hidden rounded-lg border border-white/10 ${item.aspect}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.url}
                    alt={item.label}
                    className="h-full w-full object-cover"
                  />
                </div>
                <a
                  href={item.url}
                  download
                  className="mt-2.5 inline-flex w-full items-center justify-center gap-1 rounded-lg border border-white/12 bg-graphite py-1.5 font-mono text-[10px] text-alabaster uppercase hover:border-signal hover:text-signal"
                >
                  <Download className="h-3 w-3" /> Baixar
                </a>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-4 rounded-xl border border-dashed border-white/10 bg-obsidian/50 p-5 text-center text-xs text-muted-dark">
            Clique em &ldquo;Gerar Capas&rdquo; para criar os 3 formatos coerentes com a atmosfera do beat.
          </p>
        )}
      </div>

      {/* ==================== 5.8 AI MUSIC VIDEO / VISUALIZER GENERATOR ==================== */}
      <div className="rounded-2xl border border-white/10 bg-graphite p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-mono text-[10px] font-bold tracking-widest text-signal uppercase">
              <Film className="h-3.5 w-3.5" />
              <span>AI Music Video &amp; Visualizer Engine (.MP4 H.264 + AAC)</span>
            </div>
            <p className="mt-1 text-[11px] text-muted-dark">
              {ffmpegAvailable
                ? "Motor FFmpeg áudio-reativo ativo localmente ($0,00 por vídeo). Escolha o estilo visual e gere versões diferentes."
                : "FFmpeg indisponível neste ambiente — configure um provedor externo."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={videoTemplate}
              onChange={(e) =>
                setVideoTemplate(
                  e.target.value as "SIGNAL_WAVES" | "SPECTRUM_BARS" | "ORBITAL_DUAL"
                )
              }
              className="rounded-lg border border-white/15 bg-obsidian px-2.5 py-1.5 font-mono text-[10px] text-alabaster outline-none"
            >
              <option value="SIGNAL_WAVES">Template: Ondas Signal Orange</option>
              <option value="SPECTRUM_BARS">Template: Espectro de Frequências</option>
              <option value="ORBITAL_DUAL">Template: Escopo Orbital + Onda</option>
            </select>

            <select
              value={reelsDuration}
              onChange={(e) => setReelsDuration(Number(e.target.value))}
              className="rounded-lg border border-white/15 bg-obsidian px-2.5 py-1.5 font-mono text-[10px] text-alabaster outline-none"
            >
              <option value={15}>Reels: 15s</option>
              <option value={30}>Reels: 30s</option>
              <option value={45}>Reels: 45s</option>
            </select>
          </div>
        </div>

        {project.highlightWindow && (
          <div className="mt-3 rounded-lg border border-bronze/30 bg-bronze/10 px-3 py-2 font-mono text-[10px] text-bronze-soft">
            Trecho selecionado pela IA: {project.highlightWindow.reasonPt}
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={busy !== null || !ffmpegAvailable}
            onClick={() => runMediaAction("RENDER_YOUTUBE_VIDEO")}
            className="inline-flex items-center gap-2 rounded-xl bg-signal px-4 py-2.5 font-mono text-[11px] font-bold text-obsidian uppercase hover:bg-signal-hover disabled:opacity-50"
          >
            {busy === "RENDER_YOUTUBE_VIDEO" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Youtube className="h-4 w-4" />
            )}
            Renderizar YouTube 16:9 (.MP4)
          </button>

          <button
            type="button"
            disabled={busy !== null || !ffmpegAvailable}
            onClick={() => runMediaAction("RENDER_REELS_VIDEO")}
            className="inline-flex items-center gap-2 rounded-xl border border-signal/50 bg-signal/15 px-4 py-2.5 font-mono text-[11px] font-bold text-signal uppercase hover:bg-signal hover:text-obsidian disabled:opacity-50"
          >
            {busy === "RENDER_REELS_VIDEO" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Smartphone className="h-4 w-4" />
            )}
            Renderizar Reels / Shorts 9:16 (.MP4)
          </button>
        </div>

        {/* Rendered MP4 Players */}
        {(project.youtubeVideo || project.reelsVideo) && (
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {project.youtubeVideo && (
              <div className="rounded-xl border border-white/10 bg-obsidian p-3.5">
                <div className="mb-2 flex items-center justify-between font-mono text-[10px] text-signal uppercase">
                  <span>YouTube 16:9 • {project.youtubeVideo.template}</span>
                  <span>{(project.youtubeVideo.fileSizeBytes / 1024).toFixed(0)} KB</span>
                </div>
                <video
                  key={project.youtubeVideo.videoUrl}
                  src={project.youtubeVideo.videoUrl}
                  controls
                  className="aspect-video w-full rounded-lg bg-black"
                />
                <a
                  href={project.youtubeVideo.videoUrl}
                  download
                  className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-graphite py-1.5 font-mono text-[10px] text-alabaster uppercase hover:border-signal hover:text-signal"
                >
                  <Download className="h-3.5 w-3.5" /> Baixar MP4 YouTube (16:9)
                </a>
              </div>
            )}

            {project.reelsVideo && (
              <div className="rounded-xl border border-white/10 bg-obsidian p-3.5">
                <div className="mb-2 flex items-center justify-between font-mono text-[10px] text-bronze-soft uppercase">
                  <span>
                    Reels 9:16 ({project.reelsVideo.startSec}s–
                    {project.reelsVideo.startSec + project.reelsVideo.durationSec}s)
                  </span>
                  <span>{(project.reelsVideo.fileSizeBytes / 1024).toFixed(0)} KB</span>
                </div>
                <video
                  key={project.reelsVideo.videoUrl}
                  src={project.reelsVideo.videoUrl}
                  controls
                  className="mx-auto max-h-72 rounded-lg bg-black"
                />
                <a
                  href={project.reelsVideo.videoUrl}
                  download
                  className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-graphite py-1.5 font-mono text-[10px] text-alabaster uppercase hover:border-signal hover:text-signal"
                >
                  <Download className="h-3.5 w-3.5" /> Baixar MP4 Reels/Shorts (9:16)
                </a>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ==================== 5.9 AI CONTENT MANAGER (PT & EN) ==================== */}
      <div className="rounded-2xl border border-white/10 bg-graphite p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-mono text-[10px] font-bold tracking-widest text-signal uppercase">
            <Megaphone className="h-3.5 w-3.5" />
            <span>AI Content Manager (YouTube • Instagram Reels • Promo PT/EN)</span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border border-white/10 bg-obsidian p-0.5 font-mono text-[10px]">
              <button
                type="button"
                onClick={() => setContentLang("pt")}
                className={`rounded px-2.5 py-1 uppercase ${
                  contentLang === "pt" ? "bg-signal font-bold text-obsidian" : "text-silver"
                }`}
              >
                PT-BR
              </button>
              <button
                type="button"
                onClick={() => setContentLang("en")}
                className={`rounded px-2.5 py-1 uppercase ${
                  contentLang === "en" ? "bg-signal font-bold text-obsidian" : "text-silver"
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              disabled={busy !== null}
              onClick={() => runMediaAction("REGENERATE_CONTENT_PACK")}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-obsidian px-2.5 py-1.5 font-mono text-[10px] text-silver uppercase hover:border-signal hover:text-signal"
            >
              <RefreshCw className="h-3 w-3" /> Atualizar Textos
            </button>
          </div>
        </div>

        {pack ? (
          <div className="mt-4 space-y-3">
            {[
              {
                key: "yt-title",
                label: "Título YouTube",
                value: contentLang === "pt" ? pack.youtubeTitlePt : pack.youtubeTitleEn,
              },
              {
                key: "yt-desc",
                label: "Descrição YouTube (com CTA para Loja)",
                value: contentLang === "pt" ? pack.youtubeDescriptionPt : pack.youtubeDescriptionEn,
                multiline: true,
              },
              {
                key: "yt-tags",
                label: "Tags YouTube",
                value: pack.youtubeTags.join(", "),
              },
              {
                key: "ig-cap",
                label: "Legenda Instagram Reels + Hashtags",
                value: contentLang === "pt" ? pack.instagramCaptionPt : pack.instagramCaptionEn,
                multiline: true,
              },
              {
                key: "promo",
                label: "Texto Promocional Curto (Stories / WhatsApp)",
                value: contentLang === "pt" ? pack.promoTextPt : pack.promoTextEn,
              },
            ].map((field) => (
              <div
                key={field.key}
                className="rounded-xl border border-white/8 bg-obsidian p-3.5"
              >
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="font-mono text-[10px] text-bronze-soft uppercase">
                    {field.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(field.key, field.value)}
                    className="inline-flex items-center gap-1 rounded bg-graphite px-2 py-1 font-mono text-[10px] text-alabaster hover:text-signal"
                  >
                    {copiedKey === field.key ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" /> Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> Copiar
                      </>
                    )}
                  </button>
                </div>
                {field.multiline ? (
                  <pre className="max-h-36 overflow-y-auto whitespace-pre-wrap font-sans text-xs leading-relaxed text-silver/90">
                    {field.value}
                  </pre>
                ) : (
                  <p className="text-xs text-silver/90">{field.value}</p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-xs text-muted-dark">
            Clique em &ldquo;Atualizar Textos&rdquo; para gerar o pacote completo de publicação.
          </p>
        )}
      </div>
    </div>
  );
}

