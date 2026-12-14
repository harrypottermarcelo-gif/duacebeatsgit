import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getClientIp, requireUserPermission } from "@/server/auth";
import { appendAudit, mutateDb } from "@/server/db";

const updateProductSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  type: z
    .enum([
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
    ])
    .optional(),
  category: z.string().trim().min(2).max(80).optional(),
  tags: z.array(z.string().trim()).optional(),
  descriptionPt: z.string().trim().min(5).max(2000).optional(),
  descriptionEn: z.string().trim().max(2000).optional(),
  priceBrl: z.number().min(0).optional(),
  priceUsd: z.number().min(0).optional(),
  promoPriceBrl: z.number().min(0).nullable().optional(),
  promoPriceUsd: z.number().min(0).nullable().optional(),
  bpm: z.number().min(40).max(260).nullable().optional(),
  musicalKey: z.string().trim().max(24).nullable().optional(),
  coverUrl: z.string().trim().max(300).nullable().optional(),
  privateFileKey: z.string().trim().max(300).nullable().optional(),
  licenseSummary: z.string().trim().max(180).optional(),
  published: z.boolean().optional(),
  featured: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireUserPermission(req, "marketplace.manage");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    const body = await req.json();
    const parsed = updateProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Dados inválidos para edição." }, { status: 400 });
    }

    const res = await mutateDb((db) => {
      const target = db.products.find((p) => p.id === id);
      if (!target) return null;

      Object.assign(target, parsed.data, { updatedAt: new Date().toISOString() });

      appendAudit(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: "PRODUCT_UPDATED",
        entityType: "PRODUCT",
        entityId: target.id,
        details: `Produto "${target.title}" atualizado (published=${target.published}, R$ ${target.priceBrl}).`,
        ip: getClientIp(req),
      });

      return target;
    });

    if (!res) {
      return NextResponse.json({ error: "Produto não encontrado." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, product: res });
  } catch {
    return NextResponse.json({ error: "Erro ao atualizar produto." }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireUserPermission(req, "marketplace.manage");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const deleted = await mutateDb((db) => {
    const target = db.products.find((p) => p.id === id);
    if (!target) return null;

    db.products = db.products.filter((p) => p.id !== id);
    appendAudit(db, {
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      actorRole: auth.user.role,
      action: "PRODUCT_DELETED",
      entityType: "PRODUCT",
      entityId: id,
      details: `Produto "${target.title}" (${target.type}) removido do Marketplace.`,
      ip: getClientIp(req),
    });
    return target;
  });

  if (!deleted) {
    return NextResponse.json({ error: "Produto não encontrado." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}

