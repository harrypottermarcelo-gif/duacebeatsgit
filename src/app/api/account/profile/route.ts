import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getClientIp, requireAuthenticatedUser } from "@/server/auth";
import { appendAudit, mutateDb, toPublicUser } from "@/server/db";

const optionalUrl = z
  .string()
  .trim()
  .max(240)
  .refine(
    (v) => v === "" || /^https?:\/\//i.test(v) || v.startsWith("@"),
    "Informe uma URL válida (https://...) ou @usuario."
  )
  .optional()
  .default("");

const profileSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  artistName: z.string().trim().max(80).optional().default(""),
  phone: z.string().trim().max(40).optional().default(""),
  email: z.string().trim().email("E-mail inválido.").max(180),
  avatarUrl: z
    .string()
    .trim()
    .max(300)
    .refine(
      (v) => v === "" || v.startsWith("/") || /^https?:\/\//i.test(v),
      "URL de avatar inválida."
    )
    .nullable()
    .optional(),
  address: z.string().trim().max(200).optional(),
  city: z.string().trim().max(100).optional(),
  country: z.string().trim().max(80).optional(),
  bio: z.string().trim().max(500).optional(),
  socialLinks: z
    .object({
      instagram: optionalUrl,
      youtube: optionalUrl,
      spotify: optionalUrl,
      appleMusic: optionalUrl,
      tiktok: optionalUrl,
      website: optionalUrl,
    })
    .optional(),
});

export async function PATCH(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    // SECURITY: strictly allowlisted profile fields — role, permissions, status, isOwner are NEVER writable here!
    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Verifique os campos do perfil.", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const nextEmail = parsed.data.email.toLowerCase();

    const result = await mutateDb((db) => {
      const target = db.users.find((u) => u.id === auth.user.id);
      if (!target) return { error: "Usuário não encontrado." as const, status: 404 };

      if (
        nextEmail !== target.email.toLowerCase() &&
        db.users.some((u) => u.id !== target.id && u.email.toLowerCase() === nextEmail)
      ) {
        return { error: "Este e-mail já está em uso por outra conta." as const, status: 409 };
      }

      target.fullName = parsed.data.fullName;
      target.artistName = parsed.data.artistName;
      target.phone = parsed.data.phone;
      target.email = nextEmail;
      if (parsed.data.avatarUrl !== undefined) {
        target.avatarUrl = parsed.data.avatarUrl || null;
      }
      if (parsed.data.address !== undefined) target.address = parsed.data.address;
      if (parsed.data.city !== undefined) target.city = parsed.data.city;
      if (parsed.data.country !== undefined) target.country = parsed.data.country;
      if (parsed.data.bio !== undefined) target.bio = parsed.data.bio;
      if (parsed.data.socialLinks !== undefined) {
        target.socialLinks = {
          ...(target.socialLinks || {}),
          ...parsed.data.socialLinks,
        };
      }
      target.updatedAt = new Date().toISOString();

      appendAudit(db, {
        actorId: target.id,
        actorEmail: target.email,
        actorRole: target.role,
        action: "PROFILE_UPDATED",
        entityType: "USER",
        entityId: target.id,
        details: "Dados de perfil, endereço e redes sociais atualizados pelo próprio titular.",
        ip: getClientIp(req),
      });

      return { user: toPublicUser(target) };
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ ok: true, user: result.user });
  } catch {
    return NextResponse.json({ error: "Erro ao atualizar perfil." }, { status: 500 });
  }
}
