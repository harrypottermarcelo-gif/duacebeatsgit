import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { sha256 } from "@/server/crypto";
import { mutateDb } from "@/server/db";
import { clearSessionCookie, SESSION_COOKIE_NAME } from "@/server/auth";

export async function POST(_req: NextRequest) {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    const tokenHash = sha256(rawToken);
    await mutateDb((db) => {
      db.sessions = db.sessions.filter((s) => s.tokenHash !== tokenHash);
    });
  }
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}

