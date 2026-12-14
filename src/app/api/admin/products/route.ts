import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getClientIp, requireUserPermission } from "@/server/auth";
import { generateId } from "@/server/crypto";
import { appendAudit, mutateDb, readDb } from "@/server/db";

const createProductSchema = z.object({
  type: z.enum([
    "BEAT",
    "INSTRUMENTAL",
    "TRILHA",
    "JINGLE",
    "EBOOK",
    "COURSE",
    "PLUGIN",
    "PRESET",
    "SOUND_KIT",
    "SAMPLE_PACK",
    "OTHER",
  ]),
  title: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(80),
  tags: z.array(z.string().trim()).optional().default([]),
  descriptionPt: z.string().trim().min(5).max(2000),
  descriptionEn: z.string().trim().max(2000).optional().default(""),
  priceBrl: z.number().min(0),
  priceUsd: z.number().min(0),
  promoPriceBrl: z.number().min(0).nullable().optional().default(null),
  promoPriceUsd: z.number().min(0).nullable().optional().default(null),
  bpm: z.number().min(40).max(260).nullable().optional().default(null),
  musicalKey: z.string().trim().max(24).nullable().optional().default(null),
  coverUrl: z.string().trim().max(300).nullable().optional().default(null),
  privateFileKey: z.string().trim().max(300).nullable().optional().default(null),
  licenseSummary: z.string().trim().max(180).optional().default("Licença Digital DUACE"),
  published: z.boolean().optional().default(false),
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

export async function GET(req: NextRequest) {
  const auth = await requireUserPermission(req, [
    "marketplace.manage",
    "sales.view",
    "orders.view",
    "content.manage",
  ]);
  if (!auth.ok) return auth.response;

  const db = await readDb();
  return NextResponse.json({ products: db.products });
}

// STRICTLY requires `marketplace.manage` — exclusive to SUPER_ADMIN DUACE unless explicitly granted!
export async function POST(req: NextRequest) {
  const auth = await requireUserPermission(req, "marketplace.manage");
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = createProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos para cadastro de produto.", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const baseSlug = slugify(parsed.data.title) || "produto";

    const product = await mutateDb((db) => {
      let slug = baseSlug;
      let suffix = 2;
      while (db.products.some((p) => p.slug === slug)) {
        slug = `${baseSlug}-${suffix++}`;
      }

      const created = {
        id: generateId("prd"),
        slug,
        ...parsed.data,
        descriptionEn: parsed.data.descriptionEn || parsed.data.descriptionPt,
        salesCount: 0,
        createdById: auth.user.id,
        createdAt: now,
        updatedAt: now,
      };

      db.products.unshift(created);
      appendAudit(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: "PRODUCT_CREATED",
        entityType: "PRODUCT",
        entityId: created.id,
        details: `Cadastrado ${created.type}: "${created.title}" (R$ ${created.priceBrl} / $${created.priceUsd}, published=${created.published}).`,
        ip: getClientIp(req),
      });

      return created;
    });

    return NextResponse.json({ ok: true, product }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Erro ao cadastrar produto." }, { status: 500 });
  }
}

