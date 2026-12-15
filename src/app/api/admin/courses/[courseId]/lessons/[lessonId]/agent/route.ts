import { NextRequest, NextResponse } from "next/server";
import path from "node:path";
import { z } from "zod";
import { getClientIp, requireUserPermission } from "@/server/auth";
import { generateId } from "@/server/crypto";
import { appendAudit, mutateDb, readDb } from "@/server/db";
import {
  detectSilencesAndHighlights,
  interpretAgentEditInstruction,
  probeMp4Video,
  renderEditedLessonVideo,
  writeUpdatedSubtitles,
} from "@/server/course-video-editor";

export const runtime = "nodejs";

const agentPromptSchema = z.object({
  instruction: z.string().trim().min(2).max(1000),
});

const manualPatchSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  subtitles: z
    .array(
      z.object({
        index: z.number().int().min(1),
        startSec: z.number().min(0),
        endSec: z.number().min(0),
        text: z.string().trim().min(1).max(300),
      })
    )
    .optional(),
  rerender: z.boolean().optional().default(false),
});

// POST: Natural-language AI Video Editing Agent — interprets instruction & re-renders real FFmpeg edit
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ courseId: string; lessonId: string }> }
) {
  const auth = await requireUserPermission(req, "marketplace.manage");
  if (!auth.ok) return auth.response;

  const { courseId, lessonId } = await context.params;
  const body = await req.json().catch(() => ({}));
  const parsed = agentPromptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Descreva o ajuste que deseja na edição da aula." },
      { status: 400 }
    );
  }

  const db = await readDb();
  const course = db.courseDrafts.find((c) => c.id === courseId);
  const lesson = course?.lessons.find((l) => l.id === lessonId);
  if (!course || !lesson) {
    return NextResponse.json({ error: "Aula não encontrada." }, { status: 404 });
  }

  try {
    const decision = await interpretAgentEditInstruction(parsed.data.instruction, lesson);
    const mergedSpec = { ...lesson.editSpec, ...decision.patchSpec };
    const nextCues = decision.updatedSubtitles || lesson.subtitles;
    let srtUrl = lesson.subtitleSrtUrl;
    let vttUrl = lesson.subtitleVttUrl;
    let srtAbsPath = path.join(
      process.cwd(),
      "public",
      "uploads",
      "courses",
      "subtitles",
      `${lesson.id}.srt`
    );

    if (decision.updatedSubtitles) {
      const subOut = await writeUpdatedSubtitles(lesson.id, nextCues);
      srtUrl = subOut.srtUrl;
      vttUrl = subOut.vttUrl;
      srtAbsPath = subOut.srtAbsPath;
    }

    let editedPreviewUrl = lesson.editedPreviewUrl || lesson.rawPreviewUrl;
    let editedFileKey = lesson.editedFileKey || lesson.rawFileKey;
    let editedDurationSec = lesson.editedDurationSec ?? lesson.durationSec;
    let silencesRemovedCount = lesson.silencesRemovedCount;
    let timeSavedSec = lesson.timeSavedSec;

    if (decision.shouldRerender) {
      const rawFilePath = path.join(process.cwd(), "data", "private-uploads", lesson.rawFileKey);
      const probe = await probeMp4Video(rawFilePath);
      const speech = await detectSilencesAndHighlights(
        rawFilePath,
        probe.durationSec,
        probe.hasAudio,
        mergedSpec.silenceThresholdDb,
        mergedSpec.minSilenceSec
      );
      const rendered = await renderEditedLessonVideo({
        lessonId: lesson.id,
        rawFilePath,
        probe,
        speechSegments: speech.speechSegments,
        spec: mergedSpec,
        srtAbsPath,
      });
      editedPreviewUrl = rendered.editedPreviewUrl;
      editedFileKey = rendered.editedFileKey;
      editedDurationSec = rendered.editedDurationSec;
      silencesRemovedCount = mergedSpec.cutBreathsAndSilences
        ? speech.silencesRemovedCount
        : 0;
      timeSavedSec = mergedSpec.cutBreathsAndSilences
        ? Math.max(0, Math.round((probe.durationSec - editedDurationSec) * 100) / 100)
        : 0;
    }

    const now = new Date().toISOString();
    const updatedLesson = await mutateDb((d) => {
      const c = d.courseDrafts.find((x) => x.id === courseId);
      const l = c?.lessons.find((x) => x.id === lessonId);
      if (!c || !l) return null;

      if (decision.newTitle) l.title = decision.newTitle;
      l.editSpec = mergedSpec;
      l.subtitles = nextCues;
      l.subtitleSrtUrl = srtUrl;
      l.subtitleVttUrl = vttUrl;
      l.editedPreviewUrl = editedPreviewUrl;
      l.editedFileKey = editedFileKey;
      l.editedDurationSec = editedDurationSec;
      l.silencesRemovedCount = silencesRemovedCount;
      l.timeSavedSec = timeSavedSec;
      l.status = "READY";
      l.updatedAt = now;

      l.agentHistory.push(
        {
          id: generateId("msg"),
          role: "user",
          text: parsed.data.instruction,
          createdAt: now,
        },
        {
          id: generateId("msg"),
          role: "assistant",
          text: decision.replyPt,
          changesSummary: decision.changesSummary,
          createdAt: now,
        }
      );

      c.updatedAt = now;
      appendAudit(d, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: "COURSE_AGENT_EDIT_APPLIED",
        entityType: "COURSE_LESSON",
        entityId: l.id,
        details: `Agente IA aplicou "${decision.changesSummary}" na aula "${l.title}".`,
        ip: getClientIp(req),
      });
      return l;
    });

    return NextResponse.json({
      ok: true,
      lesson: updatedLesson,
      reply: decision.replyPt,
      changesSummary: decision.changesSummary,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao aplicar ajuste do Agente IA." },
      { status: 500 }
    );
  }
}

