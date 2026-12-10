import { NextResponse } from "next/server";
import { getCurrentSessionFromCookies } from "@/server/auth";
import { readDb, toPublicUser } from "@/server/db";
import { getDashboardPathForRole } from "@/server/rbac";

export async function GET() {
  const auth = await getCurrentSessionFromCookies();
  if (!auth) {
    return NextResponse.json({ authenticated: false, user: null });
  }
  const db = await readDb();
  const activeSessions = db.sessions.filter(
    (s) => s.userId === auth.user.id && new Date(s.expiresAt).getTime() > Date.now()
  ).length;

  return NextResponse.json({
    authenticated: true,
    user: toPublicUser(auth.user),
    sessionId: auth.sessionId,
    activeSessions,
    dashboardPath: getDashboardPathForRole(auth.user.role),
  });
}

