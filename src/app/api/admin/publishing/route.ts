import { NextRequest, NextResponse } from "next/server";
import path from "node:path";
import { z } from "zod";
import { getClientIp, requireSuperAdmin, requireUserPermission } from "@/server/auth";
import { generateId } from "@/server/crypto";
import { appendAudit, DbPublicationJob, mutateDb, readDb } from "@/server/db";
import {
  getPublishingEnvStatus,
  publishReelsToInstagramApi,
  publishVideoToYouTubeApi,
} from "@/server/social-publishers";

export const runtime = "nodejs";

const createPubSchema = z.object({
  projectId: z.string().trim().optional().nullable().default(null),
  contentType: z.string().trim().max(60).optional().default("Conteúdo Geral"),
  channel: z.enum(["YOUTUBE", "YOUTUBE_SHORTS", "INSTAGRAM_REELS"]),
  visibility: z.enum(["private", "unlisted", "public"]).default("unlisted"),
  categoryId: z.string().trim().max(12).optional().default("10"),
  playlistId: z.string().trim().max(120).optional().default(""),
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().min(2).max(4900),
  tags: z.array(z.string().trim()).optional().default([]),
  hashtags: z.array(z.string().trim()).optional().default([]),
  videoUrl: z.string().trim().max(400).nullable().optional().default(null),
  thumbnailUrl: z.string().trim().max(400).nullable().optional().default(null),
  scheduledFor: z.string().nullable().optional().default(null),
  executeNow: z.boolean().optional().default(false),
});

