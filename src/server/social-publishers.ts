import fs from "node:fs/promises";
import { decryptSecret, encryptSecret } from "@/server/crypto";
import type { DbPublicationJob, DbSocialConnection } from "@/server/db";

export interface PublishingEnvStatus {
  youtubeOAuthConfigured: boolean;
  instagramOAuthConfigured: boolean;
  publicHttpsUrlConfigured: boolean;
  requiredEnvYoutube: string[];
  requiredEnvInstagram: string[];
}

export function getPublishingEnvStatus(): PublishingEnvStatus {
  const pubUrl = process.env.PUBLIC_APP_URL || "";
  return {
    youtubeOAuthConfigured: Boolean(
      process.env.YOUTUBE_CLIENT_ID && process.env.YOUTUBE_CLIENT_SECRET
    ),
    instagramOAuthConfigured: Boolean(
      process.env.META_APP_ID && process.env.META_APP_SECRET
    ),
    publicHttpsUrlConfigured: pubUrl.startsWith("https://"),
    requiredEnvYoutube: ["YOUTUBE_CLIENT_ID", "YOUTUBE_CLIENT_SECRET", "OAUTH_ENCRYPTION_KEY"],
    requiredEnvInstagram: [
      "META_APP_ID",
      "META_APP_SECRET",
      "PUBLIC_APP_URL",
      "OAUTH_ENCRYPTION_KEY",
    ],
  };
}

/**
 * Architectural boundary: Social channel publishing (YouTube / Reels) is strictly
 * separated from official DSP streaming distribution (Spotify, Apple Music, Deezer).
 * Future distributor adapters (ONErpm, Symphonic, Believe, DistroKid) will implement this contract.
 */
export interface DigitalDistributorAdapter {
  readonly providerName: string;
  submitRelease(input: {
    title: string;
    primaryArtist: string;
    isrc?: string;
    upc?: string;
    masterWavPath: string;
    cover3000Path: string;
    releaseDateIso: string;
  }): Promise<{ submitted: boolean; externalReleaseId?: string; message: string }>;
}

// ==========================================
// 1. YOUTUBE DATA API v3 (OAUTH 2.0 + UPLOAD)
// ==========================================

export const YOUTUBE_SCOPES = [
  "https://www.googleapis.com/auth/youtube.upload",
  "https://www.googleapis.com/auth/youtube.readonly",
];

export function buildYouTubeOAuthUrl(origin: string, state: string): string {
  const clientId = process.env.YOUTUBE_CLIENT_ID!;
  const redirectUri = `${origin}/api/admin/publishing/oauth/youtube/callback`;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: YOUTUBE_SCOPES.join(" "),
    access_type: "offline",
    prompt: "consent",
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export async function exchangeYouTubeOAuthCode(
  code: string,
  origin: string
): Promise<Partial<DbSocialConnection>> {
  const redirectUri = `${origin}/api/admin/publishing/oauth/youtube/callback`;
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.YOUTUBE_CLIENT_ID!,
      client_secret: process.env.YOUTUBE_CLIENT_SECRET!,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });

  if (!tokenRes.ok) {
    const errText = await tokenRes.text().catch(() => "");
    throw new Error(`YouTube OAuth token exchange failed (${tokenRes.status}): ${errText}`);
  }

  const tokens = (await tokenRes.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
  };

  // Fetch official YouTube channel metadata & playlists
  const [chRes, plRes] = await Promise.all([
    fetch("https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    }),
    fetch("https://www.googleapis.com/youtube/v3/playlists?part=snippet&mine=true&maxResults=25", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    }),
  ]);

  const chJson = (await chRes.json().catch(() => ({}))) as {
    items?: { id: string; snippet?: { title?: string; customUrl?: string } }[];
  };
  const plJson = (await plRes.json().catch(() => ({}))) as {
    items?: { id: string; snippet?: { title?: string } }[];
  };

  const channel = chJson.items?.[0];
  const playlists = (plJson.items || []).map((p) => ({
    id: p.id,
    title: p.snippet?.title || p.id,
  }));

  const now = new Date().toISOString();
  return {
    provider: "YOUTUBE",
    connected: true,
    accountId: channel?.id || null,
    accountName: channel?.snippet?.title || "YouTube Channel",
    accountHandle: channel?.snippet?.customUrl || null,
    playlists,
    encryptedAccessToken: encryptSecret(tokens.access_token),
    encryptedRefreshToken: tokens.refresh_token ? encryptSecret(tokens.refresh_token) : null,
    tokenExpiresAt: new Date(Date.now() + (tokens.expires_in || 3500) * 1000).toISOString(),
    scopes: YOUTUBE_SCOPES,
    connectedAt: now,
    updatedAt: now,
  };
}

