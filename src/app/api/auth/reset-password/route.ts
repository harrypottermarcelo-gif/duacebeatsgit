import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword, sha256 } from "@/server/crypto";
import { appendAudit, mutateDb } from "@/server/db";
import { getClientIp } from "@/server/auth";

const schema = z.object({
  token: z.string().trim().min(10),
  newPassword: z.string().min(8, "A nova senha deve ter no mínimo 8 caracteres.").max(100),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Token inválido ou senha muito curta (mín. 8 caracteres)." },
        { status: 400 }
      );
    }

    const tokenHash = sha256(parsed.data.token);
    const now = Date.now();

    const outcome = await mutateDb((db) => {
      const record = db.passwordResets.find(
        (r) => r.tokenHash === tokenHash && !r.usedAt && new Date(r.expiresAt).getTime() > now
      );
      if (!record) return { error: "Token inválido ou expirado." as const };

      const user = db.users.find((u) => u.id === record.userId);
      if (!user) return { error: "Usuário não encontrado." as const };

      user.passwordHash = hashPassword(parsed.data.newPassword);
      user.updatedAt = new Date().toISOString();
      record.usedAt = new Date().toISOString();
      // Revoke all existing sessions on password reset
      db.sessions = db.sessions.filter((s) => s.userId !== user.id);

      appendAudit(db, {
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: "PASSWORD_RESET_COMPLETED",
        entityType: "USER",
        entityId: user.id,
        details: "Senha redefinida com sucesso; sessões anteriores revogadas.",
        ip: getClientIp(req),
      });

      return { ok: true as const };
    });

    if ("error" in outcome) {
      return NextResponse.json({ error: outcome.error }, { status: 400 });
    }

    return NextResponse.json({ ok: true, message: "Senha atualizada com sucesso." });
  } catch {
    return NextResponse.json({ error: "Erro ao redefinir senha." }, { status: 500 });
  }
}

