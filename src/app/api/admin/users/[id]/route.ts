import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getClientIp, requireSuperAdmin } from "@/server/auth";
import { appendAudit, mutateDb, toPublicUser } from "@/server/db";
import { ROLE_META, sanitizePermissionsForRole, UserRole } from "@/server/rbac";

const updateSchema = z.object({
  role: z.enum(["ADMIN", "SALES_MARKETING", "CLIENT"]).optional(),
  status: z.enum(["ACTIVE", "BLOCKED"]).optional(),
  permissions: z.array(z.string()).optional(),
  fullName: z.string().trim().min(2).max(120).optional(),
});

// ONLY SUPER_ADMIN (DUACE) can alter roles, permissions, status, or delete accounts
export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSuperAdmin(req);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;

  // SECURITY: No user can alter their own role/status via user management endpoint
  if (id === auth.user.id) {
    return NextResponse.json(
      { error: "Você não pode alterar seu próprio nível de acesso ou bloquear a conta proprietária." },
      { status: 400 }
    );
  }

  try {
    const body = await req.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Parâmetros inválidos." }, { status: 400 });
    }

    const res = await mutateDb((db) => {
      const target = db.users.find((u) => u.id === id);
      if (!target) return { error: "Usuário não encontrado." as const, status: 404 };
      if (target.isOwner) {
        return { error: "A conta proprietária DUACE é protegida." as const, status: 403 };
      }

      const prevRole = target.role;
      const nextRole: UserRole = parsed.data.role ?? target.role;
      target.role = nextRole;

      if (parsed.data.permissions !== undefined) {
        target.permissions = sanitizePermissionsForRole(nextRole, parsed.data.permissions);
      } else if (parsed.data.role && parsed.data.role !== prevRole) {
        target.permissions = ROLE_META[nextRole].defaultPermissions;
      }

      if (parsed.data.status) {
        target.status = parsed.data.status;
        if (parsed.data.status === "BLOCKED") {
          // Immediately invalidate active sessions of blocked user
          db.sessions = db.sessions.filter((s) => s.userId !== target.id);
        }
      }

      if (parsed.data.fullName) {
        target.fullName = parsed.data.fullName;
      }

      target.updatedAt = new Date().toISOString();

      appendAudit(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: "USER_PERMISSIONS_UPDATED",
        entityType: "USER",
        entityId: target.id,
        details: `Usuário ${target.email} -> role=${target.role}, status=${target.status}, perms=[${target.permissions.join(", ")}]`,
        ip: getClientIp(req),
      });

      return { user: toPublicUser(target) };
    });

    if ("error" in res) {
      return NextResponse.json({ error: res.error }, { status: res.status });
    }

    return NextResponse.json({ ok: true, user: res.user });
  } catch {
    return NextResponse.json({ error: "Erro ao atualizar usuário." }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSuperAdmin(req);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (id === auth.user.id) {
    return NextResponse.json(
      { error: "Não é possível excluir a conta proprietária DUACE." },
      { status: 400 }
    );
  }

  const res = await mutateDb((db) => {
    const target = db.users.find((u) => u.id === id);
    if (!target) return { error: "Usuário não encontrado." as const, status: 404 };
    if (target.isOwner) {
      return { error: "A conta proprietária DUACE não pode ser excluída." as const, status: 403 };
    }

    db.users = db.users.filter((u) => u.id !== id);
    db.sessions = db.sessions.filter((s) => s.userId !== id);

    appendAudit(db, {
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      actorRole: auth.user.role,
      action: "USER_DELETED",
      entityType: "USER",
      entityId: id,
      details: `Conta ${target.email} (${target.role}) excluída pelo Super Administrador.`,
      ip: getClientIp(req),
    });

    return { ok: true as const };
  });

  if ("error" in res) {
    return NextResponse.json({ error: res.error }, { status: res.status });
  }

  return NextResponse.json({ ok: true });
}