async function getValidYouTubeAccessToken(conn: DbSocialConnection): Promise<string> {
  if (!conn.encryptedAccessToken) throw new Error("Canal do YouTube não conectado.");
  const expMs = conn.tokenExpiresAt ? new Date(conn.tokenExpiresAt).getTime() : 0;
  if (expMs > Date.now() + 60_000) {
    return decryptSecret(conn.encryptedAccessToken);
  }
  if (!conn.encryptedRefreshToken || !process.env.YOUTUBE_CLIENT_ID || !process.env.YOUTUBE_CLIENT_SECRET) {
    return decryptSecret(conn.encryptedAccessToken);
  }

  const refreshToken = decryptSecret(conn.encryptedRefreshToken);
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.YOUTUBE_CLIENT_ID,
      client_secret: process.env.YOUTUBE_CLIENT_SECRET,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });
  if (!res.ok) throw new Error(`Falha ao renovar token OAuth do YouTube (HTTP ${res.status}).`);
  const data = (await res.json()) as { access_token: string };
  return data.access_token;
}

export async function publishVideoToYouTubeApi(params: {
  job: DbPublicationJob;
  connection: DbSocialConnection;
  videoFilePath: string;
  thumbnailFilePath?: string | null;
}): Promise<{ videoId: string; publishedUrl: string; playlistAdded: boolean; thumbnailSet: boolean }> {
  const { job, connection, videoFilePath, thumbnailFilePath } = params;
  const accessToken = await getValidYouTubeAccessToken(connection);
  const videoBytes = await fs.readFile(videoFilePath);

  const isScheduled = Boolean(job.scheduledFor && new Date(job.scheduledFor).getTime() > Date.now());
  const statusObj: Record<string, unknown> = {
    privacyStatus: isScheduled ? "private" : job.visibility,
    selfDeclaredMadeForKids: false,
  };
  if (isScheduled && job.scheduledFor) {
    statusObj.publishAt = new Date(job.scheduledFor).toISOString();
  }

  // Step 1: Initiate YouTube Resumable Upload Session
  const initRes = await fetch(
    "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Length": String(videoBytes.length),
        "X-Upload-Content-Type": "video/mp4",
      },
      body: JSON.stringify({
        snippet: {
          title: job.title.slice(0, 100),
          description: job.description.slice(0, 4900),
          tags: job.tags.slice(0, 20),
          categoryId: job.categoryId || "10",
        },
        status: statusObj,
      }),
    }
  );

  const uploadLocation = initRes.headers.get("location");
  if (!initRes.ok || !uploadLocation) {
    const errBody = await initRes.text().catch(() => "");
    throw new Error(`YouTube Data API recusou início do upload (${initRes.status}): ${errBody}`);
  }

  // Step 2: Upload MP4 Binary
  const putRes = await fetch(uploadLocation, {
    method: "PUT",
    headers: {
      "Content-Type": "video/mp4",
      "Content-Length": String(videoBytes.length),
    },
    body: videoBytes,
  });

  if (!putRes.ok) {
    const errBody = await putRes.text().catch(() => "");
    throw new Error(`Falha no envio do vídeo MP4 ao YouTube (${putRes.status}): ${errBody}`);
  }

  const uploaded = (await putRes.json()) as { id?: string };
  if (!uploaded.id) throw new Error("YouTube não retornou ID do vídeo publicado.");

  const videoId = uploaded.id;
  let thumbnailSet = false;
  let playlistAdded = false;

  // Step 3: Set Custom Thumbnail (when PNG available)
  if (thumbnailFilePath && thumbnailFilePath.endsWith(".png")) {
    try {
      const thumbBytes = await fs.readFile(thumbnailFilePath);
      const tRes = await fetch(
        `https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${encodeURIComponent(videoId)}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "image/png",
          },
          body: thumbBytes,
        }
      );
      thumbnailSet = tRes.ok;
    } catch {
      thumbnailSet = false;
    }
  }

  // Step 4: Add to Selected Playlist
  if (job.playlistId) {
    try {
      const pRes = await fetch("https://www.googleapis.com/youtube/v3/playlistItems?part=snippet", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          snippet: {
            playlistId: job.playlistId,
            resourceId: { kind: "youtube#video", videoId },
          },
        }),
      });
      playlistAdded = pRes.ok;
    } catch {
      playlistAdded = false;
    }
  }

  const publishedUrl =
    job.channel === "YOUTUBE_SHORTS"
      ? `https://youtube.com/shorts/${videoId}`
      : `https://youtu.be/${videoId}`;

  return { videoId, publishedUrl, playlistAdded, thumbnailSet };
}

// ==========================================
// 2. INSTAGRAM REELS (META GRAPH API v21.0)
// ==========================================

export const INSTAGRAM_SCOPES = [
  "instagram_basic",
  "instagram_content_publish",
  "pages_show_list",
  "pages_read_engagement",
];

export function buildInstagramOAuthUrl(origin: string, state: string): string {
  const appId = process.env.META_APP_ID!;
  const redirectUri = `${origin}/api/admin/publishing/oauth/instagram/callback`;
  const params = new URLSearchParams({
    client_id: appId,
    redirect_uri: redirectUri,
    scope: INSTAGRAM_SCOPES.join(","),
    response_type: "code",
    state,
  });
  return `https://www.facebook.com/v21.0/dialog/oauth?${params.toString()}`;
}

export async function exchangeInstagramOAuthCode(
  code: string,
  origin: string
): Promise<Partial<DbSocialConnection>> {
  const redirectUri = `${origin}/api/admin/publishing/oauth/instagram/callback`;
  const tokenParams = new URLSearchParams({
    client_id: process.env.META_APP_ID!,
    client_secret: process.env.META_APP_SECRET!,
    redirect_uri: redirectUri,
    code,
  });
  const tokenRes = await fetch(
    `https://graph.facebook.com/v21.0/oauth/access_token?${tokenParams.toString()}`
  );
  if (!tokenRes.ok) {
    throw new Error(`Meta OAuth token exchange failed (${tokenRes.status}).`);
  }
  const tokenJson = (await tokenRes.json()) as { access_token: string; expires_in?: number };

  // Find connected Facebook Page -> linked Professional Instagram Business Account
  const pagesRes = await fetch(
    `https://graph.facebook.com/v21.0/me/accounts?fields=id,name,instagram_business_account{id,username,name}&access_token=${encodeURIComponent(tokenJson.access_token)}`
  );
  const pagesJson = (await pagesRes.json().catch(() => ({}))) as {
    data?: {
      instagram_business_account?: { id: string; username?: string; name?: string };
    }[];
  };

  const igAccount = pagesJson.data?.find((p) => p.instagram_business_account)?.instagram_business_account;
  if (!igAccount) {
    throw new Error(
      "Nenhuma conta profissional do Instagram vinculada a uma Página do Facebook foi encontrada nesta conta Meta."
    );
  }

  const now = new Date().toISOString();
  return {
    provider: "INSTAGRAM",
    connected: true,
    accountId: igAccount.id,
    accountName: igAccount.name || igAccount.username || "Instagram Professional",
    accountHandle: igAccount.username ? `@${igAccount.username}` : null,
    encryptedAccessToken: encryptSecret(tokenJson.access_token),
    encryptedRefreshToken: null,
    tokenExpiresAt: new Date(Date.now() + (tokenJson.expires_in || 5184000) * 1000).toISOString(),
    scopes: INSTAGRAM_SCOPES,
    connectedAt: now,
    updatedAt: now,
  };
}

export async function publishReelsToInstagramApi(params: {
  job: DbPublicationJob;
  connection: DbSocialConnection;
  publicHttpsVideoUrl: string;
}): Promise<{ mediaId: string; publishedUrl: string }> {
  const { job, connection, publicHttpsVideoUrl } = params;
  if (!connection.encryptedAccessToken || !connection.accountId) {
    throw new Error("Conta profissional do Instagram não conectada.");
  }
  if (!publicHttpsVideoUrl.startsWith("https://")) {
    throw new Error(
      "A Meta Graph API exige URL pública HTTPS para o vídeo MP4 (configure PUBLIC_APP_URL=https://seu-dominio)."
    );
  }

  const accessToken = decryptSecret(connection.encryptedAccessToken);
  const caption = `${job.description}\n\n${job.hashtags.join(" ")}`.trim().slice(0, 2200);

  // Step 1: Create REELS Media Container
  const createRes = await fetch(
    `https://graph.facebook.com/v21.0/${encodeURIComponent(connection.accountId)}/media`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        media_type: "REELS",
        video_url: publicHttpsVideoUrl,
        caption,
        share_to_feed: "true",
        access_token: accessToken,
      }),
    }
  );
  const createJson = (await createRes.json()) as { id?: string; error?: { message?: string } };
  if (!createRes.ok || !createJson.id) {
    throw new Error(createJson.error?.message || `Meta API /media erro HTTP ${createRes.status}`);
  }

  // Step 2: Publish Media Container
  const pubRes = await fetch(
    `https://graph.facebook.com/v21.0/${encodeURIComponent(connection.accountId)}/media_publish`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        creation_id: createJson.id,
        access_token: accessToken,
      }),
    }
  );
  const pubJson = (await pubRes.json()) as { id?: string; error?: { message?: string } };
  if (!pubRes.ok || !pubJson.id) {
    throw new Error(pubJson.error?.message || `Meta API /media_publish erro HTTP ${pubRes.status}`);
  }

  return {
    mediaId: pubJson.id,
    publishedUrl: connection.accountHandle
      ? `https://www.instagram.com/${connection.accountHandle.replace(/^@/, "")}/reels/`
      : `https://www.instagram.com/`,
  };
}

