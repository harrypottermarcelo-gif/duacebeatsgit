import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { generateId, generateOpaqueToken, sha256 } from "@/server/crypto";
import { appendAudit, DbUser, mutateDb, readDb } from "@/server/db";
import { hasPermission, Permission } from "@/server/rbac";

export const SESSION_COOKIE_NAME = "duace_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export function getClientIp(req?: NextRequest): string {
  if (!req) return "server";
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "local"
  );
}

export async function createUserSession(
  userId: string,
  req: NextRequest
): Promise<{ rawToken: string; sessionId: string; expiresAt: Date }> {
  const rawToken = generateOpaqueToken(32);
  const tokenHash = sha256(rawToken);
  const sessionId = generateId("ses");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  const userAgent = (req.headers.get("user-agent") || "Unknown").slice(0, 220);
  const ip = getClientIp(req);

  await mutateDb((db) => {
    const now = Date.now();
    // Prune expired sessions
    db.sessions = db.sessions.filter((s) => new Date(s.expiresAt).getTime() > now);
    db.sessions.push({
      id: sessionId,
      userId,
      tokenHash,
      userAgent,
      ip,
      expiresAt: expiresAt.toISOString(),
      createdAt: new Date().toISOString(),
    });
  });

  return { rawToken, sessionId, expiresAt };
}

export function attachSessionCookie(res: NextResponse, rawToken: string, expiresAt: Date) {
  res.cookies.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export function clearSessionCookie(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentSessionFromCookies(): Promise<{
  user: DbUser;
  sessionId: string;
} | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const tokenHash = sha256(rawToken);
  const db = await readDb();
  const session = db.sessions.find((s) => s.tokenHash === tokenHash);
  if (!session) return null;

  if (new Date(session.expiresAt).getTime() <= Date.now()) {
    return null;
  }

  const user = db.users.find((u) => u.id === session.userId);
  if (!user || user.status !== "ACTIVE") {
    return null;
  }

  return { user, sessionId: session.id };
}

export async function getCurrentSessionFromRequest(req: NextRequest): Promise<{
  user: DbUser;
  sessionId: string;
} | null> {
  const rawToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const tokenHash = sha256(rawToken);
  const db = await readDb();
  const session = db.sessions.find((s) => s.tokenHash === tokenHash);
  if (!session) return null;

  if (new Date(session.expiresAt).getTime() <= Date.now()) {
    return null;
  }

  const user = db.users.find((u) => u.id === session.userId);
  if (!user || user.status !== "ACTIVE") {
    return null;
  }

  return { user, sessionId: session.id };
}

export async function requireAuthenticatedUser(req: NextRequest): Promise<
  | { ok: true; user: DbUser; sessionId: string }
  | { ok: false; response: NextResponse }
> {
  const auth = await getCurrentSessionFromCookies();
  if (!auth) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Autenticação obrigatória. Faça login para continuar." },
        { status: 401 }
      ),
    };
  }
  return { ok: true, user: auth.user, sessionId: auth.sessionId };
}

export async function requireUserPermission(
  req: NextRequest,
  permission: Permission | Permission[]
): Promise<
  | { ok: true; user: DbUser; sessionId: string }
  | { ok: false; response: NextResponse }
> {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth;

  const needed = Array.isArray(permission) ? permission : [permission];
  const allowed = needed.some((p) => hasPermission(auth.user, p));

  if (!allowed) {
    await mutateDb((db) => {
      appendAudit(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: "UNAUTHORIZED_ACCESS_DENIED",
        entityType: "ROUTE",
        entityId: req.nextUrl.pathname,
        details: `Acesso negado: requer permissão [${needed.join(" | ")}]`,
        ip: getClientIp(req),
      });
    });

    return {
      ok: false,
      response: NextResponse.json(
        {
          error: "Acesso negado. Você não possui permissão para esta operação.",
          required: needed,
        },
        { status: 403 }
      ),
    };
  }

  return auth;
}

export async function requireSuperAdmin(req: NextRequest): Promise<
  | { ok: true; user: DbUser; sessionId: string }
  | { ok: false; response: NextResponse }
> {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth;

  if (auth.user.role !== "SUPER_ADMIN") {
    await mutateDb((db) => {
      appendAudit(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: "SUPER_ADMIN_ACCESS_DENIED",
        entityType: "ROUTE",
        entityId: req.nextUrl.pathname,
        details: "Tentativa de acesso a operação exclusiva do SUPER ADMINISTRADOR (DUACE).",
        ip: getClientIp(req),
      });
    });

    return {
      ok: false,
      response: NextResponse.json(
        { error: "Operação exclusiva do Super Administrador (DUACE)." },
        { status: 403 }
      ),
    };
  }

  return auth;
}

