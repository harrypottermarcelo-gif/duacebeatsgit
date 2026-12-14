"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  DollarSign,
  Loader2,
  Music2,
  RefreshCw,
  Rocket,
  Save,
  Shield,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import type {
  BeatAudioKind,
  DbAiBeatProject,
  DbAiCostLog,
  DbAiSettings,
  WorkflowStepStatus,
} from "@/server/db";

const AUDIO_KIND_OPTIONS: { id: BeatAudioKind; label: string; hint: string }[] = [
  { id: "INSTRUMENTAL", label: "Instrumental", hint: "Beat p/ artistas & licenças" },
  { id: "TRILHA", label: "Trilha", hint: "Trilha sonora / sync / audiovisual" },
  { id: "JINGLE", label: "Jingle", hint: "Vinheta & peça comercial" },
];

const AUDIO_KIND_LABEL: Record<BeatAudioKind, string> = {
  INSTRUMENTAL: "Instrumental",
  TRILHA: "Trilha",
  JINGLE: "Jingle",
};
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

const STEP_STYLE: Record<WorkflowStepStatus, { label: string; cls: string }> = {
  WAITING: { label: "Aguardando", cls: "border-white/10 bg-obsidian text-muted-dark" },
  PROCESSING: { label: "Processando", cls: "border-sky-500/40 bg-sky-500/15 text-sky-300" },
  DONE: { label: "Concluído", cls: "border-emerald-500/35 bg-emerald-500/15 text-emerald-300" },
  NEEDS_REVIEW: { label: "Precisa de revisão", cls: "border-signal/50 bg-signal/15 text-signal" },
  ERROR: { label: "Erro", cls: "border-red-500/40 bg-red-500/15 text-red-300" },
};

