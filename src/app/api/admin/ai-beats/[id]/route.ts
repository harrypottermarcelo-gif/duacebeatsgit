import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { getClientIp, requireUserPermission } from "@/server/auth";
import { appendAudit, mutateDb } from "@/server/db";

const updateProjectSchema = z.object({
  chosenTitle: z.string().trim().min(2).max(120).optional(),
  selectedCategory: z.string().trim().min(2).max(80).optional(),
  audioKind: z.enum(["INSTRUMENTAL", "TRILHA", "JINGLE"]).optional(),
  selectedBpm: z.number().min(40).max(260).optional(),
  selectedKey: z.string().trim().min(1).max(24).optional(),
  watermarkPreviewEnabled: z.boolean().optional(),
  coverUrl: z.string().trim().max(300).optional(),
  commercialDescPt: z.string().trim().max(2000).optional(),
  commercialDescEn: z.string().trim().max(2000).optional(),
  artisticDescPt: z.string().trim().max(2000).optional(),
  artisticDescEn: z.string().trim().max(2000).optional(),
  tags: z.array(z.string().trim()).max(16).optional(),
  pricing: z
    .array(
      z.object({
        tierCode: z.enum(["BASIC", "PREMIUM", "UNLIMITED", "EXCLUSIVE"]),
        namePt: z.string(),
        recommendedBrl: z.number().min(0),
        recommendedUsd: z.number().min(0),
        rationalePt: z.string(),
      })
    )
    .optional(),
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
    const parsed = updateProjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos para edição do projeto.", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const updated = await mutateDb((db) => {
      const p = db.aiBeatProjects.find((x) => x.id === id);
      if (!p) return null;

      const d = parsed.data;
      if (d.chosenTitle !== undefined) p.chosenTitle = d.chosenTitle;
      if (d.selectedCategory !== undefined) p.selectedCategory = d.selectedCategory;
      if (d.audioKind !== undefined) p.audioKind = d.audioKind;
      if (d.selectedBpm !== undefined) p.selectedBpm = d.selectedBpm;
      if (d.selectedKey !== undefined) p.selectedKey = d.selectedKey;
      if (d.watermarkPreviewEnabled !== undefined) p.watermarkPreviewEnabled = d.watermarkPreviewEnabled;
      if (d.coverUrl !== undefined) p.coverUrl = d.coverUrl;
      if (d.pricing !== undefined) p.pricing = d.pricing;

      if (p.copy) {
        if (d.commercialDescPt !== undefined) p.copy.commercialDescPt = d.commercialDescPt;
        if (d.commercialDescEn !== undefined) p.copy.commercialDescEn = d.commercialDescEn;
        if (d.artisticDescPt !== undefined) p.copy.artisticDescPt = d.artisticDescPt;
        if (d.artisticDescEn !== undefined) p.copy.artisticDescEn = d.artisticDescEn;
        if (d.tags !== undefined) p.copy.tags = d.tags;
      }

      p.updatedAt = new Date().toISOString();
      appendAudit(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: "AI_BEAT_EDITED",
        entityType: "AI_BEAT_PROJECT",
        entityId: p.id,
        details: `Projeto "${p.chosenTitle}" revisado manualmente pelo administrador.`,
        ip: getClientIp(req),
      });
      return p;
    });

    if (!updated) {
      return NextResponse.json({ error: "Projeto não encontrado." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, project: updated });
  } catch {
    return NextResponse.json({ error: "Erro ao atualizar projeto." }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireUserPermission(req, "marketplace.manage");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const removed = await mutateDb((db) => {
    const target = db.aiBeatProjects.find((x) => x.id === id);
    if (!target) return null;
    db.aiBeatProjects = db.aiBeatProjects.filter((x) => x.id !== id);
    appendAudit(db, {
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      actorRole: auth.user.role,
      action: "AI_BEAT_DELETED",
      entityType: "AI_BEAT_PROJECT",
      entityId: id,
      details: `Projeto AI Beat "${target.chosenTitle || target.originalFileName}" removido.`,
      ip: getClientIp(req),
    });
    return target;
  });

  if (!removed) {
    return NextResponse.json({ error: "Projeto não encontrado." }, { status: 404 });
  }

  // Delete unlinked private master file safely
  if (!removed.publishedProductId && removed.privateMasterKey) {
    const safePath = path.join(process.cwd(), "data", "private-uploads", removed.privateMasterKey);
    await fs.unlink(safePath).catch(() => {});
  }

  return NextResponse.json({ ok: true });
}

