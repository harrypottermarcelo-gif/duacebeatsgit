import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { getClientIp, requireUserPermission } from "@/server/auth";
import { generateId } from "@/server/crypto";
import { appendAudit, DbCourseLesson, mutateDb } from "@/server/db";
import {
  autoNameLessonFromFile,
  DEFAULT_RAW_EDIT_SPEC,
  DEFAULT_READY_EDIT_SPEC,
  probeMp4Video,
} from "@/server/course-video-editor";

export const runtime = "nodejs";

const MAX_LESSON_BYTES = 250 * 1024 * 1024; // 250 MB per MP4 lesson

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ courseId: string }> }
) {
  const auth = await requireUserPermission(req, "marketplace.manage");
  if (!auth.ok) return auth.response;

  const { courseId } = await context.params;
  try {
    const formData = await req.formData();
    const rawMode = String(formData.get("mode") || "RAW_TO_EDIT");
    const mode: "RAW_TO_EDIT" | "READY_UPLOAD" =
      rawMode === "READY_UPLOAD" ? "READY_UPLOAD" : "RAW_TO_EDIT";

    const files = [
      ...formData.getAll("files"),
      ...formData.getAll("file"),
    ].filter((f): f is File => f instanceof File && f.size > 0);

    if (files.length === 0) {
      return NextResponse.json(
        { error: "Envie ao menos uma videoaula no formato .MP4." },
        { status: 400 }
      );
    }

    const privRawDir = path.join(process.cwd(), "data", "private-uploads", "courses", "raw");
    const pubRawDir = path.join(process.cwd(), "public", "uploads", "courses", "raw");
    await fs.mkdir(privRawDir, { recursive: true });
    await fs.mkdir(pubRawDir, { recursive: true });

    const createdLessons: DbCourseLesson[] = [];

    for (const file of files) {
      const ext = path.extname(file.name).toLowerCase();
      if (ext !== ".mp4") {
        return NextResponse.json(
          { error: `Arquivo "${file.name}" inválido. Envie videoaulas no formato .MP4.` },
          { status: 400 }
        );
      }
      if (file.size > MAX_LESSON_BYTES) {
        return NextResponse.json(
          { error: `Arquivo "${file.name}" excede o limite de 250 MB.` },
          { status: 413 }
        );
      }

      const lessonId = generateId("lsn");
      const fileNameOnDisk = `${lessonId}.mp4`;
      const privPath = path.join(privRawDir, fileNameOnDisk);
      const pubPath = path.join(pubRawDir, fileNameOnDisk);

      const bytes = Buffer.from(await file.arrayBuffer());
      await fs.writeFile(privPath, bytes);
      await fs.writeFile(pubPath, bytes);

      const probe = await probeMp4Video(privPath);
      const now = new Date().toISOString();

      const savedLesson = await mutateDb((db) => {
        const course = db.courseDrafts.find((c) => c.id === courseId);
        if (!course) return null;

        const order = course.lessons.length + 1;
        const autoTitle = autoNameLessonFromFile(file.name, order);

        const lesson: DbCourseLesson = {
          id: lessonId,
          order,
          originalFileName: file.name.slice(0, 180),
          title: autoTitle,
          mode,
          status: "QUEUED",
          currentStepLabel: "Na fila para análise e edição...",
          progressPct: 10,
          rawFileKey: `courses/raw/${fileNameOnDisk}`,
          rawPreviewUrl: `/uploads/courses/raw/${fileNameOnDisk}`,
          editedFileKey: null,
          editedPreviewUrl: null,
          subtitleSrtUrl: null,
          subtitleVttUrl: null,
          subtitleEngine: "LOCAL_SPEECH_SEGMENTS",
          subtitles: [],
          durationSec: probe.durationSec,
          editedDurationSec: null,
          silencesRemovedCount: 0,
          timeSavedSec: 0,
          width: probe.width,
          height: probe.height,
          fileSizeBytes: file.size,
          highlights: [],
          editSpec:
            mode === "RAW_TO_EDIT"
              ? { ...DEFAULT_RAW_EDIT_SPEC }
              : { ...DEFAULT_READY_EDIT_SPEC },
          agentHistory: [],
          lastError: null,
          createdAt: now,
          updatedAt: now,
        };

        course.lessons.push(lesson);
        course.needsAiEditing = mode === "RAW_TO_EDIT";
        course.status = "PROCESSING";
        course.updatedAt = now;

        appendAudit(db, {
          actorId: auth.user.id,
          actorEmail: auth.user.email,
          actorRole: auth.user.role,
          action: "COURSE_LESSON_UPLOADED",
          entityType: "COURSE_LESSON",
          entityId: lessonId,
          details: `Videoaula "${autoTitle}" (${probe.durationSec}s, mode=${mode}) enviada para curso ${courseId}.`,
          ip: getClientIp(req),
        });

        return lesson;
      });

      if (!savedLesson) {
        return NextResponse.json({ error: "Curso não encontrado." }, { status: 404 });
      }
      createdLessons.push(savedLesson);
    }

    return NextResponse.json({ ok: true, lessons: createdLessons }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Erro ao subir videoaulas MP4." }, { status: 500 });
  }
}

