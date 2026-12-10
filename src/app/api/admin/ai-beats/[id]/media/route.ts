import { NextRequest, NextResponse } from "next/server";
import path from "node:path";
import { z } from "zod";
import { getClientIp, requireUserPermission } from "@/server/auth";
import { generateId } from "@/server/crypto";
import { appendAudit, mutateDb, readDb } from "@/server/db";
import {
  CoverThemeStyle,
  generateBeatCoverSet,
} from "@/server/ai-cover-generator";
import { generateAiContentPack } from "@/server/ai-content-manager";
import {
  renderBeatVisualizerMp4,
  selectBestHighlightWindow,
  VisualizerTemplate,
} from "@/server/ai-video-generator";

export const runtime = "nodejs";

const mediaActionSchema = z.object({
  action: z.enum([
    "GENERATE_COVERS",
    "RENDER_YOUTUBE_VIDEO",
    "RENDER_REELS_VIDEO",
    "REGENERATE_CONTENT_PACK",
  ]),
  coverStyle: z.enum(["OBSIDIAN_SIGNAL", "MARBLE_BRONZE", "NEON_STUDIO"]).optional(),
  preferExternalImageAi: z.boolean().optional().default(false),
  template: z.enum(["SIGNAL_WAVES", "SPECTRUM_BARS", "ORBITAL_DUAL"]).optional().default("SIGNAL_WAVES"),
  reelsDurationSec: z.number().min(3).max(60).optional().default(15),
  reelsStartSec: z.number().min(0).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireUserPermission(req, "marketplace.manage");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    const body = await req.json();
    const parsed = mediaActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Parâmetros inválidos para geração audiovisual." },
        { status: 400 }
      );
    }

    const db = await readDb();
    const project = db.aiBeatProjects.find((p) => p.id === id);
    if (!project || !project.analysis) {
      return NextResponse.json(
        { error: "Projeto ou análise DSP não encontrados." },
        { status: 404 }
      );
    }

    const title = project.chosenTitle || project.originalFileName.replace(/\.(wav|mp3)$/i, "");
    const { action } = parsed.data;

    // 1. GENERATE / REGENERATE 1:1, 16:9, 9:16 COVERS
    if (action === "GENERATE_COVERS") {
      const style: CoverThemeStyle = parsed.data.coverStyle || "OBSIDIAN_SIGNAL";
      const coverSet = await generateBeatCoverSet({
        projectId: project.id,
        title,
        analysis: project.analysis,
        style,
        preferExternalImageAi: parsed.data.preferExternalImageAi,
      });

      const contentPack = generateAiContentPack({
        title,
        analysis: project.analysis,
        thumbnailUrl: coverSet.landscapeUrl,
      });

      const updated = await mutateDb((d) => {
        const p = d.aiBeatProjects.find((x) => x.id === id);
        if (!p) return null;
        p.coverSet = coverSet;
        p.coverUrl = coverSet.squareUrl;
        p.contentPack = contentPack;
        p.totalCostUsd = Math.round((p.totalCostUsd + coverSet.estimatedCostUsd) * 10000) / 10000;
        const st = p.steps.find((s) => s.key === "COVER_ART");
        if (st) {
          st.status = "DONE";
          st.detail = `Capas 1:1, 16:9 e 9:16 geradas (estilo ${style}, ${coverSet.provider}).`;
          st.updatedAt = new Date().toISOString();
        }
        p.updatedAt = new Date().toISOString();
        d.aiCostLogs.unshift({
          id: generateId("aic"),
          projectId: id,
          beatTitle: title,
          category: "IMAGE_COVER",
          provider: coverSet.provider,
          costUsd: coverSet.estimatedCostUsd,
          createdAt: new Date().toISOString(),
        });
        appendAudit(d, {
          actorId: auth.user.id,
          actorEmail: auth.user.email,
          actorRole: auth.user.role,
          action: "AI_COVERS_GENERATED",
          entityType: "AI_BEAT_PROJECT",
          entityId: id,
          details: `Capas 1:1, 16:9 e 9:16 geradas para "${title}" (${style} / ${coverSet.provider}).`,
          ip: getClientIp(req),
        });
        return p;
      });

      return NextResponse.json({ ok: true, project: updated });
    }

    // 2. REGENERATE CONTENT MANAGER PACK (PT & EN)
    if (action === "REGENERATE_CONTENT_PACK") {
      const thumb = project.coverSet?.landscapeUrl || project.coverUrl;
      const pack = generateAiContentPack({
        title,
        analysis: project.analysis,
        thumbnailUrl: thumb,
      });

      const updated = await mutateDb((d) => {
        const p = d.aiBeatProjects.find((x) => x.id === id);
        if (!p) return null;
        p.contentPack = pack;
        const st = p.steps.find((s) => s.key === "CONTENT_PACK");
        if (st) {
          st.status = "DONE";
          st.detail = `Conteúdo bilíngue atualizado para "${title}".`;
          st.updatedAt = new Date().toISOString();
        }
        p.updatedAt = new Date().toISOString();
        return p;
      });

      return NextResponse.json({ ok: true, project: updated });
    }

    // 3. RENDER REAL MP4 VIDEOS (YOUTUBE 16:9 OR REELS/SHORTS 9:16)
    let coverSet = project.coverSet;
    if (!coverSet) {
      coverSet = await generateBeatCoverSet({
        projectId: project.id,
        title,
        analysis: project.analysis,
        style: "OBSIDIAN_SIGNAL",
      });
    }

    const audioPath = path.join(process.cwd(), "data", "private-uploads", project.privateMasterKey);
    const template: VisualizerTemplate = parsed.data.template;

    if (action === "RENDER_YOUTUBE_VIDEO") {
      // Render up to 30s preview or full duration (capped at 180s for fast server response)
      const ytDuration = Math.min(Math.max(3, Math.floor(project.analysis.durationSec)), 60);
      const video = await renderBeatVisualizerMp4({
        projectId: project.id,
        audioFilePath: audioPath,
        coverImagePath: coverSet.landscapePngPath,
        format: "YOUTUBE_16_9",
        template,
        startSec: 0,
        durationSec: ytDuration,
      });

      const updated = await mutateDb((d) => {
        const p = d.aiBeatProjects.find((x) => x.id === id);
        if (!p) return null;
        p.coverSet = coverSet;
        p.youtubeVideo = video;
        const st = p.steps.find((s) => s.key === "VIDEO_YOUTUBE");
        if (st) {
          st.status = "DONE";
          st.detail = `MP4 16:9 (${video.width}x${video.height}, ${video.durationSec}s, ${template}) renderizado.`;
          st.updatedAt = new Date().toISOString();
        }
        p.updatedAt = new Date().toISOString();
        d.aiCostLogs.unshift({
          id: generateId("aic"),
          projectId: id,
          beatTitle: title,
          category: "VIDEO_VISUALIZER",
          provider: video.provider,
          costUsd: video.estimatedCostUsd,
          createdAt: new Date().toISOString(),
        });
        appendAudit(d, {
          actorId: auth.user.id,
          actorEmail: auth.user.email,
          actorRole: auth.user.role,
          action: "AI_YOUTUBE_VIDEO_RENDERED",
          entityType: "AI_BEAT_PROJECT",
          entityId: id,
          details: `Visualizer YouTube 16:9 renderizado (${template}, ${(video.fileSizeBytes / 1024).toFixed(0)} KB).`,
          ip: getClientIp(req),
        });
        return p;
      });

      return NextResponse.json({ ok: true, project: updated, video });
    }

    // RENDER_REELS_VIDEO (9:16 Vertical with Smart Highlight Window!)
    const autoWin = selectBestHighlightWindow(project.analysis, parsed.data.reelsDurationSec);
    const totalDur = Math.max(2, Math.floor(project.analysis.durationSec));
    const startSec =
      parsed.data.reelsStartSec !== undefined
        ? Math.max(0, Math.min(totalDur - 2, parsed.data.reelsStartSec))
        : autoWin.startSec;
    const durationSec = Math.min(totalDur - startSec, parsed.data.reelsDurationSec);

    const reels = await renderBeatVisualizerMp4({
      projectId: project.id,
      audioFilePath: audioPath,
      coverImagePath: coverSet.verticalPngPath,
      format: "REELS_9_16",
      template,
      startSec,
      durationSec,
    });

    const updated = await mutateDb((d) => {
      const p = d.aiBeatProjects.find((x) => x.id === id);
      if (!p) return null;
      p.coverSet = coverSet;
      p.reelsVideo = reels;
      p.highlightWindow = {
        startSec,
        durationSec,
        reasonPt: autoWin.reasonPt,
      };
      const st = p.steps.find((s) => s.key === "VIDEO_REELS");
      if (st) {
        st.status = "DONE";
        st.detail = `Reels/Shorts 9:16 (${reels.width}x${reels.height}, ${startSec}s→${startSec + durationSec}s, ${template}) renderizado.`;
        st.updatedAt = new Date().toISOString();
      }
      p.updatedAt = new Date().toISOString();
      d.aiCostLogs.unshift({
        id: generateId("aic"),
        projectId: id,
        beatTitle: title,
        category: "VIDEO_VISUALIZER",
        provider: reels.provider,
        costUsd: reels.estimatedCostUsd,
        createdAt: new Date().toISOString(),
      });
      appendAudit(d, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: "AI_REELS_VIDEO_RENDERED",
        entityType: "AI_BEAT_PROJECT",
        entityId: id,
        details: `Reels/Shorts 9:16 renderizado (${template}, ${startSec}s-${startSec + durationSec}s, ${(reels.fileSizeBytes / 1024).toFixed(0)} KB).`,
        ip: getClientIp(req),
      });
      return p;
    });

    return NextResponse.json({ ok: true, project: updated, video: reels });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao gerar mídia audiovisual." },
      { status: 500 }
    );
  }
}

