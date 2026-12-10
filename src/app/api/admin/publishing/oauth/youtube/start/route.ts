import { NextRequest, NextResponse } from "next/server";
import { requireSuperAdmin } from "@/server/auth";
import { generateOpaqueToken } from "@/server/crypto";
import { buildYouTubeOAuthUrl, getPublishingEnvStatus } from "@/server/social-publishers";

export async function GET(req: NextRequest) {
  const auth = await requireSuperAdmin(req);
  if (!auth.ok) return auth.response;

  const env = getPublishingEnvStatus();
  if (!env.youtubeOAuthConfigured) {
    return NextResponse.json(
      {
        configured: false,
        error: "YouTube OAuth não configurado. Defina YOUTUBE_CLIENT_ID e YOUTUBE_CLIENT_SECRET no .env.local.",
        requiredEnv: env.requiredEnvYoutube,
      },
      { status: 503 }
    );
  }

  const state = generateOpaqueToken(24);
  const authUrl = buildYouTubeOAuthUrl(req.nextUrl.origin, state);
  const res = NextResponse.redirect(authUrl);
  res.cookies.set("duace_oauth_yt_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });
  return res;
}

