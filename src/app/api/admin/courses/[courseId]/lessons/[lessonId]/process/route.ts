import { NextRequest, NextResponse } from "next/server";
import path from "node:path";
import { getClientIp, requireUserPermission } from "@/server/auth";
import { appendAudit, mutateDb, readDb } from "@/server/db";
import {
  detectSilencesAndHighlights,
  generateSubtitlesForLesson,
  probeMp4Video,
  renderEditedLessonVideo,
} from "@/server/course-video-editor";

export const runtime = "nodejs";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ courseId: string; lessonId: string }> }
) {
  const auth = await requireUserPermission(req, "marketplace.manage");
  if (!auth.ok) return auth.response;

  const { courseId, lessonId } = await context.params;
  const db = await readDb();
  const course = db.courseDrafts.find((c) => c.id === courseId);
  const lesson = course?.lessons.find((l) => l.id === lessonId);

  if (!course || !lesson) {
    return NextResponse.json({ error: "Aula não encontrada." }, { status: 404 });
  }

  const rawFilePath = path.join(process.cwd(), "data", "private-uploads", lesson.rawFileKey);

  try {
    // 1. Probe video streams
    const probe = await probeMp4Video(rawFilePath);

    // 2. Real FFmpeg silencedetect (detects breaths/silences & key speech highlights)
    const speech = await detectSilencesAndHighlights(
      rawFilePath,
      probe.durationSec,
      probe.hasAudio,
      lesson.editSpec.silenceThresholdDb,
      lesson.editSpec.minSilenceSec
    );

    // 3. Generate real .SRT + .VTT subtitles (Whisper API if configured, else aligned local speech segments)
    const subRes = await generateSubtitlesForLesson({
      lessonId: lesson.id,
      videoFilePath: rawFilePath,
      lessonTitle: lesson.title,
      durationSec: probe.durationSec,
      hasAudio: probe.hasAudio,
      speechSegments: speech.speechSegments,
    });

    // 4. Render edited MP4 via real FFmpeg if RAW_TO_EDIT or any active edit transform is enabled
    let editedPreviewUrl = lesson.rawPreviewUrl;
    let editedFileKey = lesson.rawFileKey;
    let editedDurationSec = probe.durationSec;

    const needsRender =
      lesson.mode === "RAW_TO_EDIT" ||
      lesson.editSpec.cutBreathsAndSilences ||
      lesson.editSpec.normalizeAudioLoudness ||
      lesson.editSpec.colorGrade !== "NONE" ||
      lesson.editSpec.highlightZoom ||
      lesson.editSpec.burnSubtitles ||
      Math.abs(lesson.editSpec.playbackSpeed - 1.0) > 0.01 ||
      lesson.editSpec.trimStartSec > 0 ||
      lesson.editSpec.trimEndSec !== null;

    if (needsRender) {
      const rendered = await renderEditedLessonVideo({
        lessonId: lesson.id,
        rawFilePath,
        probe,
        speechSegments: speech.speechSegments,
        spec: lesson.editSpec,
        srtAbsPath: subRes.srtAbsPath,
      });
      editedPreviewUrl = rendered.editedPreviewUrl;
      editedFileKey = rendered.editedFileKey;
      editedDurationSec = rendered.editedDurationSec;
    }

    const now = new Date().toISOString();
    const updated = await mutateDb((d) => {
      const c = d.courseDrafts.find((x) => x.id === courseId);
      const l = c?.lessons.find((x) => x.id === lessonId);
      if (!c || !l) return null;

      l.status = "READY";
      l.progressPct = 100;
      l.currentStepLabel =
        l.mode === "RAW_TO_EDIT"
          ? "Edição completa finalizada (cortes de respiração, áudio, cor e legendas)"
          : "Aula nomeada e legendada com sucesso";
      l.durationSec = probe.durationSec;
      l.width = probe.width;
      l.height = probe.height;
      l.editedPreviewUrl = editedPreviewUrl;
      l.editedFileKey = editedFileKey;
      l.editedDurationSec = editedDurationSec;
      l.silencesRemovedCount = l.editSpec.cutBreathsAndSilences
        ? speech.silencesRemovedCount
        : 0;
      l.timeSavedSec = l.editSpec.cutBreathsAndSilences
        ? Math.max(0, Math.round((probe.durationSec - editedDurationSec) * 100) / 100)
        : 0;
      l.highlights = speech.highlights;
      l.subtitles = subRes.cues;
      l.subtitleEngine = subRes.engine;
      l.subtitleSrtUrl = subRes.srtUrl;
      l.subtitleVttUrl = subRes.vttUrl;
      l.lastError = null;
      l.updatedAt = now;

      const allReady = c.lessons.every((item) => item.status === "READY");
      if (allReady && c.status !== "PUBLISHED") {
        c.status = "READY_TO_CONFIRM";
      }
      c.updatedAt = now;

      appendAudit(d, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: "COURSE_LESSON_PROCESSED",
        entityType: "COURSE_LESSON",
        entityId: l.id,
        details: `Aula "${l.title}" processada via FFmpeg (${l.durationSec}s -> ${l.editedDurationSec}s, ${l.silencesRemovedCount} pausas/respirações detectadas, ${l.subtitles.length} legendas).`,
        ip: getClientIp(req),
      });

      return { course: c, lesson: l };
    });

    if (!updated) {
      return NextResponse.json({ error: "Aula não encontrada." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, ...updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Erro ao processar videoaula no FFmpeg.";
    await mutateDb((d) => {
      const c = d.courseDrafts.find((x) => x.id === courseId);
      const l = c?.lessons.find((x) => x.id === lessonId);
      if (l) {
        l.status = "ERROR";
        l.lastError = msg;
        l.currentStepLabel = "Erro na renderização";
        l.updatedAt = new Date().toISOString();
      }
    });
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

