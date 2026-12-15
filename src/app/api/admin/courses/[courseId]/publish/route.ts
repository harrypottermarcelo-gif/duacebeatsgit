import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getClientIp, requireUserPermission } from "@/server/auth";
import { generateId } from "@/server/crypto";
import { appendAudit, mutateDb } from "@/server/db";

export const runtime = "nodejs";

const updateCourseSchema = z.object({
  title: z.string().trim().min(2).max(140).optional(),
  category: z.string().trim().min(2).max(80).optional(),
  descriptionPt: z.string().trim().max(2000).optional(),
  descriptionEn: z.string().trim().max(2000).optional(),
  tags: z.array(z.string().trim()).optional(),
  priceBrl: z.number().min(0).optional(),
  priceUsd: z.number().min(0).optional(),
  promoPriceBrl: z.number().min(0).nullable().optional(),
  coverUrl: z.string().trim().max(400).nullable().optional(),
  published: z.boolean().optional().default(true),
  featured: z.boolean().optional().default(false),
});

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

// PATCH: Update course metadata draft
export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ courseId: string }> }
) {
  const auth = await requireUserPermission(req, "marketplace.manage");
  if (!auth.ok) return auth.response;

  const { courseId } = await context.params;
  const body = await req.json().catch(() => ({}));
  const parsed = updateCourseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
  }

  const course = await mutateDb((db) => {
    const c = db.courseDrafts.find((x) => x.id === courseId);
    if (!c) return null;
    if (parsed.data.title !== undefined) c.title = parsed.data.title;
    if (parsed.data.category !== undefined) c.category = parsed.data.category;
    if (parsed.data.descriptionPt !== undefined) c.descriptionPt = parsed.data.descriptionPt;
    if (parsed.data.descriptionEn !== undefined) c.descriptionEn = parsed.data.descriptionEn;
    if (parsed.data.tags !== undefined) c.tags = parsed.data.tags;
    if (parsed.data.priceBrl !== undefined) c.priceBrl = parsed.data.priceBrl;
    if (parsed.data.priceUsd !== undefined) c.priceUsd = parsed.data.priceUsd;
    if (parsed.data.promoPriceBrl !== undefined) c.promoPriceBrl = parsed.data.promoPriceBrl;
    if (parsed.data.coverUrl !== undefined) c.coverUrl = parsed.data.coverUrl;
    c.updatedAt = new Date().toISOString();
    return c;
  });

  if (!course) return NextResponse.json({ error: "Curso não encontrado." }, { status: 404 });
  return NextResponse.json({ ok: true, course });
}

