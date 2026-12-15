"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FolderClock,
  Loader2,
  Music2,
  Rocket,
  Save,
  Sparkles,
  Trash2,
  Upload,
  Zap,
} from "lucide-react";
import type {
  BeatAudioKind,
  DbAiBeatProject,
  DbAiCostLog,
  DbAiSettings,
} from "@/server/db";
import { useStore } from "@/lib/store-context";
import { AiBeatMediaStudio } from "@/components/dashboard/AiBeatMediaStudio";

interface AiOverviewPayload {
  projects: DbAiBeatProject[];
  settings: DbAiSettings;
  providersAvailability: {
    localDsp: boolean;
    ffmpegVisualizer?: boolean;
    geminiConfigured: boolean;
    openaiConfigured: boolean;
    runwayConfigured?: boolean;
    replicateConfigured?: boolean;
    pythonAudioWorkerConfigured: boolean;
  };
  costs: {
    monthlySpendUsd: number;
    monthlyBudgetUsd: number;
    budgetUsedPct: number;
    alertTriggered: boolean;
    avgCostPerBeatUsd: number;
    totalCallsThisMonth: number;
    byCategory: Record<string, number>;
    byProvider: Record<string, { calls: number; costUsd: number }>;
    recentLogs: DbAiCostLog[];
  };
}

const AUDIO_KIND_OPTIONS: { id: BeatAudioKind; label: string; hint: string }[] = [
  { id: "INSTRUMENTAL", label: "Instrumental", hint: "Beat p/ artistas & licenças" },
  { id: "TRILHA", label: "Trilha", hint: "Trilha sonora / audiovisual" },
  { id: "JINGLE", label: "Jingle", hint: "Vinheta & peça comercial" },
];

const AUDIO_KIND_LABEL: Record<BeatAudioKind, string> = {
  INSTRUMENTAL: "Instrumental",
  TRILHA: "Trilha",
  JINGLE: "Jingle",
};

const LOADING_PIPELINE_STEPS = [
  { id: "upload", label: "Enviando arquivo master para storage privado" },
  { id: "dsp", label: "Analisando áudio — detectando BPM, tonalidade e energia" },
  { id: "naming", label: "Criando 5 sugestões de nome e gênero provável" },
  { id: "pricing", label: "Calculando descrições PT/EN e preços BRL / USD" },
  { id: "ready", label: "Preparando ficha final para sua confirmação" },
];

type Stage = "UPLOAD" | "PROCESSING" | "CONFIRM";

