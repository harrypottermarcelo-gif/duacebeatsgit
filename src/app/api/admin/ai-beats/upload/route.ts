import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { getClientIp, requireUserPermission } from "@/server/auth";
import { generateId } from "@/server/crypto";
import { appendAudit, DbAiBeatProject, mutateDb } from "@/server/db";
import {
  buildInitialWorkflowSteps,
  runOrResumeBeatPipeline,
} from "@/server/ai-beat-pipeline";
import { CURATED_PHOTOS } from "@/data/duace";

export const runtime = "nodejs";

const MAX_BEAT_SIZE_BYTES = 120 * 1024 * 1024; // 120 MB per WAV/MP3 master

// STRICTLY requires `marketplace.manage` (exclusive SUPER_ADMIN DUACE unless granted)
export async function POST(req: NextRequest) {
  const auth = await requireUserPermission(req, "marketplace.manage");
  if (!auth.ok) return auth.response;

  try {
    const formData = await req.formData();
    const rawAudioKind = String(formData.get("audioKind") || "INSTRUMENTAL").toUpperCase();
    const audioKind: "INSTRUMENTAL" | "TRILHA" | "JINGLE" =
      rawAudioKind === "TRILHA" || rawAudioKind === "JINGLE" ? rawAudioKind : "INSTRUMENTAL";
    const rawFiles = [
      ...formData.getAll("files"),
      ...formData.getAll("file"),
    ].filter((f): f is File => f instanceof File && f.size > 0);

    if (rawFiles.length === 0) {
      return NextResponse.json(
        { error: "Envie ao menos um arquivo .WAV ou .MP3." },
        { status: 400 }
      );
    }

    if (rawFiles.length > 10) {
      return NextResponse.json(
        { error: "Limite de até 10 beats por lote." },
        { status: 400 }
      );
    }

    const aiDir = path.join(process.cwd(), "data", "private-uploads", "ai-beats");
    await fs.mkdir(aiDir, { recursive: true });

    const createdProjects: DbAiBeatProject[] = [];
    const errors: { fileName: string; error: string }[] = [];

    for (const file of rawFiles) {
      const ext = path.extname(file.name).toLowerCase();
      if (ext !== ".wav" && ext !== ".mp3") {
        errors.push({ fileName: file.name, error: "Formato não suportado. Use apenas WAV ou MP3." });
        continue;
      }
      if (file.size > MAX_BEAT_SIZE_BYTES) {
        errors.push({ fileName: file.name, error: "Arquivo excede o limite de 120 MB." });
        continue;
      }

      const projectId = generateId("aib");
      const safeFileKey = `${projectId}${ext}`;
      const bytes = Buffer.from(await file.arrayBuffer());
      await fs.writeFile(path.join(aiDir, safeFileKey), bytes);

      const now = new Date().toISOString();
      const format = ext === ".wav" ? ("WAV" as const) : ("MP3" as const);

      const draft = await mutateDb((db) => {
        const project: DbAiBeatProject = {
          id: projectId,
          originalFileName: file.name.slice(0, 160),
          fileSizeBytes: file.size,
          fileFormat: format,
          privateMasterKey: `ai-beats/${safeFileKey}`,
          watermarkPreviewEnabled: db.aiSettings.watermarkPreviewDefault,
          chosenTitle: "",
          nameSuggestions: [],
          namingProvider: "LOCAL_CONCEPTUAL",
          analysis: null,
          copy: null,
          pricing: [],
          selectedCategory: "Trap",
          audioKind,
          selectedBpm: null,
          selectedKey: null,
          coverUrl: CURATED_PHOTOS.heroLedMono,
          publishedProductId: null,
          overallStatus: "PROCESSING",
          steps: buildInitialWorkflowSteps(now),
          totalCostUsd: 0,
          lastError: null,
          createdById: auth.user.id,
          createdAt: now,
          updatedAt: now,
        };
        db.aiBeatProjects.unshift(project);
        appendAudit(db, {
          actorId: auth.user.id,
          actorEmail: auth.user.email,
          actorRole: auth.user.role,
          action: "AI_BEAT_UPLOADED",
          entityType: "AI_BEAT_PROJECT",
          entityId: projectId,
          details: `Master privado "${file.name}" (${format}, ${(file.size / 1024 / 1024).toFixed(2)} MB) enviado ao AI Beat Manager.`,
          ip: getClientIp(req),
        });
        return project;
      });

      // Execute automatic workflow pipeline (DSP Analysis -> Naming -> Bilingual Copy -> Smart Pricing -> Review Draft)
      const processed = await runOrResumeBeatPipeline(draft.id);
      if (processed) createdProjects.push(processed);
    }

    if (createdProjects.length === 0) {
      return NextResponse.json(
        { error: errors[0]?.error || "Nenhum arquivo válido processado.", errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { ok: true, projects: createdProjects, errors },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Erro ao processar upload de beats." }, { status: 500 });
  }
}

