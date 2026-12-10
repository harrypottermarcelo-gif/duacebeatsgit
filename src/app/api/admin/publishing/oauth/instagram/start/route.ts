import { NextRequest, NextResponse } from "next/server";
import { requireSuperAdmin } from "@/server/auth";
import { generateOpaqueToken } from "@/server/crypto";
import { buildInstagramOAuthUrl, getPublishingEnvStatus } from "@/server/social-publishers";

export async function GET(req: NextRequest) {
  const auth = await requireSuperAdmin(req);
  if (!auth.ok) return auth.response;

  const env = getPublishingEnvStatus();
  if (!env.instagramOAuthConfigured) {
    return NextResponse.json(
      {
        configured: false,
        error: "Instagram Meta Graph OAuth não configurado. Defina META_APP_ID e META_APP_SECRET no .env.local.",
        requiredEnv: env.requiredEnvInstagram,
      },
      { status: 503 }
    );
  }

  const state = generateOpaqueToken(24);
  const authUrl = buildInstagramOAuthUrl(req.nextUrl.origin, state);
  const res = NextResponse.redirect(authUrl);
  res.cookies.set("duace_oauth_ig_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });
  return res;
}

