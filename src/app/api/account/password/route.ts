import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword, verifyPassword } from "@/server/crypto";
import { getClientIp, requireAuthenticatedUser } from "@/server/auth";
import { appendAudit, mutateDb } from "@/server/db";

const schema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, "A nova senha deve ter no mínimo 8 caracteres.").max(100),
  revokeOtherSessions: z.boolean().optional().default(true),
});

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Verifique sua senha atual e a nova senha (mín. 8 caracteres)." },
        { status: 400 }
      );
    }

    const res = await mutateDb((db) => {
      const user = db.users.find((u) => u.id === auth.user.id);
      if (!user) return { error: "Usuário não encontrado." as const, status: 404 };

      if (!verifyPassword(parsed.data.currentPassword, user.passwordHash)) {
        return { error: "Senha atual incorreta." as const, status: 401 };
      }

      user.passwordHash = hashPassword(parsed.data.newPassword);
      user.updatedAt = new Date().toISOString();

      if (parsed.data.revokeOtherSessions) {
        db.sessions = db.sessions.filter(
          (s) => s.userId !== user.id || s.id === auth.sessionId
        );
      }

      appendAudit(db, {
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: "PASSWORD_CHANGED",
        entityType: "USER",
        entityId: user.id,
        details: "Senha alterada pelo usuário autenticado.",
        ip: getClientIp(req),
      });

      return { ok: true as const };
    });

    if ("error" in res) {
      return NextResponse.json({ error: res.error }, { status: res.status });
    }

    return NextResponse.json({ ok: true, message: "Senha alterada com sucesso." });
  } catch {
    return NextResponse.json({ error: "Erro ao alterar senha." }, { status: 500 });
  }
}