export function AiBeatManagerPanel({
  onCatalogChanged,
  initialSubTab = "studio",
  hideInternalTabs = false,
}: {
  onCatalogChanged?: () => void;
  initialSubTab?: "studio" | "costs";
  hideInternalTabs?: boolean;
}) {
  const { refreshCatalog } = useStore();
  const [data, setData] = useState<AiOverviewPayload | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [subTab, setSubTab] = useState<"studio" | "costs">(initialSubTab);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);
  const [loading, setLoading] = useState(true);

  // Drag & Drop batch upload state
  const [uploadAudioKind, setUploadAudioKind] = useState<BeatAudioKind>("INSTRUMENTAL");
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Editable state for active project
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
  const [busyAction, setBusyAction] = useState<string | null>(null);

  // Editable settings state
  const [settingsForm, setSettingsForm] = useState<DbAiSettings | null>(null);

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
      setSettingsForm(payload.settings);
      const nextId =
        keepSelectedId && payload.projects.some((p) => p.id === keepSelectedId)
          ? keepSelectedId
          : payload.projects[0]?.id || null;
      setSelectedId((prev) =>
        prev && payload.projects.some((p) => p.id === prev) ? prev : nextId
      );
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
    setEditCategory(activeProject.selectedCategory || activeProject.analysis?.probableGenre || "Trap");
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

    setUploading(true);
    setUploadProgress(18);
    const timer = setInterval(() => {
      setUploadProgress((p) => (p < 88 ? p + 12 : p));
    }, 260);

    try {
      const fd = new FormData();
      fd.append("audioKind", uploadAudioKind);
      for (const f of files) fd.append("files", f);
      const res = await fetch("/api/admin/ai-beats/upload", { method: "POST", body: fd });
      const resData = await res.json();
      setUploadProgress(100);

      if (!res.ok) {
        flash(false, resData.error || "Falha no upload de beats.");
        return;
      }

      const count = resData.projects?.length || 0;
      const firstId = resData.projects?.[0]?.id || null;
      flash(
        true,
        `${count} ${count === 1 ? "áudio analisado" : "áudios analisados"} no FastBeatPublishing! Confirme os dados abaixo e publique na loja.`
      );
      await loadAll(firstId);
      if (firstId) setSelectedId(firstId);
    } catch {
      flash(false, "Erro de rede durante o upload.");
    } finally {
      clearInterval(timer);
      setTimeout(() => {
        setUploading(false);
        setUploadProgress(0);
      }, 300);
    }
  };

  const handleSaveEdits = async () => {
    if (!activeProject) return;
    setBusyAction("SAVE");
    try {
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
      const d = await res.json();
      if (!res.ok) return flash(false, d.error || "Erro ao salvar alterações.");
      flash(true, `Alterações de "${editTitle}" salvas no rascunho.`);
      await loadAll(activeProject.id);
    } finally {
      setBusyAction(null);
    }
  };

  const handleAction = async (
    action: "REGENERATE_NAMES" | "RESUME_PIPELINE" | "APPROVE_AND_PUBLISH"
  ) => {
    if (!activeProject) return;
    setBusyAction(action);
    try {
      if (action === "APPROVE_AND_PUBLISH") {
        // Persist latest manual edits first
        await fetch(`/api/admin/ai-beats/${activeProject.id}`, {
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
      }

      const res = await fetch(`/api/admin/ai-beats/${activeProject.id}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const d = await res.json();
      if (!res.ok) return flash(false, d.error || "Erro ao executar ação.");

      if (action === "REGENERATE_NAMES") {
        flash(true, "5 novas sugestões de nomes originais geradas sem duplicidade.");
      } else if (action === "RESUME_PIPELINE") {
        flash(true, "Pipeline retomado com sucesso.");
      } else {
        flash(
          true,
          `${AUDIO_KIND_LABEL[editAudioKind]} "${d.product?.title || editTitle}" confirmado e colocado à venda na Minha Loja!`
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
      flash(true, "Projeto removido do FastPublishing.");
      setSelectedId(null);
      await loadAll();
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsForm) return;
    setBusyAction("SETTINGS");
    try {
      const res = await fetch("/api/admin/ai-beats/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settingsForm),
      });
      const d = await res.json();
      if (!res.ok) return flash(false, d.error || "Erro ao salvar configurações.");
      flash(true, "Limites de custo, privacidade e regras de precificação salvos.");
      await loadAll(selectedId);
    } finally {
      setBusyAction(null);
    }
  };

  if (loading || !data) {
    return (
      <div className="rounded-2xl border border-white/10 bg-graphite p-10 text-center font-mono text-xs text-muted-dark">
        Inicializando FastPublishing...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Sub-navigation */}
      {!hideInternalTabs && (
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-signal/30 bg-graphite p-5">
        <div>
          <div className="inline-flex items-center gap-2 font-mono text-[10px] font-bold tracking-[0.2em] text-signal uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            <span>FASTPUBLISHING // DSP LOCAL-FIRST + WORKFLOW AUTOMÁTICO</span>
          </div>
          <h2 className="mt-1 font-display text-xl font-bold text-alabaster">
            Envie WAV ou MP3 → Análise DSP, Naming, Descrições PT/EN, Precificação &amp; Loja
          </h2>
        </div>

        <div className="flex gap-1.5 rounded-xl border border-white/10 bg-obsidian p-1 font-mono text-[11px] uppercase">
          <button
            type="button"
            onClick={() => setSubTab("studio")}
            className={`rounded-lg px-3.5 py-2 font-semibold ${
              subTab === "studio" ? "bg-signal text-obsidian" : "text-silver hover:text-alabaster"
            }`}
          >
            Upload &amp; Pipeline ({data.projects.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("costs")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-semibold ${
              subTab === "costs" ? "bg-signal text-obsidian" : "text-silver hover:text-alabaster"
            }`}
          >
            <DollarSign className="h-3.5 w-3.5" />
            Custos de IA (${data.costs.monthlySpendUsd.toFixed(4)})
          </button>
        </div>
      </div>
      )}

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

      {/* ==================== SUB-TAB 1: UPLOAD + WORKFLOW STUDIO ==================== */}
      {subTab === "studio" && (
        <>
          {/* Drag & Drop Smart Batch Upload Zone */}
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
            className={`relative rounded-2xl border-2 border-dashed p-8 text-center transition-all ${
              dragging
                ? "border-signal bg-signal/10"
                : "border-white/15 bg-graphite/80 hover:border-signal/60"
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

            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-signal/40 bg-signal/15 text-signal">
              {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5" />}
            </div>
            <h3 className="mt-3 font-sans text-lg font-semibold text-[#FAFAFA]">
              FastBeatPublishing — Arraste seu áudio (.WAV / .MP3)
            </h3>
            <p className="mx-auto mt-1 max-w-xl text-xs text-[#A1A1AA]">
              A IA detecta BPM, tonalidade, gênero, gera 5 opções de nome, descrições PT/EN e sugere preços automaticamente. Você só escolhe se é <strong className="text-[#FAFAFA]">Instrumental</strong>, <strong className="text-[#FAFAFA]">Trilha</strong> ou <strong className="text-[#FAFAFA]">Jingle</strong> e confirma para publicar na loja.
            </p>

            {/* Quick Classification Before Upload */}
            <div className="mx-auto mt-4 inline-flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-white/[0.08] bg-[#0B0B0D] p-1.5">
              {AUDIO_KIND_OPTIONS.map((opt) => {
                const active = uploadAudioKind === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setUploadAudioKind(opt.id)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                      active
                        ? "bg-signal text-[#09090B] shadow-sm"
                        : "text-[#A1A1AA] hover:bg-white/[0.04] hover:text-[#FAFAFA]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-4">
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-full bg-signal px-6 py-2.5 text-xs font-bold text-[#09090B] hover:bg-signal-hover disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" />
                {uploading
                  ? "Detectando BPM, Tom e gerando ficha..."
                  : `Subir ${AUDIO_KIND_LABEL[uploadAudioKind]} (WAV / MP3)`}
              </button>
            </div>

            {uploading && (
              <div className="mx-auto mt-4 max-w-md">
                <div className="h-2 overflow-hidden rounded-full bg-obsidian">
                  <div
                    style={{ width: `${uploadProgress}%` }}
                    className="h-full bg-signal transition-all duration-300"
                  />
                </div>
                <p className="mt-1 font-mono text-[10px] text-signal">{uploadProgress}%</p>
              </div>
            )}
          </div>

          {/* Projects Sidebar + Active Project Review Deck */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Upload History List */}
            <div className="rounded-2xl border border-white/10 bg-graphite p-4 lg:col-span-4">
              <div className="mb-3 flex items-center justify-between px-1 font-mono text-[10px] tracking-widest text-muted-dark uppercase">
                <span>Histórico de Uploads ({data.projects.length})</span>
                <span>Privado</span>
              </div>

              {data.projects.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/10 bg-obsidian/50 p-6 text-center text-xs text-muted-dark">
                  Nenhum beat enviado ainda. Arraste seu primeiro WAV ou MP3 acima.
                </div>
              ) : (
                <div className="space-y-2 max-h-[680px] overflow-y-auto pr-1">
                  {data.projects.map((p) => {
                    const active = p.id === selectedId;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedId(p.id)}
                        className={`w-full rounded-xl border p-3.5 text-left transition-all ${
                          active
                            ? "border-signal bg-obsidian shadow-[0_0_0_1px_rgba(255,107,0,0.35)]"
                            : "border-white/8 bg-obsidian/45 hover:border-white/25"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-display text-sm font-bold text-alabaster">
                            {p.chosenTitle || p.originalFileName}
                          </span>
                          <span
                            className={`shrink-0 rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase ${
                              p.overallStatus === "PUBLISHED"
                                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                                : p.overallStatus === "ERROR"
                                  ? "border-red-500/40 bg-red-500/15 text-red-300"
                                  : "border-signal/40 bg-signal/15 text-signal"
                            }`}
                          >
                            {p.overallStatus === "PUBLISHED"
                              ? "Publicado"
                              : p.overallStatus === "ERROR"
                                ? "Erro"
                                : "Revisar"}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-muted-dark">
                          <span className="rounded bg-white/[0.06] px-1.5 py-0.5 text-[9px] text-[#FAFAFA]">
                            {AUDIO_KIND_LABEL[p.audioKind || "INSTRUMENTAL"]}
                          </span>
                          <span>{p.fileFormat}</span>
                          <span>•</span>
                          <span>{p.selectedBpm ?? p.analysis?.bpm ?? "?"} BPM</span>
                          <span>•</span>
                          <span>{p.selectedKey || "—"}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Active Project Workbench */}
            <div className="space-y-5 lg:col-span-8">
              {!activeProject ? (
                <div className="rounded-2xl border border-white/10 bg-graphite p-12 text-center text-sm text-muted-dark">
                  Selecione um beat no histórico à esquerda ou faça upload de um novo arquivo WAV/MP3.
                </div>
              ) : (
                <>
                  {/* Workflow Step Tracker (PARTE 6) */}
                  <div className="rounded-2xl border border-white/10 bg-graphite p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="font-mono text-[10px] text-signal uppercase">
                          WORKFLOW AUTOMÁTICO // {activeProject.originalFileName}
                        </div>
                        <h3 className="mt-0.5 font-display text-lg font-bold text-alabaster">
                          Pipeline do Beat
                        </h3>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busyAction !== null}
                          onClick={() => handleAction("RESUME_PIPELINE")}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-obsidian px-3 py-1.5 font-mono text-[10px] text-silver uppercase hover:border-signal hover:text-signal"
                        >
                          <RefreshCw className="h-3 w-3" /> Retomar Pipeline
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProject(activeProject.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 font-mono text-[10px] text-red-300 uppercase hover:bg-red-500/20"
                          title="Excluir rascunho"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {activeProject.steps.map((st) => {
                        const badge = STEP_STYLE[st.status];
                        return (
                          <div
                            key={st.key}
                            className={`rounded-xl border p-3 text-xs ${badge.cls}`}
                          >
                            <div className="flex items-center justify-between gap-2 font-mono text-[10px] font-bold uppercase">
                              <span className="truncate">{st.labelPt}</span>
                              <span>{badge.label}</span>
                            </div>
                            <p className="mt-1 line-clamp-2 text-[11px] opacity-85">{st.detail}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* DSP Audio Telemetry & Honest Confidence */}
                  {activeProject.analysis && (
                    <div className="rounded-2xl border border-white/10 bg-graphite p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-mono text-[10px] font-bold tracking-widest text-signal uppercase">
                          <Activity className="h-3.5 w-3.5" />
                          <span>Análise Musical DSP ({activeProject.analysis.engine})</span>
                        </div>
                        <span className="font-mono text-[10px] text-muted-dark">
                          {activeProject.analysis.durationSec}s • {activeProject.analysis.sampleRate} Hz •{" "}
                          {activeProject.analysis.rmsDb} dBFS RMS
                        </span>
                      </div>

                      {/* Real 32-bar Waveform */}
                      <div className="mt-4 flex h-14 items-end gap-1 rounded-xl border border-white/8 bg-obsidian p-2.5">
                        {activeProject.analysis.waveform.map((h, i) => (
                          <span
                            key={i}
                            style={{ height: `${h}%` }}
                            className="flex-1 rounded-full bg-signal/80"
                          />
                        ))}
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 font-mono text-xs">
                        <div className="rounded-xl border border-white/8 bg-obsidian p-3">
                          <div className="text-[10px] text-muted-dark">BPM (Confiança)</div>
                          <div className="mt-1 font-bold text-alabaster">
                            {activeProject.analysis.bpm}{" "}
                            <span className="text-[10px] text-signal">
                              ({Math.round(activeProject.analysis.bpmConfidence * 100)}%)
                            </span>
                          </div>
                        </div>
                        <div className="rounded-xl border border-white/8 bg-obsidian p-3">
                          <div className="text-[10px] text-muted-dark">Tom / Escala</div>
                          <div className="mt-1 font-bold text-alabaster">
                            {activeProject.analysis.musicalKey} {activeProject.analysis.scale}{" "}
                            <span className="text-[10px] text-signal">
                              ({Math.round(activeProject.analysis.keyConfidence * 100)}%)
                            </span>
                          </div>
                        </div>
                        <div className="rounded-xl border border-white/8 bg-obsidian p-3">
                          <div className="text-[10px] text-muted-dark">Energia / Low-End</div>
                          <div className="mt-1 font-bold text-alabaster">
                            {activeProject.analysis.energyScore}/100 ({activeProject.analysis.intensityLabel})
                          </div>
                        </div>
                        <div className="rounded-xl border border-white/8 bg-obsidian p-3">
                          <div className="text-[10px] text-muted-dark">Gênero Provável</div>
                          <div className="mt-1 truncate font-bold text-bronze-soft">
                            {activeProject.analysis.probableGenre} (
                            {Math.round(activeProject.analysis.genreConfidence * 100)}%)
                          </div>
                        </div>
                      </div>

                      <p className="mt-3 text-[11px] text-muted-dark">
                        {activeProject.analysis.caveatPt}
                      </p>
                    </div>
                  )}

                  {/* Naming Engine + Classification + Copy + Smart Pricing + Publish */}
                  <div className="rounded-2xl border border-white/10 bg-graphite p-5 space-y-5">
                    {/* Audio Classification Selector: Instrumental vs Trilha vs Jingle */}
                    <div className="rounded-xl border border-signal/25 bg-obsidian/90 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-bold tracking-widest text-signal uppercase">
                          Classificação na Loja • Diferencie o Formato do Áudio
                        </span>
                        <span className="text-[11px] text-[#A1A1AA]">
                          Define como o item será exibido e licenciado no site
                        </span>
                      </div>
                      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                        {AUDIO_KIND_OPTIONS.map((opt) => {
                          const active = editAudioKind === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setEditAudioKind(opt.id)}
                              className={`flex flex-col rounded-xl border p-3 text-left transition-all ${
                                active
                                  ? "border-signal bg-signal/15 text-[#FAFAFA] shadow-[0_0_0_1px_rgba(255,107,0,0.3)]"
                                  : "border-white/[0.08] bg-[#111113] text-[#A1A1AA] hover:border-white/20 hover:text-[#FAFAFA]"
                              }`}
                            >
                              <span className="text-xs font-semibold">{opt.label}</span>
                              <span className="mt-0.5 text-[10px] text-[#71717A]">{opt.hint}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-mono text-[10px] font-bold tracking-widest text-signal uppercase">
                          <Music2 className="h-3.5 w-3.5" />
                          <span>Naming Engine ({activeProject.namingProvider})</span>
                        </div>
                        <button
                          type="button"
                          disabled={busyAction !== null}
                          onClick={() => handleAction("REGENERATE_NAMES")}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-obsidian px-3 py-1 font-mono text-[10px] text-alabaster uppercase hover:border-signal hover:text-signal"
                        >
                          <Sparkles className="h-3 w-3 text-signal" /> Gerar 5 Novos Nomes
                        </button>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        {activeProject.nameSuggestions.map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setEditTitle(s)}
                            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                              editTitle === s
                                ? "border-signal bg-signal text-obsidian"
                                : "border-white/15 bg-obsidian text-alabaster hover:border-signal/60"
                            }`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-4">
                      <div className="sm:col-span-2">
                        <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                          Nome Escolhido do Beat
                        </label>
                        <input
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="w-full rounded-xl border border-white/12 bg-obsidian px-3 py-2 text-sm font-semibold text-alabaster outline-none focus:border-signal"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                          BPM
                        </label>
                        <input
                          type="number"
                          value={editBpm}
                          onChange={(e) => setEditBpm(e.target.value)}
                          className="w-full rounded-xl border border-white/12 bg-obsidian px-3 py-2 font-mono text-sm text-alabaster outline-none focus:border-signal"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                          Tonalidade
                        </label>
                        <input
                          value={editKey}
                          onChange={(e) => setEditKey(e.target.value)}
                          className="w-full rounded-xl border border-white/12 bg-obsidian px-3 py-2 font-mono text-sm text-alabaster outline-none focus:border-signal"
                        />
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                          Descrição Comercial (PT-BR)
                        </label>
                        <textarea
                          rows={3}
                          value={editDescPt}
                          onChange={(e) => setEditDescPt(e.target.value)}
                          className="w-full rounded-xl border border-white/12 bg-obsidian p-3 text-xs text-alabaster outline-none focus:border-signal"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                          Commercial Description (EN)
                        </label>
                        <textarea
                          rows={3}
                          value={editDescEn}
                          onChange={(e) => setEditDescEn(e.target.value)}
                          className="w-full rounded-xl border border-white/12 bg-obsidian p-3 text-xs text-alabaster outline-none focus:border-signal"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                        Tags &amp; SEO (separadas por vírgula)
                      </label>
                      <input
                        value={editTags}
                        onChange={(e) => setEditTags(e.target.value)}
                        className="w-full rounded-xl border border-white/12 bg-obsidian px-3 py-2 font-mono text-xs text-alabaster outline-none focus:border-signal"
                      />
                    </div>

                    {/* Smart Pricing Recommendations */}
                    <div>
                      <div className="mb-2 font-mono text-[10px] font-bold tracking-widest text-bronze-soft uppercase">
                        Precificação Inteligente Sugerida (Regras DUACE • BRL &amp; USD)
                      </div>
                      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                        {editPricing.map((pr, idx) => (
                          <div
                            key={pr.tierCode}
                            className="rounded-xl border border-white/10 bg-obsidian p-3 space-y-2"
                          >
                            <div className="font-mono text-[10px] font-bold text-signal">
                              {pr.tierCode}
                            </div>
                            <div className="grid grid-cols-2 gap-1.5">
                              <div>
                                <span className="text-[9px] text-muted-dark">BRL</span>
                                <input
                                  type="number"
                                  value={pr.recommendedBrl}
                                  onChange={(e) => {
                                    const next = [...editPricing];
                                    next[idx] = { ...pr, recommendedBrl: Number(e.target.value) };
                                    setEditPricing(next);
                                  }}
                                  className="w-full rounded border border-white/12 bg-graphite px-2 py-1 font-mono text-xs text-alabaster"
                                />
                              </div>
                              <div>
                                <span className="text-[9px] text-muted-dark">USD</span>
                                <input
                                  type="number"
                                  value={pr.recommendedUsd}
                                  onChange={(e) => {
                                    const next = [...editPricing];
                                    next[idx] = { ...pr, recommendedUsd: Number(e.target.value) };
                                    setEditPricing(next);
                                  }}
                                  className="w-full rounded border border-white/12 bg-graphite px-2 py-1 font-mono text-xs text-alabaster"
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Final Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                      <label className="inline-flex items-center gap-2 text-xs text-silver">
                        <input
                          type="checkbox"
                          checked={editWatermark}
                          onChange={(e) => setEditWatermark(e.target.checked)}
                          className="accent-signal"
                        />
                        <span>Preview com marca d&apos;água sonora (Master original permanece privado)</span>
                      </label>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={busyAction !== null}
                          onClick={handleSaveEdits}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-obsidian px-4 py-2.5 font-mono text-xs text-alabaster uppercase hover:border-alabaster"
                        >
                          <Save className="h-3.5 w-3.5" /> Salvar Rascunho
                        </button>
                        <button
                          type="button"
                          disabled={busyAction !== null}
                          onClick={() => handleAction("APPROVE_AND_PUBLISH")}
                          className="inline-flex items-center gap-2 rounded-xl bg-signal px-5 py-2.5 font-mono text-xs font-bold text-obsidian uppercase hover:bg-signal-hover disabled:opacity-50"
                        >
                          {busyAction === "APPROVE_AND_PUBLISH" ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Rocket className="h-3.5 w-3.5" />
                          )}
                          {activeProject.publishedProductId
                            ? `Atualizar ${AUDIO_KIND_LABEL[editAudioKind]} na Loja`
                            : `Confirmar & Vender ${AUDIO_KIND_LABEL[editAudioKind]}`}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Phase 8: AI Cover Generator, MP4 Music Video Visualizer & AI Content Manager */}
                  <AiBeatMediaStudio
                    project={activeProject}
                    ffmpegAvailable={Boolean(data.providersAvailability.ffmpegVisualizer)}
                    onUpdated={() => loadAll(activeProject.id)}
                    onFlash={flash}
                  />
                </>
              )}
            </div>
          </div>
        </>
      )}

      {/* ==================== SUB-TAB 2: AI COST CONTROL & PRIVACY (PARTE 13 & 14) ==================== */}
      {subTab === "costs" && settingsForm && (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-white/10 bg-graphite p-5">
              <div className="font-mono text-[10px] text-muted-dark uppercase">Consumo do Mês</div>
              <div className="mt-2 font-display text-3xl font-extrabold text-alabaster">
                US$ {data.costs.monthlySpendUsd.toFixed(4)}
              </div>
              <div className="mt-1 font-mono text-[10px] text-signal">
                {data.costs.budgetUsedPct}% do limite mensal (${data.costs.monthlyBudgetUsd})
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-graphite p-5">
              <div className="font-mono text-[10px] text-muted-dark uppercase">
                Custo Médio / Beat
              </div>
              <div className="mt-2 font-display text-3xl font-extrabold text-alabaster">
                US$ {data.costs.avgCostPerBeatUsd.toFixed(4)}
              </div>
              <div className="mt-1 font-mono text-[10px] text-emerald-300">
                DSP Local = US$ 0.0000
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-graphite p-5">
              <div className="font-mono text-[10px] text-muted-dark uppercase">
                Execuções no Mês
              </div>
              <div className="mt-2 font-display text-3xl font-extrabold text-alabaster">
                {data.costs.totalCallsThisMonth}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-graphite p-5">
              <div className="font-mono text-[10px] text-muted-dark uppercase">Provedores</div>
              <div className="mt-2 space-y-1 font-mono text-[10px]">
                <div className="text-emerald-300">● DSP Local Node.js (Ativo)</div>
                <div
                  className={
                    data.providersAvailability.geminiConfigured
                      ? "text-emerald-300"
                      : "text-muted-dark"
                  }
                >
                  ● Gemini API ({data.providersAvailability.geminiConfigured ? "Chave OK" : "Sem chave"})
                </div>
                <div
                  className={
                    data.providersAvailability.openaiConfigured
                      ? "text-emerald-300"
                      : "text-muted-dark"
                  }
                >
                  ● OpenAI API ({data.providersAvailability.openaiConfigured ? "Chave OK" : "Sem chave"})
                </div>
              </div>
            </div>
          </div>

          {/* Settings Form (Limits, Privacy Consent, Pricing Rules) */}
          <form
            onSubmit={handleSaveSettings}
            className="grid gap-6 rounded-2xl border border-white/10 bg-graphite p-6 lg:grid-cols-2"
          >
            <div className="space-y-4">
              <div className="flex items-center gap-2 font-mono text-xs font-bold text-signal uppercase">
                <Shield className="h-4 w-4" /> Limites Mensais &amp; Privacidade IP
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                    Limite Mensal (USD)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="1"
                    value={settingsForm.monthlyBudgetUsd}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, monthlyBudgetUsd: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-white/12 bg-obsidian px-3 py-2 font-mono text-xs text-alabaster"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                    Alerta em (%)
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={100}
                    value={settingsForm.alertThresholdPercent}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        alertThresholdPercent: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-white/12 bg-obsidian px-3 py-2 font-mono text-xs text-alabaster"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                  Provedor de Naming / Copy
                </label>
                <select
                  value={settingsForm.preferredLlmProvider}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      preferredLlmProvider: e.target.value as DbAiSettings["preferredLlmProvider"],
                    })
                  }
                  className="w-full rounded-xl border border-white/12 bg-obsidian px-3 py-2 font-mono text-xs text-alabaster"
                >
                  <option value="LOCAL_ONLY">LOCAL_ONLY — Motor Conceitual Grátis ($0.00)</option>
                  <option value="GEMINI">GEMINI — Google Gemini (requer GEMINI_API_KEY)</option>
                  <option value="OPENAI">OPENAI — OpenAI GPT-4o-mini (requer OPENAI_API_KEY)</option>
                </select>
              </div>

              <label className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-obsidian p-3.5 text-xs text-silver">
                <input
                  type="checkbox"
                  checked={settingsForm.allowExternalLlmMetadata}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      allowExternalLlmMetadata: e.target.checked,
                    })
                  }
                  className="mt-0.5 accent-signal"
                />
                <span>
                  Autorizar envio apenas de <strong>metadados técnicos</strong> (BPM, tom, gênero,
                  mood) ao provedor externo selecionado. <strong>Arquivos de áudio WAV/MP3 originais NUNCA são enviados.</strong>
                </span>
              </label>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-2 font-mono text-xs font-bold text-bronze-soft uppercase">
                <Cpu className="h-4 w-4" /> Regras Comerciais de Precificação
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                    Fator Alta Energia
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    min={0.5}
                    max={3}
                    value={settingsForm.pricingRules.highEnergyMultiplier}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        pricingRules: {
                          ...settingsForm.pricingRules,
                          highEnergyMultiplier: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full rounded-xl border border-white/12 bg-obsidian px-3 py-2 font-mono text-xs text-alabaster"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                    Bônus WAV (R$)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={settingsForm.pricingRules.wavMasterBonusBrl}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        pricingRules: {
                          ...settingsForm.pricingRules,
                          wavMasterBonusBrl: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full rounded-xl border border-white/12 bg-obsidian px-3 py-2 font-mono text-xs text-alabaster"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                    Fator Exclusive
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    min={0.5}
                    max={5}
                    value={settingsForm.pricingRules.exclusiveMultiplier}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        pricingRules: {
                          ...settingsForm.pricingRules,
                          exclusiveMultiplier: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full rounded-xl border border-white/12 bg-obsidian px-3 py-2 font-mono text-xs text-alabaster"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busyAction === "SETTINGS"}
                className="inline-flex items-center gap-2 rounded-xl bg-signal px-5 py-2.5 font-mono text-xs font-bold text-obsidian uppercase hover:bg-signal-hover"
              >
                <Save className="h-4 w-4" />
                {busyAction === "SETTINGS" ? "Salvando..." : "Salvar Limites & Regras"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