export function AiBeatManagerPanel({
  onCatalogChanged,
}: {
  onCatalogChanged?: () => void;
  initialSubTab?: "studio" | "costs";
  hideInternalTabs?: boolean;
}) {
  const reducedMotion = useReducedMotion();
  const { refreshCatalog } = useStore();
  const [data, setData] = useState<AiOverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [stage, setStage] = useState<Stage>("UPLOAD");
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false);

  // Batch / active project selection
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [recentBatchIds, setRecentBatchIds] = useState<string[]>([]);

  // Upload & live step-by-step progress
  const [uploadAudioKind, setUploadAudioKind] = useState<BeatAudioKind>("INSTRUMENTAL");
  const [dragging, setDragging] = useState(false);
  const [processingFileNames, setProcessingFileNames] = useState<string[]>([]);
  const [activeLoadStep, setActiveLoadStep] = useState(0);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Editable confirmation fields
  const [editAudioKind, setEditAudioKind] = useState<BeatAudioKind>("INSTRUMENTAL");
  const [editTitle, setEditTitle] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editBpm, setEditBpm] = useState("");
  const [editKey, setEditKey] = useState("");
  const [editDescPt, setEditDescPt] = useState("");
  const [editDescEn, setEditDescEn] = useState("");
  const [editTags, setEditTags] = useState("");
  const [editWatermark, setEditWatermark] = useState(true);
  const [editPricing, setEditPricing] = useState<DbAiBeatProject["pricing"]>([]);
  const [showAdvancedFields, setShowAdvancedFields] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const flash = (ok: boolean, text: string) => {
    setToast({ ok, text });
    setTimeout(() => setToast(null), 5000);
  };

  const loadAll = useCallback(async (keepSelectedId?: string | null) => {
    try {
      const res = await fetch("/api/admin/ai-beats", { cache: "no-store" });
      if (!res.ok) return;
      const payload = (await res.json()) as AiOverviewPayload;
      setData(payload);
      if (keepSelectedId && payload.projects.some((p) => p.id === keepSelectedId)) {
        setSelectedId(keepSelectedId);
      } else if (!keepSelectedId) {
        setSelectedId((prev) =>
          prev && payload.projects.some((p) => p.id === prev)
            ? prev
            : payload.projects[0]?.id || null
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const activeProject = data?.projects.find((p) => p.id === selectedId) || null;

  useEffect(() => {
    if (!activeProject) return;
    setEditAudioKind(activeProject.audioKind || "INSTRUMENTAL");
    setEditTitle(activeProject.chosenTitle || "");
    setEditCategory(
      activeProject.selectedCategory || activeProject.analysis?.probableGenre || "Trap"
    );
    setEditBpm(String(activeProject.selectedBpm ?? activeProject.analysis?.bpm ?? 130));
    setEditKey(
      activeProject.selectedKey ||
        (activeProject.analysis
          ? `${activeProject.analysis.musicalKey} ${activeProject.analysis.scale}`
          : "C Minor")
    );
    setEditDescPt(activeProject.copy?.commercialDescPt || "");
    setEditDescEn(activeProject.copy?.commercialDescEn || "");
    setEditTags((activeProject.copy?.tags || []).join(", "));
    setEditWatermark(activeProject.watermarkPreviewEnabled);
    setEditPricing(activeProject.pricing || []);
  }, [activeProject]);

  const handleFilesUpload = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter((f) => {
      const l = f.name.toLowerCase();
      return l.endsWith(".wav") || l.endsWith(".mp3");
    });

    if (files.length === 0) {
      flash(false, "Envie arquivos no formato .WAV ou .MP3.");
      return;
    }

    setProcessingFileNames(files.map((f) => f.name));
    setStage("PROCESSING");
    setActiveLoadStep(0);
    setUploadProgress(12);

    // Smooth step-by-step live feedback while real server DSP runs
    let stepCursor = 0;
    const stepTimer = setInterval(() => {
      stepCursor = Math.min(stepCursor + 1, LOADING_PIPELINE_STEPS.length - 2);
      setActiveLoadStep(stepCursor);
      setUploadProgress((prev) => Math.min(88, prev + 18));
    }, 520);

    try {
      const fd = new FormData();
      fd.append("audioKind", uploadAudioKind);
      for (const f of files) fd.append("files", f);

      const res = await fetch("/api/admin/ai-beats/upload", { method: "POST", body: fd });
      const resData = await res.json();

      clearInterval(stepTimer);

      if (!res.ok) {
        setStage("UPLOAD");
        flash(false, resData.error || "Falha no processamento do áudio.");
        return;
      }

      setActiveLoadStep(LOADING_PIPELINE_STEPS.length - 1);
      setUploadProgress(100);

      const created: DbAiBeatProject[] = resData.projects || [];
      const createdIds = created.map((c) => c.id);
      setRecentBatchIds(createdIds);
      const firstId = createdIds[0] || null;

      await loadAll(firstId);
      if (firstId) setSelectedId(firstId);

      // Brief completion beat so user sees 100% check before switching to confirmation
      setTimeout(() => {
        setStage("CONFIRM");
        setShowAdvancedFields(false);
      }, reducedMotion ? 50 : 420);
    } catch {
      clearInterval(stepTimer);
      setStage("UPLOAD");
      flash(false, "Erro de rede durante o upload.");
    }
  };

  const persistCurrentEdits = async () => {
    if (!activeProject) return false;
    const res = await fetch(`/api/admin/ai-beats/${activeProject.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        audioKind: editAudioKind,
        chosenTitle: editTitle,
        selectedCategory: editCategory,
        selectedBpm: Number(editBpm) || undefined,
        selectedKey: editKey,
        watermarkPreviewEnabled: editWatermark,
        commercialDescPt: editDescPt,
        commercialDescEn: editDescEn,
        tags: editTags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        pricing: editPricing,
      }),
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      flash(false, d.error || "Erro ao salvar alterações.");
      return false;
    }
    return true;
  };

  const handleSaveDraft = async () => {
    if (!activeProject) return;
    setBusyAction("SAVE");
    try {
      const ok = await persistCurrentEdits();
      if (ok) {
        flash(true, `Alterações de "${editTitle}" salvas como rascunho.`);
        await loadAll(activeProject.id);
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleAction = async (
    action: "REGENERATE_NAMES" | "APPROVE_AND_PUBLISH"
  ) => {
    if (!activeProject) return;
    setBusyAction(action);
    try {
      if (action === "APPROVE_AND_PUBLISH") {
        const saved = await persistCurrentEdits();
        if (!saved) return;
      }

      const res = await fetch(`/api/admin/ai-beats/${activeProject.id}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const d = await res.json();
      if (!res.ok) return flash(false, d.error || "Erro ao executar ação.");

      if (action === "REGENERATE_NAMES") {
        flash(true, "5 novas sugestões de nomes geradas.");
      } else {
        flash(
          true,
          `${AUDIO_KIND_LABEL[editAudioKind]} "${d.product?.title || editTitle}" publicado agora na Minha Loja!`
        );
        await refreshCatalog();
        onCatalogChanged?.();
      }
      await loadAll(activeProject.id);
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteProject = async (id: string) => {
    const res = await fetch(`/api/admin/ai-beats/${id}`, { method: "DELETE" });
    if (res.ok) {
      flash(true, "Rascunho removido.");
      const nextBatch = recentBatchIds.filter((x) => x !== id);
      setRecentBatchIds(nextBatch);
      if (selectedId === id) {
        setSelectedId(null);
        setStage("UPLOAD");
      }
      await loadAll();
    }
  };

  if (loading || !data) {
    return (
      <div className="rounded-2xl border border-white/[0.08] bg-[#111113] p-10 text-center font-mono text-xs text-[#71717A]">
        Carregando FastBeatPublishing...
      </div>
    );
  }

  const batchProjects =
    recentBatchIds.length > 1
      ? data.projects.filter((p) => recentBatchIds.includes(p.id))
      : [];

  return (
    <div className="space-y-4">
      {/* Compact 3-Step Indicator Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#0D0D0F] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {[
            { id: "UPLOAD" as Stage, num: "1", label: "Arrastar Áudio" },
            { id: "PROCESSING" as Stage, num: "2", label: "Análise IA" },
            { id: "CONFIRM" as Stage, num: "3", label: "Confirmar & Publicar" },
          ].map((s, idx) => {
            const isCurrent = stage === s.id;
            const isDone =
              (stage === "PROCESSING" && idx === 0) ||
              (stage === "CONFIRM" && idx < 2);
            return (
              <React.Fragment key={s.id}>
                <div
                  className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                    isCurrent
                      ? "bg-signal/15 text-signal border border-signal/35"
                      : isDone
                        ? "bg-emerald-500/10 text-emerald-300 border border-emerald-500/25"
                        : "text-[#71717A]"
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded-full font-mono text-[10px] font-bold ${
                      isCurrent
                        ? "bg-signal text-[#09090B]"
                        : isDone
                          ? "bg-emerald-400 text-[#09090B]"
                          : "bg-white/[0.08] text-[#A1A1AA]"
                    }`}
                  >
                    {isDone ? <Check className="h-2.5 w-2.5" /> : s.num}
                  </span>
                  <span>{s.label}</span>
                </div>
                {idx < 2 && <span className="text-[#3F3F46]">→</span>}
              </React.Fragment>
            );
          })}
        </div>

        {data.projects.length > 0 && stage !== "PROCESSING" && (
          <button
            type="button"
            onClick={() => setShowHistoryDrawer((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#141417] px-3 py-1.5 text-[11px] font-medium text-[#A1A1AA] hover:border-white/20 hover:text-[#FAFAFA]"
          >
            <FolderClock className="h-3.5 w-3.5" />
            Rascunhos ({data.projects.length})
          </button>
        )}
      </div>

      {toast && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
            toast.ok
              ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-200"
              : "border-red-500/35 bg-red-500/15 text-red-200"
          }`}
        >
          {toast.ok ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Optional Compact Drafts Drawer */}
      <AnimatePresence>
        {showHistoryDrawer && data.projects.length > 0 && (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={reducedMotion ? undefined : { opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="rounded-2xl border border-white/[0.08] bg-[#111113] p-4">
              <div className="mb-2.5 flex items-center justify-between text-xs">
                <span className="font-semibold text-[#FAFAFA]">
                  Áudios enviados recentemente
                </span>
                <button
                  type="button"
                  onClick={() => setShowHistoryDrawer(false)}
                  className="text-[11px] text-[#71717A] hover:text-[#FAFAFA]"
                >
                  Fechar
                </button>
              </div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {data.projects.slice(0, 9).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(p.id);
                      setStage("CONFIRM");
                      setShowHistoryDrawer(false);
                    }}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-[#0B0B0D] px-3 py-2.5 text-left hover:border-signal/50"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-[#FAFAFA]">
                        {p.chosenTitle || p.originalFileName}
                      </div>
                      <div className="mt-0.5 font-mono text-[10px] text-[#71717A]">
                        {AUDIO_KIND_LABEL[p.audioKind || "INSTRUMENTAL"]} •{" "}
                        {p.selectedBpm ?? p.analysis?.bpm ?? "?"} BPM
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[9px] uppercase ${
                        p.overallStatus === "PUBLISHED"
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-signal/15 text-signal"
                      }`}
                    >
                      {p.overallStatus === "PUBLISHED" ? "No ar" : "Revisar"}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== STAGE 1: SIMPLE CLICK & DRAG UPLOAD ==================== */}
      {stage === "UPLOAD" && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            if (e.dataTransfer.files?.length) handleFilesUpload(e.dataTransfer.files);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`group cursor-pointer rounded-3xl border-2 border-dashed px-6 py-12 text-center transition-all sm:py-16 ${
            dragging
              ? "border-signal bg-signal/10 scale-[1.005]"
              : "border-white/[0.12] bg-[#111113] hover:border-signal/60 hover:bg-[#141417]"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".wav,.mp3"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) handleFilesUpload(e.target.files);
              e.target.value = "";
            }}
          />

          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-signal/35 bg-signal/15 text-signal transition-transform group-hover:scale-105">
            <Upload className="h-7 w-7" />
          </div>

          <h3 className="mt-5 font-sans text-xl font-semibold text-[#FAFAFA]">
            Clique ou arraste seus áudios (.WAV ou .MP3)
          </h3>
          <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#A1A1AA]">
            Pode soltar 1 faixa ou um catálogo inteiro de uma vez. A IA faz toda a leitura passo a passo e no final você só confirma e clica em{" "}
            <strong className="text-[#FAFAFA]">Publicar Agora</strong>.
          </p>

          {/* Compact Format Selector */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="mx-auto mt-6 inline-flex flex-wrap items-center justify-center gap-1 rounded-2xl border border-white/[0.08] bg-[#0B0B0D] p-1.5"
          >
            {AUDIO_KIND_OPTIONS.map((opt) => {
              const active = uploadAudioKind === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setUploadAudioKind(opt.id)}
                  className={`rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
                    active
                      ? "bg-signal text-[#09090B]"
                      : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="mt-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#FAFAFA] px-6 py-2.5 text-xs font-bold text-[#09090B] group-hover:bg-white">
              <Zap className="h-3.5 w-3.5 text-signal" />
              Selecionar Arquivos
            </span>
          </div>
        </div>
      )}

      {/* ==================== STAGE 2: LIVE STEP-BY-STEP LOADING ==================== */}
      {stage === "PROCESSING" && (
        <div className="rounded-3xl border border-white/[0.08] bg-[#111113] p-6 sm:p-10">
          <div className="mx-auto max-w-lg">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-signal/15 text-signal">
                  <Loader2 className="h-5 w-5 animate-spin" />
                </span>
                <div>
                  <h3 className="font-sans text-base font-semibold text-[#FAFAFA]">
                    Processando {processingFileNames.length}{" "}
                    {processingFileNames.length === 1 ? "arquivo" : "arquivos"} passo a passo...
                  </h3>
                  <p className="truncate text-xs text-[#71717A]">
                    {processingFileNames.slice(0, 2).join(", ")}
                    {processingFileNames.length > 2 ? ` +${processingFileNames.length - 2}` : ""}
                  </p>
                </div>
              </div>
              <span className="font-mono text-sm font-bold text-signal tabular-nums">
                {uploadProgress}%
              </span>
            </div>

            {/* Smooth Progress Bar */}
            <div className="mt-5 h-2 overflow-hidden rounded-full bg-[#0B0B0D]">
              <motion.div
                className="h-full rounded-full bg-signal"
                initial={{ width: "8%" }}
                animate={{ width: `${uploadProgress}%` }}
                transition={{ duration: 0.35 }}
              />
            </div>

            {/* Step-by-Step Checklist */}
            <div className="mt-6 space-y-2.5">
              {LOADING_PIPELINE_STEPS.map((st, idx) => {
                const done = idx < activeLoadStep || uploadProgress === 100;
                const current = idx === activeLoadStep && uploadProgress < 100;
                return (
                  <div
                    key={st.id}
                    className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 text-xs transition-all ${
                      done
                        ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-200"
                        : current
                          ? "border-signal/40 bg-signal/10 text-[#FAFAFA]"
                          : "border-white/[0.05] bg-[#0B0B0D] text-[#52525B]"
                    }`}
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                      {done ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      ) : current ? (
                        <Loader2 className="h-4 w-4 animate-spin text-signal" />
                      ) : (
                        <span className="h-2 w-2 rounded-full bg-white/15" />
                      )}
                    </span>
                    <span className="font-medium">{st.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== STAGE 3: FINAL CONFIRMATION & PUBLISH NOW ==================== */}
      {stage === "CONFIRM" && activeProject && (
        <div className="space-y-4">
          {/* Batch switcher if user uploaded multiple files at once */}
          {batchProjects.length > 1 && (
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/[0.08] bg-[#0D0D0F] p-2.5">
              <span className="px-2 font-mono text-[10px] text-[#71717A] uppercase">
                Lote ({batchProjects.length}):
              </span>
              {batchProjects.map((bp) => (
                <button
                  key={bp.id}
                  type="button"
                  onClick={() => setSelectedId(bp.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                    bp.id === activeProject.id
                      ? "bg-signal text-[#09090B] font-semibold"
                      : "bg-[#161619] text-[#A1A1AA] hover:text-[#FAFAFA]"
                  }`}
                >
                  {bp.overallStatus === "PUBLISHED" && (
                    <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                  )}
                  <span className="max-w-[160px] truncate">
                    {bp.chosenTitle || bp.originalFileName}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Clean Confirmation Card */}
          <div className="rounded-3xl border border-white/[0.08] bg-[#111113] p-5 sm:p-6 space-y-5">
            {/* Top Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStage("UPLOAD")}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.1] bg-[#0B0B0D] text-[#A1A1AA] hover:text-[#FAFAFA]"
                  title="Voltar para upload"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-sans text-base font-semibold text-[#FAFAFA]">
                      Confirme os dados antes de publicar
                    </h3>
                    {activeProject.overallStatus === "PUBLISHED" && (
                      <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                        PUBLICADO NA LOJA
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#71717A]">
                    Arquivo: {activeProject.originalFileName} • Edite o que quiser ou publique agora
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleDeleteProject(activeProject.id)}
                className="inline-flex items-center gap-1 rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-1.5 text-xs text-red-300 hover:bg-red-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" /> Descartar
              </button>
            </div>

            {/* Waveform + Detected Stats Strip */}
            {activeProject.analysis && (
              <div className="grid gap-3 rounded-2xl border border-white/[0.06] bg-[#0B0B0D] p-4 sm:grid-cols-12 sm:items-center">
                <div className="flex h-12 items-end gap-1 sm:col-span-5">
                  {activeProject.analysis.waveform.map((h, i) => (
                    <span
                      key={i}
                      style={{ height: `${h}%` }}
                      className="flex-1 rounded-full bg-signal/80"
                    />
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs sm:col-span-7">
                  <div className="rounded-xl bg-[#141417] p-2.5">
                    <div className="text-[10px] text-[#71717A]">BPM</div>
                    <div className="mt-0.5 font-bold text-[#FAFAFA]">{editBpm}</div>
                  </div>
                  <div className="rounded-xl bg-[#141417] p-2.5">
                    <div className="text-[10px] text-[#71717A]">Tom</div>
                    <div className="mt-0.5 truncate font-bold text-[#FAFAFA]">{editKey}</div>
                  </div>
                  <div className="rounded-xl bg-[#141417] p-2.5">
                    <div className="text-[10px] text-[#71717A]">Gênero</div>
                    <div className="mt-0.5 truncate font-bold text-signal">{editCategory}</div>
                  </div>
                </div>
              </div>
            )}

            {/* 1. Audio Format Selector: Instrumental / Trilha / Jingle */}
            <div>
              <label className="mb-2 block text-xs font-semibold text-[#D4D4D8]">
                Tipo do Áudio
              </label>
              <div className="grid grid-cols-3 gap-2">
                {AUDIO_KIND_OPTIONS.map((opt) => {
                  const active = editAudioKind === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setEditAudioKind(opt.id)}
                      className={`rounded-xl border px-3 py-2.5 text-left transition-all ${
                        active
                          ? "border-signal bg-signal/15 text-[#FAFAFA]"
                          : "border-white/[0.08] bg-[#0B0B0D] text-[#A1A1AA] hover:border-white/20"
                      }`}
                    >
                      <div className="text-xs font-semibold">{opt.label}</div>
                      <div className="mt-0.5 hidden text-[10px] text-[#71717A] sm:block">
                        {opt.hint}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Title + AI Name Suggestions */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold text-[#D4D4D8]">
                  Nome na Loja
                </label>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => handleAction("REGENERATE_NAMES")}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-signal hover:underline"
                >
                  <Sparkles className="h-3 w-3" /> Gerar outras sugestões
                </button>
              </div>
              <input
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full rounded-xl border border-white/[0.12] bg-[#0B0B0D] px-3.5 py-2.5 text-sm font-semibold text-[#FAFAFA] outline-none focus:border-signal"
              />
              {activeProject.nameSuggestions.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {activeProject.nameSuggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setEditTitle(s)}
                      className={`rounded-full border px-3 py-1 text-[11px] font-medium transition-colors ${
                        editTitle === s
                          ? "border-signal bg-signal text-[#09090B] font-semibold"
                          : "border-white/[0.1] bg-[#0B0B0D] text-[#A1A1AA] hover:border-signal/60 hover:text-[#FAFAFA]"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 3. Quick Editable Technical & Pricing Strip */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] text-[#71717A]">Gênero</label>
                <input
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.1] bg-[#0B0B0D] px-3 py-2 text-xs text-[#FAFAFA] outline-none focus:border-signal"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-[#71717A]">BPM</label>
                <input
                  type="number"
                  value={editBpm}
                  onChange={(e) => setEditBpm(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.1] bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-[#FAFAFA] outline-none focus:border-signal"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-[#71717A]">Tonalidade</label>
                <input
                  value={editKey}
                  onChange={(e) => setEditKey(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.1] bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-[#FAFAFA] outline-none focus:border-signal"
                />
              </div>
            </div>

            {/* Pricing Confirmation Row */}
            <div>
              <label className="mb-2 block text-xs font-semibold text-[#D4D4D8]">
                Preços Sugeridos (BRL / USD)
              </label>
              <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
                {editPricing.map((pr, idx) => (
                  <div
                    key={pr.tierCode}
                    className="rounded-xl border border-white/[0.08] bg-[#0B0B0D] p-3 space-y-1.5"
                  >
                    <div className="font-mono text-[10px] font-bold text-signal">
                      {pr.tierCode}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <div>
                        <span className="text-[9px] text-[#71717A]">R$</span>
                        <input
                          type="number"
                          value={pr.recommendedBrl}
                          onChange={(e) => {
                            const next = [...editPricing];
                            next[idx] = { ...pr, recommendedBrl: Number(e.target.value) };
                            setEditPricing(next);
                          }}
                          className="w-full rounded-lg border border-white/[0.1] bg-[#141417] px-2 py-1 font-mono text-xs text-[#FAFAFA]"
                        />
                      </div>
                      <div>
                        <span className="text-[9px] text-[#71717A]">US$</span>
                        <input
                          type="number"
                          value={pr.recommendedUsd}
                          onChange={(e) => {
                            const next = [...editPricing];
                            next[idx] = { ...pr, recommendedUsd: Number(e.target.value) };
                            setEditPricing(next);
                          }}
                          className="w-full rounded-lg border border-white/[0.1] bg-[#141417] px-2 py-1 font-mono text-xs text-[#FAFAFA]"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Collapsible Advanced Editor (Descriptions, Tags, Cover & MP4 Visualizer) */}
            <div className="rounded-2xl border border-white/[0.07] bg-[#0B0B0D]">
              <button
                type="button"
                onClick={() => setShowAdvancedFields((v) => !v)}
                className="flex w-full items-center justify-between px-4 py-3 text-xs font-medium text-[#A1A1AA] hover:text-[#FAFAFA]"
              >
                <span className="inline-flex items-center gap-2">
                  <Music2 className="h-3.5 w-3.5 text-signal" />
                  Modificar descrições, tags, capa IA ou visualizer MP4 (opcional)
                </span>
                {showAdvancedFields ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </button>

              {showAdvancedFields && (
                <div className="space-y-4 border-t border-white/[0.07] p-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] text-[#71717A]">
                        Descrição (PT-BR)
                      </label>
                      <textarea
                        rows={3}
                        value={editDescPt}
                        onChange={(e) => setEditDescPt(e.target.value)}
                        className="w-full rounded-xl border border-white/[0.1] bg-[#141417] p-3 text-xs text-[#FAFAFA] outline-none focus:border-signal"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-[#71717A]">
                        Description (EN)
                      </label>
                      <textarea
                        rows={3}
                        value={editDescEn}
                        onChange={(e) => setEditDescEn(e.target.value)}
                        className="w-full rounded-xl border border-white/[0.1] bg-[#141417] p-3 text-xs text-[#FAFAFA] outline-none focus:border-signal"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-[#71717A]">
                      Tags SEO (vírgula)
                    </label>
                    <input
                      value={editTags}
                      onChange={(e) => setEditTags(e.target.value)}
                      className="w-full rounded-xl border border-white/[0.1] bg-[#141417] px-3 py-2 font-mono text-xs text-[#FAFAFA]"
                    />
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs text-[#A1A1AA]">
                    <input
                      type="checkbox"
                      checked={editWatermark}
                      onChange={(e) => setEditWatermark(e.target.checked)}
                      className="accent-signal"
                    />
                    <span>Proteger preview com marca d&apos;água sonora (Master permanece privado)</span>
                  </label>

                  <AiBeatMediaStudio
                    project={activeProject}
                    ffmpegAvailable={Boolean(data.providersAvailability.ffmpegVisualizer)}
                    onUpdated={() => loadAll(activeProject.id)}
                    onFlash={flash}
                  />
                </div>
              )}
            </div>

            {/* Final Action Bar: Save Draft / Upload Another / PUBLICAR AGORA */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
              <button
                type="button"
                onClick={() => setStage("UPLOAD")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#0B0B0D] px-4 py-2.5 text-xs font-medium text-[#A1A1AA] hover:text-[#FAFAFA]"
              >
                <Upload className="h-3.5 w-3.5" /> Subir Outro Áudio
              </button>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={handleSaveDraft}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.12] bg-[#18181B] px-4 py-2.5 text-xs font-semibold text-[#FAFAFA] hover:border-white/25"
                >
                  <Save className="h-3.5 w-3.5" /> Salvar Rascunho
                </button>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => handleAction("APPROVE_AND_PUBLISH")}
                  className="inline-flex items-center gap-2 rounded-xl bg-signal px-6 py-2.5 text-xs font-bold text-[#09090B] shadow-sm transition-colors hover:bg-signal-hover disabled:opacity-50"
                >
                  {busyAction === "APPROVE_AND_PUBLISH" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Rocket className="h-4 w-4" />
                  )}
                  {activeProject.publishedProductId ? "Atualizar na Loja" : "Publicar Agora"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
