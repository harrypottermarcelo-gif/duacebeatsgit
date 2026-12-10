import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateId, generateOpaqueToken, sha256 } from "@/server/crypto";
import { appendAudit, mutateDb } from "@/server/db";
import { getClientIp } from "@/server/auth";

const schema = z.object({
  email: z.string().trim().email("Informe um e-mail válido."),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "E-mail inválido." }, { status: 400 });
    }

    const emailLower = parsed.data.email.toLowerCase();
    const rawToken = generateOpaqueToken(24);
    const tokenHash = sha256(rawToken);
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();

    const matched = await mutateDb((db) => {
      const user = db.users.find((u) => u.email.toLowerCase() === emailLower);
      if (!user) return false;

      db.passwordResets.push({
        id: generateId("rst"),
        userId: user.id,
        tokenHash,
        expiresAt,
        usedAt: null,
        createdAt: new Date().toISOString(),
      });

      appendAudit(db, {
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: "PASSWORD_RESET_REQUESTED",
        entityType: "USER",
        entityId: user.id,
        details: "Token de redefinição de senha gerado (validade 30 min).",
        ip: getClientIp(req),
      });
      return true;
    });

    const emailProviderReady = Boolean(process.env.RESEND_API_KEY);

    return NextResponse.json({
      ok: true,
      message:
        "Se o e-mail estiver cadastrado, as instruções de redefinição foram geradas.",
      // In local development without RESEND_API_KEY, expose the reset token transparently so password reset is testable end-to-end
      devResetToken:
        !emailProviderReady && process.env.NODE_ENV !== "production" && matched
          ? rawToken
          : undefined,
      emailDispatched: emailProviderReady,
    });
  } catch {
    return NextResponse.json({ error: "Erro ao solicitar recuperação." }, { status: 500 });
  }
}