// POST: Confirm & Publish Course to Minha Loja
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ courseId: string }> }
) {
  const auth = await requireUserPermission(req, "marketplace.manage");
  if (!auth.ok) return auth.response;

  const { courseId } = await context.params;
  const body = await req.json().catch(() => ({}));
  const parsed = updateCourseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Confira os campos do curso antes de publicar." }, { status: 400 });
  }

  const res = await mutateDb((db) => {
    const c = db.courseDrafts.find((x) => x.id === courseId);
    if (!c) return { error: "Curso não encontrado." as const, status: 404 };
    if (c.lessons.length === 0) {
      return { error: "Envie ao menos uma videoaula MP4 antes de publicar o curso." as const, status: 400 };
    }

    if (parsed.data.title) c.title = parsed.data.title;
    if (parsed.data.category) c.category = parsed.data.category;
    if (parsed.data.descriptionPt !== undefined) c.descriptionPt = parsed.data.descriptionPt;
    if (parsed.data.descriptionEn !== undefined) c.descriptionEn = parsed.data.descriptionEn;
    if (parsed.data.tags) c.tags = parsed.data.tags;
    if (parsed.data.priceBrl !== undefined) c.priceBrl = parsed.data.priceBrl;
    if (parsed.data.priceUsd !== undefined) c.priceUsd = parsed.data.priceUsd;
    if (parsed.data.promoPriceBrl !== undefined) c.promoPriceBrl = parsed.data.promoPriceBrl;
    if (parsed.data.coverUrl !== undefined) c.coverUrl = parsed.data.coverUrl;

    const totalSec = c.lessons.reduce(
      (acc, l) => acc + (l.editedDurationSec ?? l.durationSec),
      0
    );
    const totalMin = Math.max(1, Math.round(totalSec / 60));
    const lessonTitlesSummary = c.lessons.map((l) => l.title).join(" • ");
    const autoDescPt =
      c.descriptionPt.trim().length >= 5
        ? c.descriptionPt.trim()
        : `Curso completo com ${c.lessons.length} videoaula(s) editadas e legendadas (${totalMin} min): ${lessonTitlesSummary}.`;

    const primaryFileKey = c.lessons[0]?.editedFileKey || c.lessons[0]?.rawFileKey || null;
    const now = new Date().toISOString();

    let product = c.publishedProductId
      ? db.products.find((p) => p.id === c.publishedProductId)
      : undefined;

    if (!product) {
      const baseSlug = slugify(c.title) || "curso";
      let slug = baseSlug;
      let n = 2;
      while (db.products.some((p) => p.slug === slug)) slug = `${baseSlug}-${n++}`;

      product = {
        id: generateId("prd"),
        slug,
        type: "COURSE",
        title: c.title,
        category: c.category || "Curso / Formação",
        tags: Array.from(
          new Set([
            ...c.tags,
            `${c.lessons.length} aulas MP4`,
            "Legendado",
            ...(c.needsAiEditing ? ["Edição IA"] : []),
          ])
        ).slice(0, 12),
        descriptionPt: autoDescPt,
        descriptionEn: c.descriptionEn.trim() || autoDescPt,
        priceBrl: c.priceBrl,
        priceUsd: c.priceUsd,
        promoPriceBrl: c.promoPriceBrl,
        promoPriceUsd: null,
        bpm: null,
        musicalKey: null,
        coverUrl: c.coverUrl,
        privateFileKey: primaryFileKey,
        licenseSummary: `Acesso Vitalício • ${c.lessons.length} aula(s) MP4 + Legendas`,
        published: parsed.data.published ?? true,
        featured: parsed.data.featured ?? false,
        salesCount: 0,
        createdById: auth.user.id,
        createdAt: now,
        updatedAt: now,
      };
      db.products.unshift(product);
      c.publishedProductId = product.id;
    } else {
      product.title = c.title;
      product.category = c.category;
      product.descriptionPt = autoDescPt;
      product.descriptionEn = c.descriptionEn.trim() || autoDescPt;
      product.priceBrl = c.priceBrl;
      product.priceUsd = c.priceUsd;
      product.promoPriceBrl = c.promoPriceBrl;
      product.coverUrl = c.coverUrl;
      product.privateFileKey = primaryFileKey;
      product.licenseSummary = `Acesso Vitalício • ${c.lessons.length} aula(s) MP4 + Legendas`;
      product.published = parsed.data.published ?? true;
      product.featured = parsed.data.featured ?? false;
      product.updatedAt = now;
    }

    c.status = "PUBLISHED";
    c.updatedAt = now;

    appendAudit(db, {
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      actorRole: auth.user.role,
      action: "COURSE_PUBLISHED_TO_STORE",
      entityType: "PRODUCT",
      entityId: product.id,
      details: `Curso "${product.title}" (${c.lessons.length} aulas MP4) publicado na Minha Loja.`,
      ip: getClientIp(req),
    });

    return { ok: true as const, course: c, product };
  });

  if ("error" in res) {
    return NextResponse.json({ error: res.error }, { status: res.status });
  }
  return NextResponse.json(res, { status: 201 });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ courseId: string }> }
) {
  const auth = await requireUserPermission(req, "marketplace.manage");
  if (!auth.ok) return auth.response;

  const { courseId } = await context.params;
  const removed = await mutateDb((db) => {
    const exists = db.courseDrafts.some((c) => c.id === courseId);
    if (!exists) return false;
    db.courseDrafts = db.courseDrafts.filter((c) => c.id !== courseId);
    return true;
  });

  if (!removed) return NextResponse.json({ error: "Curso não encontrado." }, { status: 404 });
  return NextResponse.json({ ok: true });
}