const patchRulesSchema = z.object({
  action: z.enum(["UPDATE_RULES", "DISCONNECT_CHANNEL"]),
  provider: z.enum(["YOUTUBE", "INSTAGRAM"]).optional(),
  explicitPublishingConsent: z.boolean().optional(),
  defaultYouTubeVisibility: z.enum(["private", "unlisted", "public"]).optional(),
  defaultYouTubeCategoryId: z.string().trim().max(12).optional(),
  defaultYouTubePlaylistId: z.string().trim().max(120).optional(),
  allowScheduledPublishing: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireUserPermission(req, "marketplace.manage");
  if (!auth.ok) return auth.response;

  const db = await readDb();
  // SECURITY: Strip encrypted OAuth tokens before sending to UI!
  const safeConnections = db.socialConnections.map((c) => ({
    provider: c.provider,
    connected: c.connected,
    accountId: c.accountId,
    accountName: c.accountName,
    accountHandle: c.accountHandle,
    playlists: c.playlists || [],
    scopes: c.scopes,
    connectedAt: c.connectedAt,
    updatedAt: c.updatedAt,
  }));

  return NextResponse.json({
    connections: safeConnections,
    rules: db.publishingRules,
    jobs: db.publicationJobs,
    envStatus: getPublishingEnvStatus(),
    distributionNotice:
      "Publicação em YouTube, YouTube Shorts e Instagram Reels é divulgação audiovisual. Distribuição musical oficial em Spotify/Apple Music/Deezer requer distribuidora digital (arquitetura pronta para futura integração).",
  });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireSuperAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = patchRulesSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Parâmetros inválidos." }, { status: 400 });
    }

    const res = await mutateDb((db) => {
      if (parsed.data.action === "DISCONNECT_CHANNEL" && parsed.data.provider) {
        const conn = db.socialConnections.find((c) => c.provider === parsed.data.provider);
        if (conn) {
          conn.connected = false;
          conn.accountId = null;
          conn.accountName = null;
          conn.accountHandle = null;
          conn.playlists = [];
          conn.encryptedAccessToken = null;
          conn.encryptedRefreshToken = null;
          conn.tokenExpiresAt = null;
          conn.scopes = [];
          conn.updatedAt = new Date().toISOString();
        }
        appendAudit(db, {
          actorId: auth.user.id,
          actorEmail: auth.user.email,
          actorRole: auth.user.role,
          action: "SOCIAL_CHANNEL_DISCONNECTED",
          entityType: "SOCIAL_CONNECTION",
          entityId: parsed.data.provider,
          details: `Canal ${parsed.data.provider} desconectado e tokens OAuth removidos.`,
          ip: getClientIp(req),
        });
        return { ok: true };
      }

      if (parsed.data.explicitPublishingConsent !== undefined) {
        db.publishingRules.explicitPublishingConsent = parsed.data.explicitPublishingConsent;
      }
      if (parsed.data.defaultYouTubeVisibility !== undefined) {
        db.publishingRules.defaultYouTubeVisibility = parsed.data.defaultYouTubeVisibility;
      }
      if (parsed.data.defaultYouTubeCategoryId !== undefined) {
        db.publishingRules.defaultYouTubeCategoryId = parsed.data.defaultYouTubeCategoryId;
      }
      if (parsed.data.defaultYouTubePlaylistId !== undefined) {
        db.publishingRules.defaultYouTubePlaylistId = parsed.data.defaultYouTubePlaylistId;
      }
      if (parsed.data.allowScheduledPublishing !== undefined) {
        db.publishingRules.allowScheduledPublishing = parsed.data.allowScheduledPublishing;
      }

      appendAudit(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: "PUBLISHING_RULES_UPDATED",
        entityType: "PUBLISHING_RULES",
        entityId: "global",
        details: `Consentimento explícito=${db.publishingRules.explicitPublishingConsent}, visibilidade padrão=${db.publishingRules.defaultYouTubeVisibility}.`,
        ip: getClientIp(req),
      });

      return { ok: true, rules: db.publishingRules };
    });

    return NextResponse.json(res);
  } catch {
    return NextResponse.json({ error: "Erro ao atualizar regras de publicação." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireSuperAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = createPubSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos para publicação.", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const db = await readDb();
    const project = parsed.data.projectId
      ? db.aiBeatProjects.find((p) => p.id === parsed.data.projectId) || null
      : null;

    // STRICT CONSENT GATE: Never attempt live API publish without explicit artist consent!
    if (parsed.data.executeNow && !db.publishingRules.explicitPublishingConsent) {
      return NextResponse.json(
        {
          error:
            "Publicação via API bloqueada: ative o consentimento explícito de publicação nas Regras de Publicação antes de enviar vídeos a canais externos.",
        },
        { status: 403 }
      );
    }

    const isVertical =
      parsed.data.channel === "INSTAGRAM_REELS" || parsed.data.channel === "YOUTUBE_SHORTS";
    const videoAsset = project ? (isVertical ? project.reelsVideo : project.youtubeVideo) : null;
    const videoUrl = parsed.data.videoUrl || videoAsset?.videoUrl || null;
    const thumbnailUrl =
      parsed.data.thumbnailUrl ||
      (project
        ? isVertical
          ? project.coverSet?.verticalUrl || project.coverUrl
          : project.coverSet?.landscapeUrl || project.coverUrl
        : null);
    const resolvedProjectId = project?.id || "custom_content";
    const resolvedContentTitle = project?.chosenTitle || project?.originalFileName || parsed.data.title;

    const now = new Date().toISOString();
    const jobId = generateId("pub");

    let status: DbPublicationJob["status"] = parsed.data.scheduledFor ? "SCHEDULED" : "DRAFT";
    let publishedUrl: string | null = null;
    let externalMediaId: string | null = null;
    let statusMessage = parsed.data.scheduledFor
      ? `Conteúdo agendado para ${parsed.data.scheduledFor}.`
      : "Rascunho de conteúdo salvo no Social Publisher.";

    if (parsed.data.executeNow) {
      const providerKey = parsed.data.channel === "INSTAGRAM_REELS" ? "INSTAGRAM" : "YOUTUBE";
      const conn = db.socialConnections.find((c) => c.provider === providerKey);

      if (!videoUrl) {
        status = "MANUAL_PACKAGE_READY";
        statusMessage =
          "Envie o arquivo de vídeo (.MP4/.MOV) acima para publicação direta via API. Pacote completo de textos, tags e hashtags gerado para uso manual.";
      } else if (!conn || !conn.connected || !conn.encryptedAccessToken) {
        status = "MANUAL_PACKAGE_READY";
        statusMessage =
          providerKey === "YOUTUBE"
            ? "Canal do YouTube ainda não conectado via OAuth. Pacote completo pronto para publicação manual gerado abaixo."
            : "Conta profissional do Instagram ainda não conectada via Meta Graph API. Pacote completo pronto para publicação manual gerado abaixo.";
      } else if (providerKey === "YOUTUBE") {
        // Real YouTube Data API v3 Upload
        const cleanVideoRel = videoUrl.split("?")[0].replace(/^\/+/, "");
        const videoFilePath = path.join(process.cwd(), "public", cleanVideoRel);
        const cleanThumbRel = thumbnailUrl?.startsWith("/")
          ? path.join(process.cwd(), "public", thumbnailUrl.split("?")[0].replace(/^\/+/, ""))
          : null;
        const thumbFilePath = project?.coverSet?.landscapePngPath || cleanThumbRel || null;

        try {
          const tempJob: DbPublicationJob = {
            id: jobId,
            projectId: resolvedProjectId,
            beatTitle: resolvedContentTitle,
            contentType: parsed.data.contentType,
            channel: parsed.data.channel,
            status: "PUBLISHING",
            visibility: parsed.data.visibility,
            categoryId: parsed.data.categoryId,
            playlistId: parsed.data.playlistId,
            title: parsed.data.title,
            description: parsed.data.description,
            tags: parsed.data.tags,
            hashtags: parsed.data.hashtags,
            videoUrl,
            thumbnailUrl,
            scheduledFor: parsed.data.scheduledFor,
            publishedUrl: null,
            externalMediaId: null,
            statusMessage: "",
            createdById: auth.user.id,
            createdAt: now,
            updatedAt: now,
          };

          const yt = await publishVideoToYouTubeApi({
            job: tempJob,
            connection: conn,
            videoFilePath,
            thumbnailFilePath: thumbFilePath,
          });
          status = parsed.data.scheduledFor ? "SCHEDULED" : "PUBLISHED";
          publishedUrl = yt.publishedUrl;
          externalMediaId = yt.videoId;
          statusMessage = `Publicado via YouTube Data API v3 (ID: ${yt.videoId}, thumb=${yt.thumbnailSet}, playlist=${yt.playlistAdded}).`;
        } catch (err) {
          status = "FAILED";
          statusMessage = err instanceof Error ? err.message : "Erro ao enviar para YouTube Data API.";
        }
      } else {
        // Real Meta Graph API Reels Publish (falls back cleanly to manual package if PUBLIC_APP_URL is not HTTPS)
        const pubBase = (process.env.PUBLIC_APP_URL || "").replace(/\/+$/, "");
        if (!pubBase.startsWith("https://")) {
          status = "MANUAL_PACKAGE_READY";
          statusMessage =
            "A Meta Graph API exige URL pública HTTPS para ingestão do Reels MP4 (configure PUBLIC_APP_URL=https://...). Pacote manual pronto para publicação gerado.";
        } else {
          try {
            const tempJob: DbPublicationJob = {
              id: jobId,
              projectId: resolvedProjectId,
              beatTitle: resolvedContentTitle,
              contentType: parsed.data.contentType,
              channel: "INSTAGRAM_REELS",
              status: "PUBLISHING",
              visibility: "public",
              categoryId: "",
              playlistId: "",
              title: parsed.data.title,
              description: parsed.data.description,
              tags: parsed.data.tags,
              hashtags: parsed.data.hashtags,
              videoUrl,
              thumbnailUrl,
              scheduledFor: parsed.data.scheduledFor,
              publishedUrl: null,
              externalMediaId: null,
              statusMessage: "",
              createdById: auth.user.id,
              createdAt: now,
              updatedAt: now,
            };
            const ig = await publishReelsToInstagramApi({
              job: tempJob,
              connection: conn,
              publicHttpsVideoUrl: `${pubBase}${videoUrl.split("?")[0]}`,
            });
            status = "PUBLISHED";
            publishedUrl = ig.publishedUrl;
            externalMediaId = ig.mediaId;
            statusMessage = `Reels publicado via Meta Graph API (Media ID: ${ig.mediaId}).`;
          } catch (err) {
            status = "MANUAL_PACKAGE_READY";
            statusMessage = `${err instanceof Error ? err.message : "Falha na Meta API."} Pacote manual disponibilizado como alternativa.`;
          }
        }
      }
    }

    const savedJob = await mutateDb((d) => {
      const job: DbPublicationJob = {
        id: jobId,
        projectId: resolvedProjectId,
        beatTitle: resolvedContentTitle,
        contentType: parsed.data.contentType,
        channel: parsed.data.channel,
        status,
        visibility: parsed.data.visibility,
        categoryId: parsed.data.categoryId,
        playlistId: parsed.data.playlistId,
        title: parsed.data.title,
        description: parsed.data.description,
        tags: parsed.data.tags,
        hashtags: parsed.data.hashtags,
        videoUrl,
        thumbnailUrl,
        scheduledFor: parsed.data.scheduledFor,
        publishedUrl,
        externalMediaId,
        statusMessage,
        createdById: auth.user.id,
        createdAt: now,
        updatedAt: now,
      };
      d.publicationJobs.unshift(job);
      appendAudit(d, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: "MULTICHANNEL_PUBLICATION_JOB",
        entityType: "PUBLICATION",
        entityId: job.id,
        details: `${job.channel} para "${job.beatTitle}" -> status=${job.status} (${job.statusMessage}).`,
        ip: getClientIp(req),
      });
      return job;
    });

    return NextResponse.json(
      {
        ok: true,
        job: savedJob,
        manualPackageUrl: `/api/admin/publishing/${savedJob.id}/package`,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Erro ao processar publicação multicanal." }, { status: 500 });
  }
}

