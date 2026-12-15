import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getClientIp, requireUserPermission } from "@/server/auth";
import { generateId } from "@/server/crypto";
import { appendAudit, DbCourseDraft, mutateDb, readDb } from "@/server/db";

export const runtime = "nodejs";

const createCourseSchema = z.object({
  title: z.string().trim().min(2).max(140).optional().default("Novo Curso DUACE"),
  category: z.string().trim().min(2).max(80).optional().default("Curso / Formação Musical"),
  descriptionPt: z.string().trim().max(2000).optional().default(""),
  descriptionEn: z.string().trim().max(2000).optional().default(""),
  tags: z.array(z.string().trim()).optional().default([]),
  priceBrl: z.number().min(0).optional().default(297),
  priceUsd: z.number().min(0).optional().default(69),
  promoPriceBrl: z.number().min(0).nullable().optional().default(null),
  coverUrl: z.string().trim().max(400).nullable().optional().default(null),
  needsAiEditing: z.boolean().optional().default(true),
});

export async function GET(req: NextRequest) {
  const auth = await requireUserPermission(req, "marketplace.manage");
  if (!auth.ok) return auth.response;

  const db = await readDb();
  return NextResponse.json({
    courses: db.courseDrafts,
    aiCapabilities: {
      ffmpegEditorAvailable: true,
      whisperTranscriptionConfigured: Boolean(process.env.OPENAI_API_KEY),
      llmAgentConfigured: Boolean(process.env.OPENAI_API_KEY),
    },
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireUserPermission(req, "marketplace.manage");
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json().catch(() => ({}));
    const parsed = createCourseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos para criar rascunho de curso." },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const draft = await mutateDb((db) => {
      const created: DbCourseDraft = {
        id: generateId("crs"),
        title: parsed.data.title,
        category: parsed.data.category,
        descriptionPt: parsed.data.descriptionPt,
        descriptionEn: parsed.data.descriptionEn,
        tags: parsed.data.tags,
        priceBrl: parsed.data.priceBrl,
        priceUsd: parsed.data.priceUsd,
        promoPriceBrl: parsed.data.promoPriceBrl,
        coverUrl: parsed.data.coverUrl,
        needsAiEditing: parsed.data.needsAiEditing,
        lessons: [],
        publishedProductId: null,
        status: "DRAFT",
        createdById: auth.user.id,
        createdAt: now,
        updatedAt: now,
      };
      db.courseDrafts.unshift(created);
      appendAudit(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: "COURSE_DRAFT_CREATED",
        entityType: "COURSE",
        entityId: created.id,
        details: `Rascunho de curso "${created.title}" criado (edição IA=${created.needsAiEditing}).`,
        ip: getClientIp(req),
      });
      return created;
    });

    return NextResponse.json({ ok: true, course: draft }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Erro ao inicializar curso." }, { status: 500 });
  }
}

