import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/server/auth";
import { mutateDb, readDb } from "@/server/db";

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const db = await readDb();
  const now = Date.now();
  const sessions = db.sessions
    .filter((s) => s.userId === auth.user.id && new Date(s.expiresAt).getTime() > now)
    .map((s) => ({
      id: s.id,
      ip: s.ip,
      userAgent: s.userAgent,
      createdAt: s.createdAt,
      expiresAt: s.expiresAt,
      isCurrent: s.id === auth.sessionId,
    }));

  return NextResponse.json({ sessions });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const sessionId = req.nextUrl.searchParams.get("sessionId");

  await mutateDb((db) => {
    if (sessionId) {
      db.sessions = db.sessions.filter(
        (s) => !(s.userId === auth.user.id && s.id === sessionId)
      );
    } else {
      // Revoke all other sessions except current
      db.sessions = db.sessions.filter(
        (s) => s.userId !== auth.user.id || s.id === auth.sessionId
      );
    }
  });

  return NextResponse.json({ ok: true });
}

