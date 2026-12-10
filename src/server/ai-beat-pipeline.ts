import fs from "node:fs/promises";
import path from "node:path";
import { analyzeAudioBufferLocal } from "@/server/audio-analyzer";
import {
  computeSmartPricing,
  generateBeatCopyBilingual,
  generateBeatNames,
} from "@/server/ai-beat-engine";
import { generateBeatCoverSet } from "@/server/ai-cover-generator";
import { generateAiContentPack } from "@/server/ai-content-manager";
import { selectBestHighlightWindow } from "@/server/ai-video-generator";
import { generateId } from "@/server/crypto";
import {
  appendAudit,
  DbAiBeatProject,
  DbAiBeatStep,
  mutateDb,
  readDb,
  WorkflowStepKey,
  WorkflowStepStatus,
} from "@/server/db";
import { STORE_BEATS_CATALOG } from "@/data/store";

export function buildInitialWorkflowSteps(now: string): DbAiBeatStep[] {
  return [
    { key: "UPLOAD", labelPt: "Upload Seguro (Master Privado)", status: "DONE", detail: "Arquivo salvo no storage privado.", updatedAt: now },
    { key: "AUDIO_ANALYSIS", labelPt: "Análise Musical DSP", status: "WAITING", detail: "Aguardando extração de BPM, tom e energia.", updatedAt: now },
    { key: "NAMING", labelPt: "Naming Engine (5+ Nomes)", status: "WAITING", detail: "Aguardando análise de atmosfera.", updatedAt: now },
    { key: "DESCRIPTIONS", labelPt: "Descrições Bilíngues & SEO", status: "WAITING", detail: "Aguardando nome selecionado.", updatedAt: now },
    { key: "PRICING", labelPt: "Precificação Inteligente", status: "WAITING", detail: "Aguardando regras comerciais DUACE.", updatedAt: now },
    { key: "COVER_ART", labelPt: "Capas 1:1, 16:9 & 9:16", status: "WAITING", detail: "Aguardando geração de identidade visual.", updatedAt: now },
    { key: "VIDEO_YOUTUBE", labelPt: "Visualizer YouTube 16:9", status: "WAITING", detail: "Pronto para renderização MP4 sob demanda.", updatedAt: now },
    { key: "VIDEO_REELS", labelPt: "Reels / Shorts 9:16", status: "WAITING", detail: "Pronto para renderização vertical sob demanda.", updatedAt: now },
    { key: "CONTENT_PACK", labelPt: "AI Content Manager (PT/EN)", status: "WAITING", detail: "Títulos, legendas, tags e hashtags.", updatedAt: now },
    { key: "STORE_DRAFT", labelPt: "Revisão & Aprovação", status: "WAITING", detail: "Aguardando conclusão das etapas anteriores.", updatedAt: now },
    { key: "PUBLISHED", labelPt: "Publicação na Loja", status: "WAITING", detail: "Publicação requer aprovação explícita do DUACE.", updatedAt: now },
  ];
}

function setStep(
  project: DbAiBeatProject,
  key: WorkflowStepKey,
  status: WorkflowStepStatus,
  detail: string
) {
  const step = project.steps.find((s) => s.key === key);
  if (step) {
    step.status = status;
    step.detail = detail;
    step.updatedAt = new Date().toISOString();
  }
}

/**
 * Executes (or resumes) the AI Beat Manager workflow pipeline for a project.
 * Skips steps already marked DONE so interrupted tasks resume cleanly without re-running completed work.
 */
