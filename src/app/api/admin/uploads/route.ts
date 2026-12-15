import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { getClientIp, requireUserPermission } from "@/server/auth";
import { appendAudit, mutateDb } from "@/server/db";

export const runtime = "nodejs";

const ALLOWED_COVER_EXT = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const ALLOWED_SOCIAL_VIDEO_EXT = new Set([".mp4", ".mov", ".webm"]);
const ALLOWED_DIGITAL_EXT = new Set([
  ".wav",
  ".mp3",
  ".zip",
  ".rar",
  ".7z",
  ".flp",
  ".fst",
  ".fxp",
  ".aupreset",
  ".vst3",
  ".component",
  ".pkg",
  ".exe",
  ".dmg",
  ".pdf",
  ".epub",
  ".mp4",
  ".mov",
]);

export async function POST(req: NextRequest) {
  const auth = await requireUserPermission(req, "marketplace.manage");
  if (!auth.ok) return auth.response;

  try {
    const formData = await req.formData();
    const kind = String(formData.get("kind") || "digital"); // "cover" | "social-video" | "digital"
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Nenhum arquivo enviado." }, { status: 400 });
    }

    const ext = path.extname(file.name).toLowerCase();
    const maxBytes = kind === "cover" ? 10 * 1024 * 1024 : 150 * 1024 * 1024;
    if (file.size > maxBytes) {
      return NextResponse.json({ error: "Arquivo excede o limite permitido." }, { status: 413 });
    }

    if (kind === "cover" && !ALLOWED_COVER_EXT.has(ext)) {
      return NextResponse.json(
        { error: "Formato de capa inválido. Use JPG, PNG ou WebP." },
        { status: 400 }
      );
    }

    if (kind === "social-video" && !ALLOWED_SOCIAL_VIDEO_EXT.has(ext)) {
      return NextResponse.json(
        { error: "Formato de vídeo inválido. Use MP4, MOV ou WebM." },
        { status: 400 }
      );
    }

    if (kind !== "cover" && kind !== "social-video" && !ALLOWED_DIGITAL_EXT.has(ext)) {
      return NextResponse.json(
        { error: "Formato digital não suportado. Use WAV, MP3, ZIP, RAR, PDF, EPUB, MP4, FXP, VST3, DMG ou EXE." },
        { status: 400 }
      );
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const safeBase = path
      .basename(file.name, ext)
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .slice(0, 48);
    const uniqueName = `${safeBase || "asset"}-${crypto.randomBytes(4).toString("hex")}${ext}`;

    if (kind === "cover") {
      const dir = path.join(process.cwd(), "public", "uploads", "covers");
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(path.join(dir, uniqueName), bytes);
      const publicUrl = `/uploads/covers/${uniqueName}`;

      await mutateDb((db) => {
        appendAudit(db, {
          actorId: auth.user.id,
          actorEmail: auth.user.email,
          actorRole: auth.user.role,
          action: "COVER_UPLOADED",
          entityType: "UPLOAD",
          entityId: uniqueName,
          details: `Capa pública enviada (${(file.size / 1024).toFixed(1)} KB).`,
          ip: getClientIp(req),
        });
      });

      return NextResponse.json({ ok: true, kind: "cover", url: publicUrl, size: file.size }, { status: 201 });
    }

    if (kind === "social-video") {
      const dir = path.join(process.cwd(), "public", "uploads", "social");
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(path.join(dir, uniqueName), bytes);
      const publicUrl = `/uploads/social/${uniqueName}`;

      await mutateDb((db) => {
        appendAudit(db, {
          actorId: auth.user.id,
          actorEmail: auth.user.email,
          actorRole: auth.user.role,
          action: "SOCIAL_VIDEO_UPLOADED",
          entityType: "UPLOAD",
          entityId: uniqueName,
          details: `Vídeo de conteúdo social enviado (${(file.size / 1024 / 1024).toFixed(2)} MB).`,
          ip: getClientIp(req),
        });
      });

      return NextResponse.json({ ok: true, kind: "social-video", url: publicUrl, size: file.size }, { status: 201 });
    }

    // PRIVATE DIGITAL FILE (Outside public/ — protected by /api/downloads/[productId])
    const privDir = path.join(process.cwd(), "data", "private-uploads");
    await fs.mkdir(privDir, { recursive: true });
    await fs.writeFile(path.join(privDir, uniqueName), bytes);

    await mutateDb((db) => {
      appendAudit(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: "PRIVATE_ASSET_UPLOADED",
        entityType: "UPLOAD",
        entityId: uniqueName,
        details: `Arquivo digital privado salvo (${(file.size / 1024).toFixed(1)} KB).`,
        ip: getClientIp(req),
      });
    });

    return NextResponse.json(
      { ok: true, kind: "digital", privateFileKey: uniqueName, size: file.size },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Erro ao processar upload." }, { status: 500 });
  }
}

