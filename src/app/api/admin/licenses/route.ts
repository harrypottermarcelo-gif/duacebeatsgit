import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getClientIp, requireUserPermission } from "@/server/auth";
import { appendAudit, mutateDb, readDb } from "@/server/db";

const updateLicenseSchema = z.object({
  code: z.enum(["BASIC", "PREMIUM", "UNLIMITED", "EXCLUSIVE"]),
  namePt: z.string().trim().min(2).max(60).optional(),
  nameEn: z.string().trim().min(2).max(60).optional(),
  priceBrl: z.number().min(0).max(500000),
  priceUsd: z.number().min(0).max(100000),
  formats: z.array(z.string().trim().min(2).max(100)).min(1).max(8),
  streamLimitPt: z.string().trim().min(2).max(120),
  streamLimitEn: z.string().trim().min(2).max(120),
  salesLimitPt: z.string().trim().min(2).max(120),
  salesLimitEn: z.string().trim().min(2).max(120),
  musicVideoLimitPt: z.string().trim().min(2).max(120),
  musicVideoLimitEn: z.string().trim().min(2).max(120),
  radioAllowed: z.boolean(),
  customClausePt: z.string().trim().max(800).optional().default(""),
  customClauseEn: z.string().trim().max(800).optional().default(""),
});

export async function GET(req: NextRequest) {
  const auth = await requireUserPermission(req, ["marketplace.manage", "sales.view"]);
  if (!auth.ok) return auth.response;

  const db = await readDb();
  return NextResponse.json({ licenseTiers: db.licenseTiers });
}

// STRICTLY requires `marketplace.manage` (exclusive to SUPER_ADMIN DUACE unless granted)
export async function PATCH(req: NextRequest) {
  const auth = await requireUserPermission(req, "marketplace.manage");
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = updateLicenseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos para configuração da licença.", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const updated = await mutateDb((db) => {
      const target = db.licenseTiers.find((t) => t.code === parsed.data.code);
      if (!target) return null;

      target.priceBrl = parsed.data.priceBrl;
      target.priceUsd = parsed.data.priceUsd;
      target.formats = parsed.data.formats;
      target.streamLimitPt = parsed.data.streamLimitPt;
      target.streamLimitEn = parsed.data.streamLimitEn;
      target.salesLimitPt = parsed.data.salesLimitPt;
      target.salesLimitEn = parsed.data.salesLimitEn;
      target.musicVideoLimitPt = parsed.data.musicVideoLimitPt;
      target.musicVideoLimitEn = parsed.data.musicVideoLimitEn;
      target.radioAllowed = parsed.data.radioAllowed;
      target.customClausePt = parsed.data.customClausePt || "";
      target.customClauseEn = parsed.data.customClauseEn || "";
      if (parsed.data.namePt) target.namePt = parsed.data.namePt;
      if (parsed.data.nameEn) target.nameEn = parsed.data.nameEn;

      appendAudit(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: "LICENSE_TIER_UPDATED",
        entityType: "LICENSE_TIER",
        entityId: target.code,
        details: `Licença ${target.code} atualizada: R$ ${target.priceBrl} / $${target.priceUsd}, formatos=[${target.formats.join(", ")}].`,
        ip: getClientIp(req),
      });

      return target;
    });

    if (!updated) {
      return NextResponse.json({ error: "Modalidade de licença não encontrada." }, { status: 404 });
    }

    return NextResponse.json({ ok: true, tier: updated });
  } catch {
    return NextResponse.json({ error: "Erro ao atualizar licença." }, { status: 500 });
  }
}