// ==========================================
// 3. MANUAL PUBLISHING PACKAGE GENERATOR
// ==========================================

export function buildManualPublishingPackageText(job: DbPublicationJob): string {
  return [
    "================================================================",
    `DUACE OS — PACOTE PRONTO PARA PUBLICAÇÃO MANUAL (${job.channel})`,
    "================================================================",
    `Job ID:        ${job.id}`,
    `Conteúdo:      ${job.beatTitle}`,
    `Tipo:          ${job.contentType || "Conteúdo Geral"}`,
    `Canal:         ${job.channel}`,
    `Visibilidade:  ${job.visibility.toUpperCase()}`,
    `Agendamento:   ${job.scheduledFor || "Publicação imediata"}`,
    `Status:        ${job.status}`,
    "",
    "--- ARQUIVOS DE MÍDIA ---",
    `Vídeo:         ${job.videoUrl || "Envie o arquivo de vídeo no Social Publisher"}`,
    `Capa/Thumb:    ${job.thumbnailUrl || "Sem capa vinculada"}`,
    "",
    "--- TÍTULO ---",
    job.title,
    "",
    "--- DESCRIÇÃO / LEGENDA ---",
    job.description,
    "",
    "--- TAGS ---",
    job.tags.join(", "),
    "",
    "--- HASHTAGS ---",
    job.hashtags.join(" "),
    "",
    "================================================================",
    "NOTA DE DISTRIBUIÇÃO: Upload em YouTube / Instagram Reels é divulgação",
    "multicanal e NÃO substitui distribuição musical oficial em Spotify,",
    "Apple Music ou Deezer (ISRC/UPC via distribuidora digital).",
    "================================================================",
  ].join("\r\n");
}

