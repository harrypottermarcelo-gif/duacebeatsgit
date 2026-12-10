import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateId, hashPassword } from "@/server/crypto";
import { appendAudit, mutateDb, toPublicUser } from "@/server/db";
import { attachSessionCookie, createUserSession, getClientIp } from "@/server/auth";
import { getDashboardPathForRole } from "@/server/rbac";

const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Informe seu nome completo.").max(120),
  email: z.string().trim().email("E-mail inválido.").max(180),
  password: z
    .string()
    .min(8, "A senha deve ter no mínimo 8 caracteres.")
    .max(100),
  artistName: z.string().trim().max(80).optional().default(""),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    // SECURITY: parse strictly allowlisted fields ONLY — any role/permissions/isOwner sent by browser is ignored!
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Verifique os dados informados.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const emailNormalized = parsed.data.email.toLowerCase();
    const now = new Date().toISOString();
    const ip = getClientIp(req);

    const created = await mutateDb((db) => {
      if (db.users.some((u) => u.email.toLowerCase() === emailNormalized)) {
        return { error: "Já existe uma conta cadastrada com este e-mail." as const };
      }

      const newUser = {
        id: generateId("usr"),
        username: null,
        email: emailNormalized,
        passwordHash: hashPassword(parsed.data.password),
        // SECURITY INVARIANT: Every self-registered account is strictly CLIENT with zero admin permissions
        role: "CLIENT" as const,
        status: "ACTIVE" as const,
        permissions: [],
        fullName: parsed.data.fullName,
        artistName: parsed.data.artistName,
        phone: "",
        avatarUrl: null,
        isOwner: false,
        createdAt: now,
        updatedAt: now,
      };

      db.users.push(newUser);
      appendAudit(db, {
        actorId: newUser.id,
        actorEmail: newUser.email,
        actorRole: "CLIENT",
        action: "USER_REGISTERED",
        entityType: "USER",
        entityId: newUser.id,
        details: "Novo cadastro público criado automaticamente como CLIENT.",
        ip,
      });

      return { user: newUser };
    });

    if ("error" in created) {
      return NextResponse.json({ error: created.error }, { status: 409 });
    }

    const session = await createUserSession(created.user.id, req);
    const res = NextResponse.json(
      {
        ok: true,
        user: toPublicUser(created.user),
        redirectTo: getDashboardPathForRole(created.user.role),
      },
      { status: 201 }
    );
    attachSessionCookie(res, session.rawToken, session.expiresAt);
    return res;
  } catch {
    return NextResponse.json({ error: "Erro ao processar cadastro." }, { status: 500 });
  }
}

