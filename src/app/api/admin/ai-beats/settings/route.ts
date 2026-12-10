import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getClientIp, requireSuperAdmin } from "@/server/auth";
import { appendAudit, mutateDb } from "@/server/db";

const settingsSchema = z.object({
  monthlyBudgetUsd: z.number().min(0).max(50000),
  alertThresholdPercent: z.number().min(10).max(100),
  preferredLlmProvider: z.enum(["LOCAL_ONLY", "GEMINI", "OPENAI"]),
  allowExternalLlmMetadata: z.boolean(),
  watermarkPreviewDefault: z.boolean(),
  pricingRules: z.object({
    highEnergyMultiplier: z.number().min(0.5).max(3.0),
    wavMasterBonusBrl: z.number().min(0).max(5000),
    exclusiveMultiplier: z.number().min(0.5).max(5.0),
    requireApprovalBeforePublish: z.boolean(),
  }),
});

export async function PATCH(req: NextRequest) {
  const auth = await requireSuperAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Configurações de IA inválidas.", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const updated = await mutateDb((db) => {
      db.aiSettings = parsed.data;
      appendAudit(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: "AI_SETTINGS_UPDATED",
        entityType: "AI_SETTINGS",
        entityId: "global",
        details: `Orçamento mensal IA=$${parsed.data.monthlyBudgetUsd}, provedor=${parsed.data.preferredLlmProvider}, consentimento externo=${parsed.data.allowExternalLlmMetadata}.`,
        ip: getClientIp(req),
      });
      return db.aiSettings;
    });

    return NextResponse.json({ ok: true, settings: updated });
  } catch {
    return NextResponse.json({ error: "Erro ao salvar configurações de IA." }, { status: 500 });
  }
}

