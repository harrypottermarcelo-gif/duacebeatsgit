import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getClientIp, requireUserPermission } from "@/server/auth";
import { generateId } from "@/server/crypto";
import { appendAudit, mutateDb, readDb } from "@/server/db";
import {
  generateBeatCopyBilingual,
  generateBeatNames,
} from "@/server/ai-beat-engine";
import { runOrResumeBeatPipeline } from "@/server/ai-beat-pipeline";
import { STORE_BEATS_CATALOG } from "@/data/store";

const actionSchema = z.object({
  action: z.enum(["REGENERATE_NAMES", "RESUME_PIPELINE", "APPROVE_AND_PUBLISH"]),
});

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireUserPermission(req, "marketplace.manage");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
  }

  const { action } = parsed.data;

  // 1. RESUME INTERRUPTED PIPELINE
  if (action === "RESUME_PIPELINE") {
    const resumed = await runOrResumeBeatPipeline(id);
    if (!resumed) return NextResponse.json({ error: "Projeto não encontrado." }, { status: 404 });
    return NextResponse.json({ ok: true, project: resumed });
  }

  // 2. REGENERATE 5 NEW NON-DUPLICATE BEAT NAMES
  if (action === "REGENERATE_NAMES") {
    const db = await readDb();
    const project = db.aiBeatProjects.find((p) => p.id === id);
    if (!project || !project.analysis) {
      return NextResponse.json({ error: "Projeto ou análise não encontrada." }, { status: 404 });
    }

    const existingTitles = [
      ...STORE_BEATS_CATALOG.map((b) => b.title),
      ...db.products.map((p) => p.title),
      ...db.aiBeatProjects.map((p) => p.chosenTitle),
    ].filter(Boolean);

    const namingRes = await generateBeatNames({
      analysis: project.analysis,
      existingTitles,
      excludeNames: project.nameSuggestions,
      providerPreference: db.aiSettings.preferredLlmProvider,
      allowExternalLlmMetadata: db.aiSettings.allowExternalLlmMetadata,
    });

    const updated = await mutateDb((d) => {
      const p = d.aiBeatProjects.find((x) => x.id === id);
      if (!p) return null;
      p.nameSuggestions = namingRes.suggestions;
      p.namingProvider = namingRes.provider;
      p.totalCostUsd = Math.round((p.totalCostUsd + namingRes.estimatedCostUsd) * 10000) / 10000;
      if (p.analysis && p.chosenTitle) {
        p.copy = generateBeatCopyBilingual(p.chosenTitle, p.analysis);
      }
      p.updatedAt = new Date().toISOString();
      d.aiCostLogs.unshift({
        id: generateId("aic"),
        projectId: id,
        beatTitle: p.chosenTitle || p.originalFileName,
        category: "NAMING",
        provider: namingRes.provider,
        costUsd: namingRes.estimatedCostUsd,
        createdAt: new Date().toISOString(),
      });
      return p;
    });

    return NextResponse.json({ ok: true, project: updated });
  }

  // 3. APPROVE & PUBLISH BEAT TO MARKETPLACE STORE
  const publishRes = await mutateDb((db) => {
    const p = db.aiBeatProjects.find((x) => x.id === id);
    if (!p) return { error: "Projeto não encontrado." as const, status: 404 };
    if (!p.chosenTitle || p.chosenTitle.trim().length < 2) {
      return { error: "Escolha um nome para o beat antes de publicar." as const, status: 400 };
    }

    const normChosen = p.chosenTitle.trim().toLowerCase();
    const dupProduct = db.products.find(
      (pr) => pr.id !== p.publishedProductId && pr.title.trim().toLowerCase() === normChosen
    );
    if (dupProduct) {
      return { error: `Já existe um produto publicado com o nome "${p.chosenTitle}". Escolha outro nome.` as const, status: 409 };
    }

    const basicPrice = p.pricing.find((pr) => pr.tierCode === "BASIC");
    const priceBrl = basicPrice?.recommendedBrl ?? 149;
    const priceUsd = basicPrice?.recommendedUsd ?? 35;
    const now = new Date().toISOString();

    let product = p.publishedProductId
      ? db.products.find((pr) => pr.id === p.publishedProductId)
      : undefined;

    const resolvedAudioKind =
      p.audioKind === "TRILHA" || p.audioKind === "JINGLE" ? p.audioKind : "INSTRUMENTAL";
    const audioKindLabel =
      resolvedAudioKind === "TRILHA"
        ? "Trilha Sonora"
        : resolvedAudioKind === "JINGLE"
          ? "Jingle Comercial"
          : "Instrumental";

    if (!product) {
      const baseSlug = slugify(p.chosenTitle) || "beat";
      let slug = baseSlug;
      let n = 2;
      while (db.products.some((pr) => pr.slug === slug)) slug = `${baseSlug}-${n++}`;

      const mergedTags = Array.from(
        new Set([...(p.copy?.tags || []), audioKindLabel])
      );

      product = {
        id: generateId("prd"),
        slug,
        type: resolvedAudioKind,
        title: p.chosenTitle.trim(),
        category: p.selectedCategory || p.analysis?.probableGenre || "Trap",
        tags: mergedTags,
        descriptionPt: p.copy?.commercialDescPt || `${audioKindLabel} produzido por DUACE (${p.selectedBpm} BPM).`,
        descriptionEn: p.copy?.commercialDescEn || `${audioKindLabel} produced by DUACE (${p.selectedBpm} BPM).`,
        priceBrl,
        priceUsd,
        promoPriceBrl: null,
        promoPriceUsd: null,
        bpm: p.selectedBpm ?? p.analysis?.bpm ?? null,
        musicalKey: p.selectedKey ?? (p.analysis ? `${p.analysis.musicalKey} ${p.analysis.scale}` : null),
        coverUrl: p.coverUrl,
        privateFileKey: p.privateMasterKey,
        licenseSummary:
          resolvedAudioKind === "JINGLE"
            ? "Licença Comercial / Exclusiva de Jingle"
            : resolvedAudioKind === "TRILHA"
              ? "Licença Sync / Trilha Audiovisual"
              : "Basic / Premium / Unlimited / Exclusive",
        published: true,
        featured: false,
        salesCount: 0,
        createdById: auth.user.id,
        createdAt: now,
        updatedAt: now,
      };
      db.products.unshift(product);
      p.publishedProductId = product.id;
    } else {
      product.type = resolvedAudioKind;
      product.title = p.chosenTitle.trim();
      product.category = p.selectedCategory;
      product.priceBrl = priceBrl;
      product.priceUsd = priceUsd;
      product.bpm = p.selectedBpm;
      product.musicalKey = p.selectedKey;
      product.descriptionPt = p.copy?.commercialDescPt || product.descriptionPt;
      product.descriptionEn = p.copy?.commercialDescEn || product.descriptionEn;
      product.tags = Array.from(new Set([...(p.copy?.tags || product.tags), audioKindLabel]));
      product.published = true;
      product.updatedAt = now;
    }

    p.overallStatus = "PUBLISHED";
    const draftStep = p.steps.find((s) => s.key === "STORE_DRAFT");
    if (draftStep) {
      draftStep.status = "DONE";
      draftStep.detail = "Aprovado pelo Super Administrador DUACE.";
      draftStep.updatedAt = now;
    }
    const pubStep = p.steps.find((s) => s.key === "PUBLISHED");
    if (pubStep) {
      pubStep.status = "DONE";
      pubStep.detail = `Publicado no Marketplace (ID: ${product.id}) com master privado protegido.`;
      pubStep.updatedAt = now;
    }
    p.updatedAt = now;

    appendAudit(db, {
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      actorRole: auth.user.role,
      action: "AI_BEAT_PUBLISHED_TO_STORE",
      entityType: "PRODUCT",
      entityId: product.id,
      details: `${audioKindLabel} "${product.title}" (${product.bpm} BPM, ${product.musicalKey}) aprovado no FastBeatPublishing e publicado na loja.`,
      ip: getClientIp(req),
    });

    return { ok: true as const, project: p, product };
  });

  if ("error" in publishRes) {
    return NextResponse.json({ error: publishRes.error }, { status: publishRes.status });
  }
  return NextResponse.json(publishRes);
}

