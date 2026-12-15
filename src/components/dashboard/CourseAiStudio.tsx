"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  Bot,
  Captions,
  Check,
  CheckCircle2,
  Download,
  Film,
  FolderClock,
  GraduationCap,
  ImagePlus,
  Loader2,
  Plus,
  Rocket,
  Save,
  Scissors,
  Send,
  Sparkles,
  Upload,
  Wand2,
} from "lucide-react";
import type { CourseSubtitleCue, DbCourseDraft, DbCourseLesson } from "@/server/db";
import { CURATED_PHOTOS } from "@/data/duace";
import { useStore } from "@/lib/store-context";

type CourseStage = "UPLOAD" | "PROCESSING" | "CONFIRM";

const QUICK_AGENT_PROMPTS = [
  "Cortar mais as respirações e pausas",
  "Aumentar velocidade para 1.15x",
  "Cor cinematográfica e legenda amarela em negrito",
  "Queimar legenda laranja DUACE no vídeo",
  "Remover corte de silêncio e manter cor original",
];

export function CourseAiStudio({
  onCatalogChanged,
  onGoToCatalog,
  onNotify,
}: {
  onCatalogChanged: () => Promise<void> | void;
  onGoToCatalog: () => void;
  onNotify: (ok: boolean, text: string) => void;
}) {
  const { refreshCatalog } = useStore();
  const [courses, setCourses] = useState<DbCourseDraft[]>([]);
  const [whisperConfigured, setWhisperConfigured] = useState(false);
  const [activeCourse, setActiveCourse] = useState<DbCourseDraft | null>(null);
  const [stage, setStage] = useState<CourseStage>("UPLOAD");
  const [showDrafts, setShowDrafts] = useState(false);

  // Stage 1 config
  const [courseTitle, setCourseTitle] = useState("");
  const [needsAiEditing, setNeedsAiEditing] = useState(true);
  const [dragging, setDragging] = useState(false);

  // Stage 2 live sequential processing
  const [processingQueue, setProcessingQueue] = useState<
    { id: string; title: string; state: "WAITING" | "RUNNING" | "DONE" | "ERROR"; detail: string }[]
  >([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);

  // Stage 3 review + AI Editing Agent
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [previewVariant, setPreviewVariant] = useState<"EDITED" | "RAW">("EDITED");
  const [editLessonTitle, setEditLessonTitle] = useState("");
  const [editSubtitles, setEditSubtitles] = useState<CourseSubtitleCue[]>([]);
  const [showSubtitlesEditor, setShowSubtitlesEditor] = useState(false);
  const [agentPrompt, setAgentPrompt] = useState("");
  const [agentBusy, setAgentBusy] = useState(false);
  const [savingLesson, setSavingLesson] = useState(false);

  // Course final confirmation fields
  const [category, setCategory] = useState("Curso / Formação Musical");
  const [descriptionPt, setDescriptionPt] = useState("");
  const [priceBrl, setPriceBrl] = useState("297");
  const [priceUsd, setPriceUsd] = useState("69");
  const [promoPriceBrl, setPromoPriceBrl] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [uploadingCover, setUploadingCover] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const mp4InputRef = useRef<HTMLInputElement>(null);
  const addMoreInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const loadCourses = useCallback(async () => {
    const res = await fetch("/api/admin/courses", { cache: "no-store" });
    if (!res.ok) return;
    const d = await res.json();
    setCourses(d.courses || []);
    setWhisperConfigured(Boolean(d.aiCapabilities?.whisperTranscriptionConfigured));
  }, []);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const activeLesson: DbCourseLesson | null =
    activeCourse?.lessons.find((l) => l.id === selectedLessonId) ||
    activeCourse?.lessons[0] ||
    null;

  useEffect(() => {
    if (!activeCourse) return;
    setCourseTitle(activeCourse.title);
    setCategory(activeCourse.category || "Curso / Formação Musical");
    setDescriptionPt(activeCourse.descriptionPt || "");
    setPriceBrl(String(activeCourse.priceBrl ?? 297));
    setPriceUsd(String(activeCourse.priceUsd ?? 69));
    setPromoPriceBrl(activeCourse.promoPriceBrl ? String(activeCourse.promoPriceBrl) : "");
    setCoverUrl(activeCourse.coverUrl || "");
  }, [activeCourse?.id]);

  useEffect(() => {
    if (!activeLesson) return;
    setEditLessonTitle(activeLesson.title);
    setEditSubtitles(activeLesson.subtitles || []);
    setPreviewVariant("EDITED");
  }, [activeLesson?.id, activeLesson?.updatedAt]);

  // Upload MP4 files + process ONE BY ONE with live loading feedback
  const handleUploadAndProcessLessons = async (
    fileList: FileList | File[],
    existingCourseId?: string
  ) => {
    const mp4Files = Array.from(fileList).filter((f) =>
      f.name.toLowerCase().endsWith(".mp4")
    );
    if (mp4Files.length === 0) {
      onNotify(false, "Envie arquivos de videoaula no formato .MP4.");
      return;
    }

    setUploadingFiles(true);
    setStage("PROCESSING");
    setProcessingQueue(
      mp4Files.map((f, idx) => ({
        id: `tmp-${idx}`,
        title: f.name,
        state: "WAITING",
        detail: "Enviando vídeo MP4...",
      }))
    );

    try {
      let targetCourseId = existingCourseId || activeCourse?.id;
      if (!targetCourseId) {
        const autoCourseName =
          courseTitle.trim() ||
          `Curso ${mp4Files[0].name.replace(/\.mp4$/i, "").replace(/[_-]+/g, " ").slice(0, 42)}`;
        const createRes = await fetch("/api/admin/courses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: autoCourseName,
            needsAiEditing,
            priceBrl: Number(priceBrl) || 297,
            priceUsd: Number(priceUsd) || 69,
          }),
        });
        const createdData = await createRes.json();
        if (!createRes.ok) {
          setStage("UPLOAD");
          onNotify(false, createdData.error || "Erro ao criar rascunho do curso.");
          return;
        }
        targetCourseId = createdData.course.id;
        setActiveCourse(createdData.course);
      }

      // Upload all selected MP4 files
      const fd = new FormData();
      fd.append("mode", needsAiEditing ? "RAW_TO_EDIT" : "READY_UPLOAD");
      for (const f of mp4Files) fd.append("files", f);

      const upRes = await fetch(`/api/admin/courses/${targetCourseId}/lessons/upload`, {
        method: "POST",
        body: fd,
      });
      const upData = await upRes.json();
      setUploadingFiles(false);

      if (!upRes.ok) {
        setStage(existingCourseId ? "CONFIRM" : "UPLOAD");
        onNotify(false, upData.error || "Erro no upload das videoaulas.");
        return;
      }

      const uploadedLessons: DbCourseLesson[] = upData.lessons || [];
      setProcessingQueue(
        uploadedLessons.map((l) => ({
          id: l.id,
          title: l.title,
          state: "WAITING",
          detail: needsAiEditing
            ? "Na fila — corte de respirações, cor, áudio e legendas"
            : "Na fila — nomeação automática e legendas",
        }))
      );

      // Process each lesson ONE BY ONE so user watches real FFmpeg progress per lesson
      let latestCourse: DbCourseDraft | null = null;
      for (let i = 0; i < uploadedLessons.length; i++) {
        const lsn = uploadedLessons[i];
        setProcessingQueue((prev) =>
          prev.map((q) =>
            q.id === lsn.id
              ? {
                  ...q,
                  state: "RUNNING",
                  detail: needsAiEditing
                    ? "Cortando respirações, destacando pontos-chave, legendando e editando vídeo..."
                    : "Analisando falas e gerando legendas (.SRT / .VTT)...",
                }
              : q
          )
        );

        const procRes = await fetch(
          `/api/admin/courses/${targetCourseId}/lessons/${lsn.id}/process`,
          { method: "POST" }
        );
        const procData = await procRes.json();

        if (!procRes.ok) {
          setProcessingQueue((prev) =>
            prev.map((q) =>
              q.id === lsn.id
                ? { ...q, state: "ERROR", detail: procData.error || "Falha no processamento" }
                : q
            )
          );
        } else {
          latestCourse = procData.course;
          const processed: DbCourseLesson = procData.lesson;
          setProcessingQueue((prev) =>
            prev.map((q) =>
              q.id === lsn.id
                ? {
                    ...q,
                    title: processed.title,
                    state: "DONE",
                    detail:
                      processed.mode === "RAW_TO_EDIT"
                        ? `Editada (${processed.durationSec}s → ${processed.editedDurationSec}s • ${processed.silencesRemovedCount} pausas cortadas • ${processed.subtitles.length} legendas)`
                        : `Nomeada & legendada (${processed.subtitles.length} legendas sincronizadas)`,
                  }
                : q
            )
          );
        }
      }

      await loadCourses();
      if (latestCourse) {
        setActiveCourse(latestCourse);
        setSelectedLessonId(uploadedLessons[0]?.id || latestCourse.lessons[0]?.id || null);
      }

      onNotify(
        true,
        `${uploadedLessons.length} ${
          uploadedLessons.length === 1 ? "aula processada" : "aulas processadas"
        }! Confira a edição e ajuste com o Agente IA se quiser.`
      );
      setTimeout(() => setStage("CONFIRM"), 450);
    } catch {
      setUploadingFiles(false);
      setStage(existingCourseId ? "CONFIRM" : "UPLOAD");
      onNotify(false, "Erro de rede ao enviar aulas.");
    }
  };

  // Send instruction to AI Video Editing Agent
  const handleRunAgent = async (promptOverride?: string) => {
    const instruction = (promptOverride ?? agentPrompt).trim();
    if (!instruction || !activeCourse || !activeLesson) return;

    setAgentBusy(true);
    if (!promptOverride) setAgentPrompt("");
    try {
      const res = await fetch(
        `/api/admin/courses/${activeCourse.id}/lessons/${activeLesson.id}/agent`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ instruction }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        onNotify(false, data.error || "O Agente IA não conseguiu aplicar a modificação.");
        return;
      }

      const updatedLesson: DbCourseLesson = data.lesson;
      setActiveCourse((prev) =>
        prev
          ? {
              ...prev,
              lessons: prev.lessons.map((l) =>
                l.id === updatedLesson.id ? updatedLesson : l
              ),
            }
          : prev
      );
      setPreviewVariant("EDITED");
      onNotify(true, `Agente IA aplicou: ${data.changesSummary}`);
    } catch {
      onNotify(false, "Erro de rede ao falar com o Agente IA.");
    } finally {
      setAgentBusy(false);
    }
  };

  const handleSaveManualLesson = async () => {
    if (!activeCourse || !activeLesson) return;
    setSavingLesson(true);
    try {
      const res = await fetch(
        `/api/admin/courses/${activeCourse.id}/lessons/${activeLesson.id}/agent`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: editLessonTitle,
            subtitles: editSubtitles,
            rerender: activeLesson.editSpec.burnSubtitles,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        onNotify(false, data.error || "Erro ao salvar aula.");
        return;
      }
      const updatedLesson: DbCourseLesson = data.lesson;
      setActiveCourse((prev) =>
        prev
          ? {
              ...prev,
              lessons: prev.lessons.map((l) =>
                l.id === updatedLesson.id ? updatedLesson : l
              ),
            }
          : prev
      );
      onNotify(true, `Aula "${updatedLesson.title}" e legendas salvas!`);
    } finally {
      setSavingLesson(false);
    }
  };

  const handleUploadCover = async (file: File) => {
    setUploadingCover(true);
    try {
      const fd = new FormData();
      fd.append("kind", "cover");
      fd.append("file", file);
      const res = await fetch("/api/admin/uploads", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) return onNotify(false, data.error || "Erro ao subir capa.");
      setCoverUrl(data.url);
      onNotify(true, "Capa do curso atualizada.");
    } finally {
      setUploadingCover(false);
    }
  };

  const handlePublishCourse = async (publishNow: boolean) => {
    if (!activeCourse) return;
    setPublishing(true);
    try {
      const res = await fetch(`/api/admin/courses/${activeCourse.id}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: courseTitle.trim() || activeCourse.title,
          category: category.trim() || "Curso / Formação",
          descriptionPt: descriptionPt.trim(),
          priceBrl: Number(priceBrl) || 0,
          priceUsd: Number(priceUsd) || 0,
          promoPriceBrl: promoPriceBrl ? Number(promoPriceBrl) : null,
          coverUrl: coverUrl || null,
          published: publishNow,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(false, data.error || "Não foi possível publicar o curso.");
        return;
      }
      setActiveCourse(data.course);
      await refreshCatalog();
      await onCatalogChanged();
      await loadCourses();
      onNotify(
        true,
        publishNow
          ? `Curso "${data.product.title}" publicado agora na Minha Loja!`
          : `Curso "${data.product.title}" salvo como rascunho.`
      );
    } finally {
      setPublishing(false);
    }
  };

  const doneCount = processingQueue.filter((q) => q.state === "DONE").length;
  const totalQueue = Math.max(1, processingQueue.length);
  const queuePct = uploadingFiles ? 15 : Math.round((doneCount / totalQueue) * 100);

  return (
    <div className="space-y-4">
      {/* Compact 3-Step Indicator Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#0D0D0F] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {[
            { id: "UPLOAD" as CourseStage, num: "1", label: "Subir Aulas MP4" },
            { id: "PROCESSING" as CourseStage, num: "2", label: "Edição & Legendas IA" },
            { id: "CONFIRM" as CourseStage, num: "3", label: "Revisar c/ Agente IA & Publicar" },
          ].map((s, idx) => {
            const isCurrent = stage === s.id;
            const isDone =
              (stage === "PROCESSING" && idx === 0) ||
              (stage === "CONFIRM" && idx < 2);
            return (
              <React.Fragment key={s.id}>
                <div
                  className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-medium ${
                    isCurrent
                      ? "border border-signal/35 bg-signal/15 text-signal"
                      : isDone
                        ? "border border-emerald-500/25 bg-emerald-500/10 text-emerald-300"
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

        {courses.length > 0 && stage !== "PROCESSING" && (
          <button
            type="button"
            onClick={() => setShowDrafts((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#141417] px-3 py-1.5 text-[11px] font-medium text-[#A1A1AA] hover:border-white/20 hover:text-[#FAFAFA]"
          >
            <FolderClock className="h-3.5 w-3.5" />
            Cursos salvos ({courses.length})
          </button>
        )}
      </div>

      {/* Saved Courses Drawer */}
      {showDrafts && courses.length > 0 && (
        <div className="rounded-2xl border border-white/[0.08] bg-[#111113] p-4">
          <div className="mb-2.5 flex items-center justify-between text-xs">
            <span className="font-semibold text-[#FAFAFA]">Rascunhos &amp; Cursos em edição</span>
            <button
              type="button"
              onClick={() => setShowDrafts(false)}
              className="text-[11px] text-[#71717A] hover:text-[#FAFAFA]"
            >
              Fechar
            </button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setActiveCourse(c);
                  setSelectedLessonId(c.lessons[0]?.id || null);
                  setStage(c.lessons.length > 0 ? "CONFIRM" : "UPLOAD");
                  setShowDrafts(false);
                }}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-[#0B0B0D] px-3 py-2.5 text-left hover:border-signal/50"
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-[#FAFAFA]">{c.title}</div>
                  <div className="mt-0.5 font-mono text-[10px] text-[#71717A]">
                    {c.lessons.length} aula(s) MP4 • R$ {c.priceBrl}
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[9px] uppercase ${
                    c.status === "PUBLISHED"
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "bg-signal/15 text-signal"
                  }`}
                >
                  {c.status === "PUBLISHED" ? "Publicado" : "Revisar"}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ==================== STAGE 1: UPLOAD MP4 LESSONS ==================== */}
      {stage === "UPLOAD" && (
        <div className="space-y-4">
          {/* Choice: Send Raw Videos for Full AI Editing vs Already Edited */}
          <div className="grid gap-3 md:grid-cols-2">
            <button
              type="button"
              onClick={() => setNeedsAiEditing(true)}
              className={`flex items-start gap-3.5 rounded-2xl border p-4 text-left transition-all ${
                needsAiEditing
                  ? "border-signal/60 bg-[#141210] shadow-[0_0_0_1px_rgba(255,107,0,0.22)]"
                  : "border-white/[0.08] bg-[#111113] hover:border-white/[0.16]"
              }`}
            >
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                  needsAiEditing ? "bg-signal text-[#09090B]" : "bg-[#18181B] text-signal"
                }`}
              >
                <Scissors className="h-5 w-5" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-[#FAFAFA]">
                    Mandar Vídeos Crus para Edição Completa IA
                  </span>
                  <span className="rounded-full bg-signal/15 px-2 py-0.5 font-mono text-[9px] font-semibold text-signal uppercase">
                    Recomendado
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#A1A1AA]">
                  Corta respirações e silêncios automaticamente, destaca os detalhes importantes, normaliza o áudio, trata a cor, nomeia cada aula e cria as legendas uma por uma.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setNeedsAiEditing(false)}
              className={`flex items-start gap-3.5 rounded-2xl border p-4 text-left transition-all ${
                !needsAiEditing
                  ? "border-white/[0.22] bg-[#16161A]"
                  : "border-white/[0.08] bg-[#111113] hover:border-white/[0.16]"
              }`}
            >
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                  !needsAiEditing ? "bg-[#FAFAFA] text-[#09090B]" : "bg-[#18181B] text-[#A1A1AA]"
                }`}
              >
                <Captions className="h-5 w-5" />
              </span>
              <div>
                <div className="text-sm font-semibold text-[#FAFAFA]">
                  Aulas Já Editadas (Nomear &amp; Legendar)
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#71717A]">
                  Mantém seus vídeos MP4 como estão, nomeia as aulas automaticamente a partir dos arquivos e gera legendas prontas (.SRT / .VTT).
                </p>
              </div>
            </button>
          </div>

          {/* Optional Course Title + MP4 Drag & Drop Zone */}
          <div className="rounded-3xl border border-white/[0.08] bg-[#111113] p-5 sm:p-6 space-y-5">
            <div className="max-w-lg">
              <label className="mb-1.5 block text-xs font-medium text-[#D4D4D8]">
                Nome do Curso (você pode ajustar na confirmação final)
              </label>
              <input
                value={courseTitle}
                onChange={(e) => setCourseTitle(e.target.value)}
                placeholder="Ex.: Masterclass Produção, Mixagem & Carreira DUACE"
                className="w-full rounded-xl border border-white/[0.1] bg-[#0B0B0D] px-3.5 py-2.5 text-sm text-[#FAFAFA] placeholder-[#52525B] outline-none focus:border-signal/60"
              />
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                if (e.dataTransfer.files?.length) handleUploadAndProcessLessons(e.dataTransfer.files);
              }}
              onClick={() => mp4InputRef.current?.click()}
              className={`group cursor-pointer rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-all ${
                dragging
                  ? "border-signal bg-signal/10"
                  : "border-white/[0.12] bg-[#0B0B0D] hover:border-signal/60"
              }`}
            >
              <input
                ref={mp4InputRef}
                type="file"
                accept=".mp4,video/mp4"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.length) handleUploadAndProcessLessons(e.target.files);
                  e.target.value = "";
                }}
              />
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-signal/35 bg-signal/15 text-signal transition-transform group-hover:scale-105">
                <Film className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-sans text-lg font-semibold text-[#FAFAFA]">
                Arraste todas as videoaulas em .MP4 aqui
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#A1A1AA]">
                {needsAiEditing
                  ? "Envie os vídeos crus — cada aula será nomeada, cortada (sem respirações), legendada e editada uma por uma com loading ao vivo."
                  : "Envie suas aulas em MP4 — cada aula será nomeada automaticamente e legendada uma por uma."}
              </p>
              <div className="mt-5">
                <span className="inline-flex items-center gap-2 rounded-full bg-signal px-6 py-2.5 text-xs font-bold text-[#09090B]">
                  <Upload className="h-3.5 w-3.5" /> Selecionar Aulas MP4
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== STAGE 2: SEQUENTIAL LESSON-BY-LESSON LOADING ==================== */}
      {stage === "PROCESSING" && (
        <div className="rounded-3xl border border-white/[0.08] bg-[#111113] p-6 sm:p-8">
          <div className="mx-auto max-w-2xl space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-signal/15 text-signal">
                  <Loader2 className="h-5 w-5 animate-spin" />
                </span>
                <div>
                  <h3 className="font-sans text-base font-semibold text-[#FAFAFA]">
                    {uploadingFiles
                      ? "Subindo videoaulas MP4..."
                      : `Processando aulas uma por uma (${doneCount}/${processingQueue.length})`}
                  </h3>
                  <p className="text-xs text-[#71717A]">
                    {needsAiEditing
                      ? "FFmpeg cortando respirações, normalizando voz, ajustando cor e gerando legendas reais"
                      : "Analisando áudio, nomeando aulas e sincronizando legendas"}
                  </p>
                </div>
              </div>
              <span className="font-mono text-sm font-bold text-signal tabular-nums">
                {queuePct}%
              </span>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-[#0B0B0D]">
              <motion.div
                className="h-full rounded-full bg-signal"
                initial={{ width: "8%" }}
                animate={{ width: `${Math.max(10, queuePct)}%` }}
                transition={{ duration: 0.35 }}
              />
            </div>

            <div className="space-y-2.5">
              {processingQueue.map((item, idx) => (
                <div
                  key={item.id}
                  className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-xs transition-all ${
                    item.state === "DONE"
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                      : item.state === "RUNNING"
                        ? "border-signal/45 bg-signal/10 text-[#FAFAFA]"
                        : item.state === "ERROR"
                          ? "border-red-500/35 bg-red-500/10 text-red-200"
                          : "border-white/[0.06] bg-[#0B0B0D] text-[#71717A]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-black/30 font-mono text-[10px]">
                      {item.state === "DONE" ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      ) : item.state === "RUNNING" ? (
                        <Loader2 className="h-4 w-4 animate-spin text-signal" />
                      ) : item.state === "ERROR" ? (
                        <AlertTriangle className="h-4 w-4 text-red-400" />
                      ) : (
                        idx + 1
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate font-semibold">{item.title}</div>
                      <div className="mt-0.5 text-[11px] opacity-85">{item.detail}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== STAGE 3: FINAL CONFIRMATION + AI EDITING AGENT ==================== */}
      {stage === "CONFIRM" && activeCourse && (
        <div className="space-y-5">
          {/* Lesson Selector Strip + Add More MP4 */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#111113] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setActiveCourse(null);
                    setCourseTitle("");
                    setStage("UPLOAD");
                  }}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.1] bg-[#0B0B0D] text-[#A1A1AA] hover:text-[#FAFAFA]"
                  title="Criar outro curso"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <div>
                  <h3 className="text-sm font-semibold text-[#FAFAFA]">
                    Aulas Editadas &amp; Legendadas ({activeCourse.lessons.length})
                  </h3>
                  <p className="text-[11px] text-[#71717A]">
                    Selecione qualquer aula para assistir à edição, editar legendas ou pedir ajustes ao Agente IA
                  </p>
                </div>
              </div>

              <div>
                <input
                  ref={addMoreInputRef}
                  type="file"
                  accept=".mp4,video/mp4"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      handleUploadAndProcessLessons(e.target.files, activeCourse.id);
                    }
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => addMoreInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.12] bg-[#18181B] px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-signal/60"
                >
                  <Plus className="h-3.5 w-3.5 text-signal" /> Adicionar Aulas MP4
                </button>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {activeCourse.lessons.map((l) => {
                const selected = activeLesson?.id === l.id;
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setSelectedLessonId(l.id)}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-all ${
                      selected
                        ? "border-signal bg-signal/15 text-[#FAFAFA] font-semibold"
                        : "border-white/[0.08] bg-[#0B0B0D] text-[#A1A1AA] hover:border-white/20 hover:text-[#FAFAFA]"
                    }`}
                  >
                    <CheckCircle2
                      className={`h-3.5 w-3.5 shrink-0 ${
                        l.status === "READY" ? "text-emerald-400" : "text-amber-400"
                      }`}
                    />
                    <span className="max-w-[210px] truncate">{l.title}</span>
                    <span className="font-mono text-[10px] text-[#71717A]">
                      {Math.round(l.editedDurationSec ?? l.durationSec)}s
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2-Column Review Studio: Video Player + AI Editing Agent */}
          {activeLesson && (
            <div className="grid gap-5 lg:grid-cols-12">
              {/* Left 7 cols: Real Video Player, Raw vs Edited Toggle, Title & Subtitles */}
              <div className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#111113] p-4 sm:p-5 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex rounded-xl border border-white/[0.08] bg-[#0B0B0D] p-1 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setPreviewVariant("EDITED")}
                      className={`rounded-lg px-3 py-1 font-semibold transition-colors ${
                        previewVariant === "EDITED"
                          ? "bg-signal text-[#09090B]"
                          : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                      }`}
                    >
                      Vídeo Editado (IA)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewVariant("RAW")}
                      className={`rounded-lg px-3 py-1 font-semibold transition-colors ${
                        previewVariant === "RAW"
                          ? "bg-[#FAFAFA] text-[#09090B]"
                          : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                      }`}
                    >
                      Original Cru
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
                    <span className="rounded-lg bg-white/[0.06] px-2 py-1 text-[#D4D4D8]">
                      {activeLesson.durationSec}s → {activeLesson.editedDurationSec ?? activeLesson.durationSec}s
                    </span>
                    {activeLesson.timeSavedSec > 0 && (
                      <span className="rounded-lg bg-emerald-500/15 px-2 py-1 text-emerald-300">
                        -{activeLesson.timeSavedSec}s respirações
                      </span>
                    )}
                    <span className="rounded-lg bg-signal/15 px-2 py-1 text-signal">
                      {activeLesson.editSpec.playbackSpeed}x • {activeLesson.editSpec.colorGrade}
                    </span>
                  </div>
                </div>

                {/* Real HTML5 Video Player with Synced VTT Subtitles */}
                <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-black aspect-video">
                  <video
                    key={`${activeLesson.id}-${previewVariant}-${activeLesson.editedPreviewUrl}`}
                    controls
                    playsInline
                    className="h-full w-full object-contain"
                    src={
                      previewVariant === "EDITED" && activeLesson.editedPreviewUrl
                        ? activeLesson.editedPreviewUrl
                        : activeLesson.rawPreviewUrl
                    }
                  >
                    {activeLesson.subtitleVttUrl && (
                      <track
                        kind="subtitles"
                        srcLang="pt"
                        label="Português"
                        src={activeLesson.subtitleVttUrl}
                        default
                      />
                    )}
                  </video>
                  {agentBusy && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/75 backdrop-blur-sm">
                      <Loader2 className="h-7 w-7 animate-spin text-signal" />
                      <span className="text-xs font-semibold text-[#FAFAFA]">
                        Agente IA aplicando edição no FFmpeg...
                      </span>
                    </div>
                  )}
                </div>

                {/* Editable Lesson Title & Subtitle Tools */}
                <div className="flex flex-wrap items-end gap-2.5">
                  <div className="min-w-0 flex-1">
                    <label className="mb-1 block text-[11px] text-[#71717A]">
                      Nome da Aula (gerado automaticamente — editável)
                    </label>
                    <input
                      value={editLessonTitle}
                      onChange={(e) => setEditLessonTitle(e.target.value)}
                      className="w-full rounded-xl border border-white/[0.1] bg-[#0B0B0D] px-3 py-2 text-xs font-semibold text-[#FAFAFA] outline-none focus:border-signal"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={savingLesson}
                    onClick={handleSaveManualLesson}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#FAFAFA] px-3.5 py-2 text-xs font-semibold text-[#09090B] hover:bg-white disabled:opacity-50"
                  >
                    {savingLesson ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Save className="h-3.5 w-3.5" />
                    )}
                    Salvar Aula
                  </button>
                </div>

                {/* Subtitles Accordion & SRT Download */}
                <div className="rounded-xl border border-white/[0.07] bg-[#0B0B0D] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setShowSubtitlesEditor((v) => !v)}
                      className="inline-flex items-center gap-2 text-xs font-semibold text-[#FAFAFA]"
                    >
                      <Captions className="h-4 w-4 text-signal" />
                      Legendas ({editSubtitles.length} blocos) —{" "}
                      <span className="font-normal text-[#71717A]">
                        {activeLesson.subtitleEngine === "WHISPER_API"
                          ? "Transcrição Whisper IA"
                          : whisperConfigured
                            ? "Sincronizadas"
                            : "Sincronizadas por fala local (editáveis)"}
                      </span>
                    </button>
                    {activeLesson.subtitleSrtUrl && (
                      <a
                        href={activeLesson.subtitleSrtUrl}
                        download={`${activeLesson.title}.srt`}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/[0.1] bg-[#161619] px-2.5 py-1 font-mono text-[10px] text-[#D4D4D8] hover:text-signal"
                      >
                        <Download className="h-3 w-3" /> Baixar .SRT
                      </a>
                    )}
                  </div>

                  {showSubtitlesEditor && (
                    <div className="mt-3 max-h-52 space-y-2 overflow-y-auto pr-1">
                      {editSubtitles.map((cue, idx) => (
                        <div key={cue.index} className="flex items-center gap-2">
                          <span className="w-16 shrink-0 font-mono text-[10px] text-[#71717A]">
                            {cue.startSec.toFixed(1)}s
                          </span>
                          <input
                            value={cue.text}
                            onChange={(e) => {
                              const next = [...editSubtitles];
                              next[idx] = { ...cue, text: e.target.value };
                              setEditSubtitles(next);
                            }}
                            className="w-full rounded-lg border border-white/[0.08] bg-[#141417] px-2.5 py-1.5 text-xs text-[#FAFAFA]"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right 5 cols: AI VIDEO EDITING AGENT */}
              <div className="flex flex-col justify-between rounded-2xl border border-signal/30 bg-[#111113] p-4 sm:p-5 lg:col-span-5">
                <div>
                  <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] pb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-signal/15 text-signal">
                        <Bot className="h-5 w-5" />
                      </span>
                      <div>
                        <h4 className="text-sm font-semibold text-[#FAFAFA]">
                          Agente de Edição IA
                        </h4>
                        <p className="text-[11px] text-[#71717A]">
                          Peça qualquer ajuste — ele re-edita o vídeo na hora
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[9px] font-semibold text-emerald-300">
                      <Wand2 className="h-2.5 w-2.5" /> FFmpeg Real
                    </span>
                  </div>

                  {/* Conversation History */}
                  <div className="mt-3 max-h-[250px] space-y-2.5 overflow-y-auto pr-1">
                    {activeLesson.agentHistory.length === 0 ? (
                      <div className="rounded-xl border border-white/[0.06] bg-[#0B0B0D] p-3.5 text-xs leading-relaxed text-[#A1A1AA]">
                        <Sparkles className="mb-1.5 h-4 w-4 text-signal" />
                        Olá! Já finalizei a primeira edição desta aula. Diga exatamente o que quer modificar — cortes de respiração, velocidade, cor, zoom, legendas fixas no vídeo ou renomear a aula.
                      </div>
                    ) : (
                      activeLesson.agentHistory.map((msg) => (
                        <div
                          key={msg.id}
                          className={`rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                            msg.role === "user"
                              ? "ml-6 bg-signal/15 text-[#FAFAFA] border border-signal/30"
                              : "mr-4 bg-[#0B0B0D] text-[#D4D4D8] border border-white/[0.07]"
                          }`}
                        >
                          <div>{msg.text}</div>
                          {msg.changesSummary && (
                            <div className="mt-1.5 font-mono text-[10px] text-signal">
                              ✓ {msg.changesSummary}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  {/* Quick Prompt Chips */}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {QUICK_AGENT_PROMPTS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        disabled={agentBusy}
                        onClick={() => handleRunAgent(q)}
                        className="rounded-full border border-white/[0.09] bg-[#0B0B0D] px-2.5 py-1 text-[10px] text-[#A1A1AA] transition-colors hover:border-signal/50 hover:text-[#FAFAFA] disabled:opacity-50"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Chat Prompt Input */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleRunAgent();
                  }}
                  className="mt-4 flex items-center gap-2 border-t border-white/[0.07] pt-3"
                >
                  <input
                    value={agentPrompt}
                    onChange={(e) => setAgentPrompt(e.target.value)}
                    disabled={agentBusy}
                    placeholder="Ex.: corte os primeiros 3s e coloque legenda amarela..."
                    className="min-w-0 flex-1 rounded-xl border border-white/[0.12] bg-[#0B0B0D] px-3 py-2.5 text-xs text-[#FAFAFA] placeholder-[#52525B] outline-none focus:border-signal"
                  />
                  <button
                    type="submit"
                    disabled={agentBusy || !agentPrompt.trim()}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-signal text-[#09090B] hover:bg-signal-hover disabled:opacity-40"
                    title="Enviar comando ao Agente IA"
                  >
                    {agentBusy ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* Final Course Details & Confirm Publish Card */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#111113] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] pb-3">
              <div className="flex items-center gap-2.5">
                <GraduationCap className="h-5 w-5 text-signal" />
                <div>
                  <h4 className="text-sm font-semibold text-[#FAFAFA]">
                    Confirmação Final do Curso para Venda na Loja
                  </h4>
                  <p className="text-[11px] text-[#71717A]">
                    Confira título, capa, descrição e valores — tudo certo? Clique em Publicar Agora.
                  </p>
                </div>
              </div>
              {activeCourse.publishedProductId && (
                <button
                  type="button"
                  onClick={onGoToCatalog}
                  className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300"
                >
                  ✓ Publicado • Ver no Catálogo
                </button>
              )}
            </div>

            <div className="grid gap-4 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-7">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] text-[#71717A]">Nome do Curso</label>
                    <input
                      value={courseTitle}
                      onChange={(e) => setCourseTitle(e.target.value)}
                      className="w-full rounded-xl border border-white/[0.1] bg-[#0B0B0D] px-3 py-2 text-xs font-semibold text-[#FAFAFA]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-[#71717A]">Categoria</label>
                    <input
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full rounded-xl border border-white/[0.1] bg-[#0B0B0D] px-3 py-2 text-xs text-[#FAFAFA]"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-[#71717A]">
                    Descrição do Curso (opcional — gera resumo automático das aulas se vazio)
                  </label>
                  <textarea
                    rows={3}
                    value={descriptionPt}
                    onChange={(e) => setDescriptionPt(e.target.value)}
                    placeholder="O que o aluno vai dominar com estas aulas..."
                    className="w-full rounded-xl border border-white/[0.1] bg-[#0B0B0D] p-3 text-xs text-[#FAFAFA]"
                  />
                </div>
              </div>

              <div className="space-y-3 lg:col-span-5">
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="mb-1 block text-[11px] text-[#71717A]">Preço (R$)</label>
                    <input
                      type="number"
                      value={priceBrl}
                      onChange={(e) => setPriceBrl(e.target.value)}
                      className="w-full rounded-xl border border-white/[0.1] bg-[#0B0B0D] px-3 py-2 font-mono text-xs font-semibold text-[#FAFAFA]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-[#71717A]">Global (US$)</label>
                    <input
                      type="number"
                      value={priceUsd}
                      onChange={(e) => setPriceUsd(e.target.value)}
                      className="w-full rounded-xl border border-white/[0.1] bg-[#0B0B0D] px-3 py-2 font-mono text-xs font-semibold text-[#FAFAFA]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-[#71717A]">Promo (R$)</label>
                    <input
                      type="number"
                      value={promoPriceBrl}
                      onChange={(e) => setPromoPriceBrl(e.target.value)}
                      placeholder="Opc."
                      className="w-full rounded-xl border border-white/[0.08] bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-[#FAFAFA]"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#0B0B0D] p-3">
                  <div className="flex items-center gap-2.5">
                    <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-[#161619]">
                      <Image
                        src={coverUrl || CURATED_PHOTOS.heroLedMono}
                        alt="Capa do curso"
                        fill
                        sizes="44px"
                        className="object-cover"
                      />
                    </div>
                    <div className="text-xs">
                      <div className="font-semibold text-[#FAFAFA]">Capa do Curso</div>
                      <div className="text-[10px] text-[#71717A]">
                        {coverUrl ? "Capa enviada" : "JPG, PNG ou WebP"}
                      </div>
                    </div>
                  </div>
                  <input
                    ref={coverInputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadCover(f);
                      e.target.value = "";
                    }}
                  />
                  <button
                    type="button"
                    disabled={uploadingCover}
                    onClick={() => coverInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#18181B] px-3 py-1.5 text-xs text-[#FAFAFA]"
                  >
                    <ImagePlus className="h-3.5 w-3.5" /> Capa
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-white/[0.07] pt-4">
              <button
                type="button"
                disabled={publishing}
                onClick={() => handlePublishCourse(false)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.12] bg-[#18181B] px-4 py-2.5 text-xs font-semibold text-[#FAFAFA]"
              >
                <Save className="h-3.5 w-3.5" /> Salvar Rascunho
              </button>
              <button
                type="button"
                disabled={publishing}
                onClick={() => handlePublishCourse(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-signal px-6 py-2.5 text-xs font-bold text-[#09090B] hover:bg-signal-hover disabled:opacity-50"
              >
                {publishing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Rocket className="h-4 w-4" />
                )}
                {activeCourse.publishedProductId ? "Atualizar Curso na Loja" : "Publicar Agora"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

