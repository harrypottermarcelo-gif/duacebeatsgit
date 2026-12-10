import { NextRequest, NextResponse } from "next/server";
import { getClientIp, requireSuperAdmin } from "@/server/auth";
import { appendAudit, mutateDb } from "@/server/db";
import { exchangeInstagramOAuthCode } from "@/server/social-publishers";

export async function GET(req: NextRequest) {
  const auth = await requireSuperAdmin(req);
  if (!auth.ok) return auth.response;

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const expectedState = req.cookies.get("duace_oauth_ig_state")?.value;

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(new URL("/dashboard/admin?oauth=instagram_state_error", req.url));
  }

  try {
    const connPatch = await exchangeInstagramOAuthCode(code, req.nextUrl.origin);
    await mutateDb((db) => {
      const idx = db.socialConnections.findIndex((c) => c.provider === "INSTAGRAM");
      if (idx >= 0) {
        db.socialConnections[idx] = { ...db.socialConnections[idx], ...connPatch };
      }
      appendAudit(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: "INSTAGRAM_OAUTH_CONNECTED",
        entityType: "SOCIAL_CONNECTION",
        entityId: connPatch.accountId || "INSTAGRAM",
        details: `Conta profissional Instagram conectada com token criptografado AES-256-GCM: ${connPatch.accountHandle || connPatch.accountName}.`,
        ip: getClientIp(req),
      });
    });

    const res = NextResponse.redirect(new URL("/dashboard/admin?oauth=instagram_connected", req.url));
    res.cookies.delete("duace_oauth_ig_state");
    return res;
  } catch {
    return NextResponse.redirect(new URL("/dashboard/admin?oauth=instagram_error", req.url));
  }
}

