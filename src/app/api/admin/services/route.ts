import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getClientIp, requireSuperAdmin, requireUserPermission } from "@/server/auth";
import { appendAudit, mutateDb, readDb } from "@/server/db";
import { getIntegrationsStatus } from "@/server/payments";

const patchSchema = z.object({
  resource: z.enum(["SERVICE_REQUEST", "BOOKING"]),
  id: z.string().min(2),
  status: z.string().min(2),
});

export async function GET(req: NextRequest) {
  const auth = await requireUserPermission(req, ["orders.view", "sales.view", "marketplace.manage"]);
  if (!auth.ok) return auth.response;

  const db = await readDb();
  return NextResponse.json({
    serviceRequests: db.serviceRequests,
    bookings: db.bookings,
    pluginLicenses: db.pluginLicenses,
    integrations: getIntegrationsStatus(),
  });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireSuperAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Parâmetros inválidos." }, { status: 400 });
    }

    const now = new Date().toISOString();
    const ok = await mutateDb((db) => {
      if (parsed.data.resource === "SERVICE_REQUEST") {
        const validStatuses = ["AWAITING_PAYMENT", "IN_PROGRESS", "IN_REVIEW", "DELIVERED", "CANCELLED"];
        if (!validStatuses.includes(parsed.data.status)) return false;
        const svc = db.serviceRequests.find((s) => s.id === parsed.data.id);
        if (!svc) return false;
        svc.status = parsed.data.status as typeof svc.status;
        svc.updatedAt = now;
        appendAudit(db, {
          actorId: auth.user.id,
          actorEmail: auth.user.email,
          actorRole: auth.user.role,
          action: "SERVICE_STATUS_UPDATED",
          entityType: "SERVICE_REQUEST",
          entityId: svc.id,
          details: `Mix & Master "${svc.projectTitle}" -> ${svc.status}.`,
          ip: getClientIp(req),
        });
        return true;
      }

      const validBk = ["PENDING_PAYMENT", "CONFIRMED", "COMPLETED", "CANCELLED"];
      if (!validBk.includes(parsed.data.status)) return false;
      const bk = db.bookings.find((b) => b.id === parsed.data.id);
      if (!bk) return false;
      bk.status = parsed.data.status as typeof bk.status;
      bk.updatedAt = now;
      appendAudit(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: "BOOKING_STATUS_UPDATED",
        entityType: "BOOKING",
        entityId: bk.id,
        details: `Agendamento "${bk.optionName}" (${bk.date}) -> ${bk.status}.`,
        ip: getClientIp(req),
      });
      return true;
    });

    if (!ok) {
      return NextResponse.json({ error: "Registro não encontrado ou status inválido." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Erro ao atualizar serviço/agendamento." }, { status: 500 });
  }
}

