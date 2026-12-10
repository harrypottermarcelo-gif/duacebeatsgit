import { NextRequest, NextResponse } from "next/server";
import { getClientIp, requireSuperAdmin } from "@/server/auth";
import { appendAudit, mutateDb } from "@/server/db";

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSuperAdmin(req);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const ok = await mutateDb((db) => {
    const exists = db.publicationJobs.some((j) => j.id === id);
    if (!exists) return false;
    db.publicationJobs = db.publicationJobs.filter((j) => j.id !== id);
    appendAudit(db, {
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      actorRole: auth.user.role,
      action: "PUBLICATION_JOB_DELETED",
      entityType: "PUBLICATION",
      entityId: id,
      details: `Registro de publicação ${id} removido da Central Multicanal.`,
      ip: getClientIp(req),
    });
    return true;
  });

  if (!ok) return NextResponse.json({ error: "Registro não encontrado." }, { status: 404 });
  return NextResponse.json({ ok: true });
}

