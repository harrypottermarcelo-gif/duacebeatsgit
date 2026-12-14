import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getClientIp, requireAuthenticatedUser } from "@/server/auth";
import { appendAudit, mutateDb, toPublicUser } from "@/server/db";

export const runtime = "nodejs";

const ALLOWED_EXT = new Set([".png", ".jpg", ".jpeg", ".webp"]);
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Selecione uma imagem válida." }, { status: 400 });
    }
    if (file.size === 0 || file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "A imagem deve ter no máximo 5 MB." },
        { status: 400 }
      );
    }

    const ext = path.extname(file.name || "").toLowerCase();
    if (!ALLOWED_EXT.has(ext)) {
      return NextResponse.json(
        { error: "Formato não suportado. Envie PNG, JPG ou WEBP." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const safeName = `avatar-${auth.user.id.replace(/[^a-zA-Z0-9_-]/g, "")}-${crypto
      .randomBytes(4)
      .toString("hex")}${ext}`;
    const targetDir = path.join(process.cwd(), "public", "uploads", "avatars");
    await fs.mkdir(targetDir, { recursive: true });
    await fs.writeFile(path.join(targetDir, safeName), buffer);

    const avatarUrl = `/uploads/avatars/${safeName}`;

    const updatedUser = await mutateDb((db) => {
      const target = db.users.find((u) => u.id === auth.user.id);
      if (!target) return null;
      target.avatarUrl = avatarUrl;
      target.updatedAt = new Date().toISOString();
      appendAudit(db, {
        actorId: target.id,
        actorEmail: target.email,
        actorRole: target.role,
        action: "AVATAR_UPDATED",
        entityType: "USER",
        entityId: target.id,
        details: "Foto de perfil atualizada pelo titular da conta.",
        ip: getClientIp(req),
      });
      return toPublicUser(target);
    });

    if (!updatedUser) {
      return NextResponse.json({ error: "Usuário não encontrado." }, { status: 404 });
    }

    return NextResponse.json({ ok: true, avatarUrl, user: updatedUser });
  } catch {
    return NextResponse.json({ error: "Erro ao enviar foto de perfil." }, { status: 500 });
  }
}