// PATCH: Direct manual title / subtitle edits with optional re-render
export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ courseId: string; lessonId: string }> }
) {
  const auth = await requireUserPermission(req, "marketplace.manage");
  if (!auth.ok) return auth.response;

  const { courseId, lessonId } = await context.params;
  const body = await req.json().catch(() => ({}));
  const parsed = manualPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dados inválidos para edição da aula." }, { status: 400 });
  }

  const db = await readDb();
  const course = db.courseDrafts.find((c) => c.id === courseId);
  const lesson = course?.lessons.find((l) => l.id === lessonId);
  if (!course || !lesson) {
    return NextResponse.json({ error: "Aula não encontrada." }, { status: 404 });
  }

  let srtUrl = lesson.subtitleSrtUrl;
  let vttUrl = lesson.subtitleVttUrl;
  let srtAbsPath: string | null = null;

  if (parsed.data.subtitles) {
    const subOut = await writeUpdatedSubtitles(lesson.id, parsed.data.subtitles);
    srtUrl = subOut.srtUrl;
    vttUrl = subOut.vttUrl;
    srtAbsPath = subOut.srtAbsPath;
  }

  let editedPreviewUrl = lesson.editedPreviewUrl;
  if (parsed.data.rerender && lesson.editSpec.burnSubtitles) {
    const rawFilePath = path.join(process.cwd(), "data", "private-uploads", lesson.rawFileKey);
    const probe = await probeMp4Video(rawFilePath);
    const speech = await detectSilencesAndHighlights(
      rawFilePath,
      probe.durationSec,
      probe.hasAudio,
      lesson.editSpec.silenceThresholdDb,
      lesson.editSpec.minSilenceSec
    );
    const rendered = await renderEditedLessonVideo({
      lessonId: lesson.id,
      rawFilePath,
      probe,
      speechSegments: speech.speechSegments,
      spec: lesson.editSpec,
      srtAbsPath,
    });
    editedPreviewUrl = rendered.editedPreviewUrl;
  }

  const updated = await mutateDb((d) => {
    const c = d.courseDrafts.find((x) => x.id === courseId);
    const l = c?.lessons.find((x) => x.id === lessonId);
    if (!c || !l) return null;
    if (parsed.data.title) l.title = parsed.data.title;
    if (parsed.data.subtitles) {
      l.subtitles = parsed.data.subtitles;
      l.subtitleSrtUrl = srtUrl;
      l.subtitleVttUrl = vttUrl;
    }
    if (editedPreviewUrl) l.editedPreviewUrl = editedPreviewUrl;
    l.updatedAt = new Date().toISOString();
    c.updatedAt = l.updatedAt;
    return l;
  });

  return NextResponse.json({ ok: true, lesson: updated });
}