export async function runOrResumeBeatPipeline(projectId: string): Promise<DbAiBeatProject | null> {
  const snapshot = await readDb();
  const initialProject = snapshot.aiBeatProjects.find((p) => p.id === projectId);
  if (!initialProject) return null;

  const existingTitles = [
    ...STORE_BEATS_CATALOG.map((b) => b.title),
    ...snapshot.products.map((p) => p.title),
    ...snapshot.aiBeatProjects.filter((p) => p.id !== projectId).map((p) => p.chosenTitle),
  ].filter(Boolean);

  // Check monthly AI cost budget before calling external LLM
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime();
  const monthSpend = snapshot.aiCostLogs
    .filter((l) => new Date(l.createdAt).getTime() >= monthStart)
    .reduce((acc, l) => acc + l.costUsd, 0);
  const budgetExceeded = monthSpend >= snapshot.aiSettings.monthlyBudgetUsd;

  try {
    // STEP 2: AUDIO ANALYSIS (Local DSP — $0.00, private master stays local)
    let analysis = initialProject.analysis;
    const analysisStep = initialProject.steps.find((s) => s.key === "AUDIO_ANALYSIS");
    if (!analysis || analysisStep?.status !== "DONE") {
      await mutateDb((db) => {
        const p = db.aiBeatProjects.find((x) => x.id === projectId);
        if (p) setStep(p, "AUDIO_ANALYSIS", "PROCESSING", "Executando DSP local (BPM, Tom, Energia, Waveform)...");
      });

      const fullPath = path.join(process.cwd(), "data", "private-uploads", initialProject.privateMasterKey);
      const buf = await fs.readFile(fullPath);
      analysis = analyzeAudioBufferLocal(buf, initialProject.originalFileName);

      await mutateDb((db) => {
        const p = db.aiBeatProjects.find((x) => x.id === projectId);
        if (!p || !analysis) return;
        p.analysis = analysis;
        p.selectedBpm = analysis.bpm;
        p.selectedKey = `${analysis.musicalKey} ${analysis.scale}`;
        p.selectedCategory = analysis.probableGenre;
        const lowConf = analysis.bpmConfidence < 0.65 || analysis.keyConfidence < 0.6;
        setStep(
          p,
          "AUDIO_ANALYSIS",
          "DONE",
          `${analysis.bpm} BPM (${Math.round(analysis.bpmConfidence * 100)}%) • ${analysis.musicalKey} ${analysis.scale} (${Math.round(analysis.keyConfidence * 100)}%) • ${analysis.probableGenre}${lowConf ? " — revisar estimativas" : ""}`
        );
        db.aiCostLogs.unshift({
          id: generateId("aic"),
          projectId,
          beatTitle: p.chosenTitle || p.originalFileName,
          category: "AUDIO_ANALYSIS",
          provider: "LOCAL_DSP_NODE",
          costUsd: 0,
          createdAt: new Date().toISOString(),
        });
      });
    }

    if (!analysis) throw new Error("Análise de áudio não disponível.");

    // STEP 3: NAMING ENGINE
    const currentAfterAnalysis = (await readDb()).aiBeatProjects.find((p) => p.id === projectId)!;
    let chosenTitle = currentAfterAnalysis.chosenTitle;
    const namingStep = currentAfterAnalysis.steps.find((s) => s.key === "NAMING");

    if (!namingStep || namingStep.status !== "DONE" || currentAfterAnalysis.nameSuggestions.length < 5) {
      await mutateDb((db) => {
        const p = db.aiBeatProjects.find((x) => x.id === projectId);
        if (p) setStep(p, "NAMING", "PROCESSING", "Gerando 5+ nomes originais verificados contra duplicidade...");
      });

      const namingRes = await generateBeatNames({
        analysis,
        existingTitles,
        providerPreference: budgetExceeded ? "LOCAL_ONLY" : snapshot.aiSettings.preferredLlmProvider,
        allowExternalLlmMetadata: !budgetExceeded && snapshot.aiSettings.allowExternalLlmMetadata,
      });

      chosenTitle = chosenTitle || namingRes.suggestions[0];

      await mutateDb((db) => {
        const p = db.aiBeatProjects.find((x) => x.id === projectId);
        if (!p) return;
        p.nameSuggestions = namingRes.suggestions;
        p.namingProvider = namingRes.provider;
        if (!p.chosenTitle) p.chosenTitle = namingRes.suggestions[0];
        p.totalCostUsd = Math.round((p.totalCostUsd + namingRes.estimatedCostUsd) * 10000) / 10000;
        setStep(
          p,
          "NAMING",
          "DONE",
          `${namingRes.suggestions.length} nomes originais gerados via ${namingRes.provider} (sem duplicidade).`
        );
        db.aiCostLogs.unshift({
          id: generateId("aic"),
          projectId,
          beatTitle: p.chosenTitle,
          category: "NAMING",
          provider: namingRes.provider,
          costUsd: namingRes.estimatedCostUsd,
          createdAt: new Date().toISOString(),
        });
      });
    }

    // STEP 4: BILINGUAL DESCRIPTIONS & SEO
    const afterNaming = (await readDb()).aiBeatProjects.find((p) => p.id === projectId)!;
    const descStep = afterNaming.steps.find((s) => s.key === "DESCRIPTIONS");
    if (!afterNaming.copy || descStep?.status !== "DONE") {
      const copy = generateBeatCopyBilingual(afterNaming.chosenTitle || chosenTitle, analysis);
      await mutateDb((db) => {
        const p = db.aiBeatProjects.find((x) => x.id === projectId);
        if (!p) return;
        p.copy = copy;
        setStep(p, "DESCRIPTIONS", "DONE", `Descrições comercial/artística PT & EN + ${copy.tags.length} tags SEO geradas.`);
        db.aiCostLogs.unshift({
          id: generateId("aic"),
          projectId,
          beatTitle: p.chosenTitle,
          category: "COPY",
          provider: copy.provider,
          costUsd: copy.estimatedCostUsd,
          createdAt: new Date().toISOString(),
        });
      });
    }

    // STEP 5: SMART PRICING (Anchored to DUACE's configured licenseTiers + aiSettings.pricingRules)
    const afterCopy = (await readDb()).aiBeatProjects.find((p) => p.id === projectId)!;
    const priceStep = afterCopy.steps.find((s) => s.key === "PRICING");
    if (!afterCopy.pricing.length || priceStep?.status !== "DONE") {
      const pricing = computeSmartPricing({
        analysis,
        baseTiers: snapshot.licenseTiers,
        rules: snapshot.aiSettings.pricingRules,
      });

      await mutateDb((db) => {
        const p = db.aiBeatProjects.find((x) => x.id === projectId);
        if (!p) return;
        p.pricing = pricing;
        const basic = pricing.find((x) => x.tierCode === "BASIC");
        const excl = pricing.find((x) => x.tierCode === "EXCLUSIVE");
        setStep(
          p,
          "PRICING",
          "DONE",
          `Sugestões calculadas pelas regras DUACE: Basic R$ ${basic?.recommendedBrl ?? 149} até Exclusive R$ ${excl?.recommendedBrl ?? 2490}.`
        );
      });
    }

    // STEP 6: AUTOMATIC COVER ART SET (1:1 Store, 16:9 YouTube, 9:16 Reels) + CONTENT PACK
    const afterPricing = (await readDb()).aiBeatProjects.find((p) => p.id === projectId)!;
    const coverStep = afterPricing.steps.find((s) => s.key === "COVER_ART");
    if (!afterPricing.coverSet || coverStep?.status !== "DONE") {
      const coverSet = await generateBeatCoverSet({
        projectId,
        title: afterPricing.chosenTitle || chosenTitle,
        analysis,
        style: "OBSIDIAN_SIGNAL",
        preferExternalImageAi: false, // Local studio art $0.00 automatically; external AI via explicit button
      });
      const highlight = selectBestHighlightWindow(analysis, 15);
      const contentPack = generateAiContentPack({
        title: afterPricing.chosenTitle || chosenTitle,
        analysis,
        thumbnailUrl: coverSet.landscapeUrl,
      });

      await mutateDb((db) => {
        const p = db.aiBeatProjects.find((x) => x.id === projectId);
        if (!p) return;
        p.coverSet = coverSet;
        p.coverUrl = coverSet.squareUrl;
        p.highlightWindow = highlight;
        p.contentPack = contentPack;
        setStep(
          p,
          "COVER_ART",
          "DONE",
          `Capas 1:1, 16:9 e 9:16 geradas (${coverSet.provider}).`
        );
        setStep(
          p,
          "CONTENT_PACK",
          "DONE",
          `Pacote YouTube + Instagram Reels PT/EN gerado (${contentPack.youtubeTags.length} tags, ${contentPack.hashtagsPt.length} hashtags).`
        );
        db.aiCostLogs.unshift({
          id: generateId("aic"),
          projectId,
          beatTitle: p.chosenTitle || p.originalFileName,
          category: "IMAGE_COVER",
          provider: coverSet.provider,
          costUsd: coverSet.estimatedCostUsd,
          createdAt: new Date().toISOString(),
        });
      });
    }

    // STEP 7: STORE DRAFT READY FOR REVIEW (Never auto-publishes without DUACE approval!)
    const finalProject = await mutateDb((db) => {
      const p = db.aiBeatProjects.find((x) => x.id === projectId);
      if (!p) return null;
      p.lastError = null;
      if (!p.publishedProductId) {
        p.overallStatus = "NEEDS_REVIEW";
        setStep(
          p,
          "STORE_DRAFT",
          "NEEDS_REVIEW",
          "Rascunho montado com nome, descrições PT/EN, preços e tags. Revise e aprove para publicar na loja."
        );
      }
      p.updatedAt = new Date().toISOString();
      appendAudit(db, {
        actorId: p.createdById,
        actorEmail: "system@duace.com.br",
        actorRole: "SUPER_ADMIN",
        action: "AI_BEAT_PIPELINE_READY",
        entityType: "AI_BEAT_PROJECT",
        entityId: p.id,
        details: `Pipeline concluído para "${p.chosenTitle}" (${p.selectedBpm} BPM, ${p.selectedKey}). Aguardando aprovação do DUACE.`,
        ip: "pipeline",
      });
      return p;
    });

    return finalProject;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro inesperado no pipeline de áudio.";
    return await mutateDb((db) => {
      const p = db.aiBeatProjects.find((x) => x.id === projectId);
      if (!p) return null;
      p.overallStatus = "ERROR";
      p.lastError = message;
      const activeStep = p.steps.find((s) => s.status === "PROCESSING") || p.steps.find((s) => s.status === "WAITING");
      if (activeStep) {
        setStep(p, activeStep.key, "ERROR", message);
      }
      p.updatedAt = new Date().toISOString();
      return p;
    });
  }
}

