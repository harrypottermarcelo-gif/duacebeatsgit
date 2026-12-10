import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifyPassword } from "@/server/crypto";
import { appendAudit, mutateDb, readDb, toPublicUser } from "@/server/db";
import { attachSessionCookie, createUserSession, getClientIp } from "@/server/auth";
import { getDashboardPathForRole } from "@/server/rbac";
import { clearRateFailures, isRateLimited, recordRateFailure } from "@/server/rate-limit";

const loginSchema = z.object({
  identifier: z.string().trim().min(2).max(180), // email or username (e.g. DUACE)
  password: z.string().min(1).max(120),
});

const LOGIN_MAX_FAILS = 10;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Informe e-mail/usuário e senha." }, { status: 400 });
    }

    const idLower = parsed.data.identifier.toLowerCase();
    const rateKey = `login:${ip}:${idLower}`;
    const limitState = isRateLimited(rateKey, LOGIN_MAX_FAILS);
    if (limitState.blocked) {
      return NextResponse.json(
        { error: "Muitas tentativas inválidas. Aguarde alguns minutos antes de tentar novamente." },
        { status: 429, headers: { "Retry-After": String(limitState.retryAfterSec) } }
      );
    }

    const db = await readDb();
    const user = db.users.find(
      (u) =>
        u.email.toLowerCase() === idLower ||
        (u.username && u.username.toLowerCase() === idLower)
    );

    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      recordRateFailure(rateKey, LOGIN_WINDOW_MS);
      return NextResponse.json(
        { error: "Credenciais inválidas. Verifique seu e-mail e senha." },
        { status: 401 }
      );
    }

    clearRateFailures(rateKey);

    if (user.status === "BLOCKED") {
      return NextResponse.json(
        { error: "Esta conta está bloqueada. Entre em contato com o suporte." },
        { status: 403 }
      );
    }

    const session = await createUserSession(user.id, req);
    await mutateDb((d) => {
      appendAudit(d, {
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: "USER_LOGIN",
        entityType: "SESSION",
        entityId: session.sessionId,
        details: `Login autenticado (${user.role}).`,
        ip: getClientIp(req),
      });
    });

    const res = NextResponse.json({
      ok: true,
      user: toPublicUser(user),
      redirectTo: getDashboardPathForRole(user.role),
    });
    attachSessionCookie(res, session.rawToken, session.expiresAt);
    return res;
  } catch {
    return NextResponse.json({ error: "Erro ao autenticar." }, { status: 500 });
  }
}

