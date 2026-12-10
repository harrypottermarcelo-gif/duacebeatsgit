import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getClientIp, requireSuperAdmin, requireUserPermission } from "@/server/auth";
import { generateId, hashPassword } from "@/server/crypto";
import { appendAudit, mutateDb, readDb, toPublicUser } from "@/server/db";
import { ROLE_META, sanitizePermissionsForRole, UserRole } from "@/server/rbac";

const createUserSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  password: z.string().min(8).max(100),
  role: z.enum(["ADMIN", "SALES_MARKETING", "CLIENT"]),
  permissions: z.array(z.string()).optional(),
  artistName: z.string().trim().max(80).optional().default(""),
});

export async function GET(req: NextRequest) {
  const auth = await requireUserPermission(req, ["users.view", "users.manage"]);
  if (!auth.ok) return auth.response;

  const db = await readDb();
  const q = (req.nextUrl.searchParams.get("q") || "").trim().toLowerCase();
  const roleFilter = req.nextUrl.searchParams.get("role") || "ALL";
  const statusFilter = req.nextUrl.searchParams.get("status") || "ALL";

  const users = db.users
    .filter((u) => {
      if (roleFilter !== "ALL" && u.role !== roleFilter) return false;
      if (statusFilter !== "ALL" && u.status !== statusFilter) return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.username || "").toLowerCase().includes(q) ||
        u.artistName.toLowerCase().includes(q)
      );
    })
    .map(toPublicUser);

  return NextResponse.json({ users });
}

// Creating administrative accounts is STRICTLY SUPER_ADMIN (DUACE) only
export async function POST(req: NextRequest) {
  const auth = await requireSuperAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos para criação de usuário.", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const emailLower = parsed.data.email.toLowerCase();
    const role: UserRole = parsed.data.role;
    const perms =
      parsed.data.permissions !== undefined
        ? sanitizePermissionsForRole(role, parsed.data.permissions)
        : ROLE_META[role].defaultPermissions;

    const now = new Date().toISOString();
    const outcome = await mutateDb((db) => {
      if (db.users.some((u) => u.email.toLowerCase() === emailLower)) {
        return { error: "Já existe um usuário com este e-mail." as const };
      }

      const created = {
        id: generateId("usr"),
        username: null,
        email: emailLower,
        passwordHash: hashPassword(parsed.data.password),
        role,
        status: "ACTIVE" as const,
        permissions: perms,
        fullName: parsed.data.fullName,
        artistName: parsed.data.artistName,
        phone: "",
        avatarUrl: null,
        isOwner: false,
        createdAt: now,
        updatedAt: now,
      };

      db.users.push(created);
      appendAudit(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: "ADMIN_USER_CREATED",
        entityType: "USER",
        entityId: created.id,
        details: `Criado usuário ${created.email} com nível ${role} e permissões [${perms.join(", ")}].`,
        ip: getClientIp(req),
      });

      return { user: toPublicUser(created) };
    });

    if ("error" in outcome) {
      return NextResponse.json({ error: outcome.error }, { status: 409 });
    }

    return NextResponse.json({ ok: true, user: outcome.user }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Erro ao criar usuário." }, { status: 500 });
  }
}

