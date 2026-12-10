import { NextRequest, NextResponse } from "next/server";
import { getClientIp, requireSuperAdmin } from "@/server/auth";
import { appendAudit, mutateDb, readDb, toPublicUser } from "@/server/db";

export const runtime = "nodejs";

// STRICTLY SUPER_ADMIN (DUACE) ONLY — Sanitized platform backup (never leaks passwords, sessions, or OAuth tokens!)
export async function GET(req: NextRequest) {
  const auth = await requireSuperAdmin(req);
  if (!auth.ok) return auth.response;

  const db = await readDb();
  const now = new Date().toISOString();

  await mutateDb((d) => {
    appendAudit(d, {
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      actorRole: auth.user.role,
      action: "ADMIN_BACKUP_DOWNLOADED",
      entityType: "SYSTEM",
      entityId: "backup",
      details: "Snapshot sanitizado de backup JSON exportado pelo Super Administrador DUACE.",
      ip: getClientIp(req),
    });
  });

  const sanitizedSnapshot = {
    exportedAt: now,
    platform: "DUACE OS",
    schemaVersion: db.version,
    users: db.users.map(toPublicUser),
    products: db.products,
    licenseTiers: db.licenseTiers,
    orders: db.orders,
    serviceRequests: db.serviceRequests,
    bookings: db.bookings,
    pluginLicenses: db.pluginLicenses,
    aiBeatProjects: db.aiBeatProjects,
    aiCostLogs: db.aiCostLogs,
    aiSettings: db.aiSettings,
    socialConnections: db.socialConnections.map((c) => ({
      provider: c.provider,
      connected: c.connected,
      accountId: c.accountId,
      accountName: c.accountName,
      accountHandle: c.accountHandle,
      connectedAt: c.connectedAt,
    })),
    publishingRules: db.publishingRules,
    publicationJobs: db.publicationJobs,
    coupons: db.coupons,
    banners: db.banners,
    auditLogs: db.auditLogs,
  };

  return new NextResponse(JSON.stringify(sanitizedSnapshot, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="duace-os-backup-${now.slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}

