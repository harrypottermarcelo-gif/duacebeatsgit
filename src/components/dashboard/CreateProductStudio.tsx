"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import {
  BookOpen,
  Check,
  CheckCircle2,
  Cpu,
  Disc3,
  FolderArchive,
  GraduationCap,
  ImagePlus,
  Loader2,
  Music2,
  PenLine,
  Rocket,
  Sliders,
  Sparkles,
  Upload,
  Zap,
} from "lucide-react";
import { AiBeatManagerPanel } from "@/components/dashboard/AiBeatManagerPanel";
import { CourseAiStudio } from "@/components/dashboard/CourseAiStudio";
import { CURATED_PHOTOS } from "@/data/duace";
import { useStore } from "@/lib/store-context";
import type { BeatAudioKind } from "@/server/db";

export type CreateProductMode =
  | "INSTRUMENTALS"
  | "EBOOK"
  | "COURSE"
  | "DRUMKIT_PACK"
  | "PRESET"
  | "PLUGIN";

export type InstrumentalToolMode = "MANUAL" | "FAST_BEAT";

interface DigitalPresetConfig {
  mode: Exclude<CreateProductMode, "INSTRUMENTALS">;
  dbType: "EBOOK" | "COURSE" | "SOUND_KIT" | "SAMPLE_PACK" | "PRESET" | "PLUGIN";
  label: string;
  shortLabel: string;
  subtitle: string;
  defaultCategory: string;
  defaultPriceBrl: string;
  defaultPriceUsd: string;
  defaultLicense: string;
  specLabel: string;
  specPlaceholder: string;
  titlePlaceholder: string;
  descPlaceholder: string;
  acceptAttr: string;
  acceptHint: string;
  icon: React.ReactNode;
}

const AUDIO_KIND_CARDS: {
  id: BeatAudioKind;
  label: string;
  hint: string;
  defaultCategory: string;
  defaultLicense: string;
  defaultPriceBrl: string;
  defaultPriceUsd: string;
}[] = [
  {
    id: "INSTRUMENTAL",
    label: "Instrumental / Beat",
    hint: "Licenças Basic, Premium, Unlimited & Exclusive",
    defaultCategory: "Trap / Urban",
    defaultLicense: "Basic / Premium / Unlimited / Exclusive",
    defaultPriceBrl: "149",
    defaultPriceUsd: "35",
  },
  {
    id: "TRILHA",
    label: "Trilha Sonora",
    hint: "Audiovisual, cinema, games & sync",
    defaultCategory: "Trilha Sonora / Sync",
    defaultLicense: "Licença Sync / Trilha Audiovisual",
    defaultPriceBrl: "390",
    defaultPriceUsd: "89",
  },
  {
    id: "JINGLE",
    label: "Jingle Comercial",
    hint: "Vinheta, campanha publicitária & marca",
    defaultCategory: "Jingle Comercial",
    defaultLicense: "Licença Comercial / Exclusiva de Jingle",
    defaultPriceBrl: "490",
    defaultPriceUsd: "110",
  },
];

const DIGITAL_CONFIGS: DigitalPresetConfig[] = [
  {
    mode: "EBOOK",
    dbType: "EBOOK",
    label: "E-books",
    shortLabel: "E-book",
    subtitle: "Guias, métodos e apostilas em PDF / EPUB",
    defaultCategory: "E-book / Produção Musical",
    defaultPriceBrl: "67",
    defaultPriceUsd: "19",
    defaultLicense: "Licença Digital Individual (PDF/EPUB)",
    specLabel: "Páginas & Formato",
    specPlaceholder: "Ex.: 120 páginas • PDF interativo + bônus",
    titlePlaceholder: "Ex.: Guia Definitivo de Mixagem Moderna",
    descPlaceholder: "Explique o que o leitor vai aprender e os bônus inclusos no e-book...",
    acceptAttr: ".pdf,.epub,.zip",
    acceptHint: "PDF, EPUB ou ZIP (até 150 MB)",
    icon: <BookOpen className="h-4 w-4" />,
  },
  {
    mode: "COURSE",
    dbType: "COURSE",
    label: "Cursos",
    shortLabel: "Curso",
    subtitle: "Aulas em vídeo, módulos e material de apoio",
    defaultCategory: "Curso / Formação",
    defaultPriceBrl: "297",
    defaultPriceUsd: "69",
    defaultLicense: "Acesso Vitalício + Material de Apoio",
    specLabel: "Módulos & Carga Horária",
    specPlaceholder: "Ex.: 8 módulos • 14h de aulas + projetos",
    titlePlaceholder: "Ex.: Masterclass Produção & Beatmaking Pro",
    descPlaceholder: "Descreva os módulos, nível do aluno e resultados práticos do curso...",
    acceptAttr: ".zip,.mp4,.mov,.pdf",
    acceptHint: "ZIP, MP4, MOV ou PDF (até 150 MB)",
    icon: <GraduationCap className="h-4 w-4" />,
  },
  {
    mode: "DRUMKIT_PACK",
    dbType: "SOUND_KIT",
    label: "Drumkits & Packs",
    shortLabel: "Drumkit / Pack",
    subtitle: "Drumkits, Sound Kits, 808s, Loops & One-shots",
    defaultCategory: "Drumkit / Trap & Urban",
    defaultPriceBrl: "119",
    defaultPriceUsd: "29",
    defaultLicense: "100% Royalty-Free (WAV 24-bit)",
    specLabel: "Conteúdo do Pack",
    specPlaceholder: "Ex.: 180+ one-shots, 35 808s, 20 loops com BPM/Tom",
    titlePlaceholder: "Ex.: DUACE Obsidian Drumkit Vol. 1",
    descPlaceholder: "Detalhe os timbres, kicks, snares, 808s e loops presentes neste pack...",
    acceptAttr: ".zip,.rar,.7z,.wav,.mp3",
    acceptHint: "ZIP, RAR, 7Z ou WAV (até 150 MB)",
    icon: <FolderArchive className="h-4 w-4" />,
  },
  {
    mode: "PRESET",
    dbType: "PRESET",
    label: "Presets",
    shortLabel: "Presets",
    subtitle: "Bancos de synth, vocal chains e templates DAW",
    defaultCategory: "Preset Bank / Vocal & Synth",
    defaultPriceBrl: "97",
    defaultPriceUsd: "25",
    defaultLicense: "Licença Comercial de Timbres & Presets",
    specLabel: "DAW / Synth Compatível",
    specPlaceholder: "Ex.: Serum, Analog Lab, FL Studio / Ableton",
    titlePlaceholder: "Ex.: DUACE Nocturne Vocal Chain & Presets",
    descPlaceholder: "Informe os synths/DAWs suportados e quantos presets estão incluídos...",
    acceptAttr: ".zip,.rar,.fxp,.fst,.aupreset,.flp",
    acceptHint: "ZIP, FXP, FST, AUPRESET ou FLP (até 150 MB)",
    icon: <Sliders className="h-4 w-4" />,
  },
  {
    mode: "PLUGIN",
    dbType: "PLUGIN",
    label: "Plugins",
    shortLabel: "Plugin",
    subtitle: "VST3 / AU / AAX com instalador e licença",
    defaultCategory: "Plugin VST3 / AU",
    defaultPriceBrl: "249",
    defaultPriceUsd: "49",
    defaultLicense: "Licença Perpétua + Chave de Ativação",
    specLabel: "Formatos & Compatibilidade",
    specPlaceholder: "Ex.: VST3 / AU • macOS Apple Silicon & Windows 64-bit",
    titlePlaceholder: "Ex.: DUACE Sub Forge v2",
    descPlaceholder: "Apresente os controles, sonoridade, requisitos e compatibilidade do plugin...",
    acceptAttr: ".zip,.vst3,.component,.dmg,.pkg,.exe",
    acceptHint: "ZIP, VST3, DMG, PKG ou EXE (até 150 MB)",
    icon: <Cpu className="h-4 w-4" />,
  },
];

export function CreateProductStudio({
  initialMode = "INSTRUMENTALS",
  initialInstrumentalTool = "MANUAL",
  onCatalogChanged,
  onGoToCatalog,
  onNotify,
}: {
  initialMode?: CreateProductMode;
  initialInstrumentalTool?: InstrumentalToolMode;
  onCatalogChanged: () => Promise<void> | void;
  onGoToCatalog: () => void;
  onNotify: (ok: boolean, text: string) => void;
}) {
  const { refreshCatalog } = useStore();
  const [mode, setMode] = useState<CreateProductMode>(initialMode);
  const [instrumentalTool, setInstrumentalTool] = useState<InstrumentalToolMode>(
    initialInstrumentalTool
  );

  // Manual Instrumental / Trilha / Jingle state
  const [audioKind, setAudioKind] = useState<BeatAudioKind>("INSTRUMENTAL");
  const [bpm, setBpm] = useState("130");
  const [musicalKey, setMusicalKey] = useState("C Minor");

  // Pack variant (Drumkit vs Sample Pack)
  const [packVariant, setPackVariant] = useState<"SOUND_KIT" | "SAMPLE_PACK">("SOUND_KIT");

  const activeDigitalConfig =
    DIGITAL_CONFIGS.find((c) => c.mode === mode) || DIGITAL_CONFIGS[0];
  const activeAudioConfig =
    AUDIO_KIND_CARDS.find((c) => c.id === audioKind) || AUDIO_KIND_CARDS[0];

  // Shared manual form state
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(
    initialMode === "INSTRUMENTALS"
      ? AUDIO_KIND_CARDS[0].defaultCategory
      : activeDigitalConfig.defaultCategory
  );
  const [specNote, setSpecNote] = useState("");
  const [tags, setTags] = useState("");
  const [descriptionPt, setDescriptionPt] = useState("");
  const [descriptionEn, setDescriptionEn] = useState("");
  const [priceBrl, setPriceBrl] = useState(
    initialMode === "INSTRUMENTALS"
      ? AUDIO_KIND_CARDS[0].defaultPriceBrl
      : activeDigitalConfig.defaultPriceBrl
  );
  const [priceUsd, setPriceUsd] = useState(
    initialMode === "INSTRUMENTALS"
      ? AUDIO_KIND_CARDS[0].defaultPriceUsd
      : activeDigitalConfig.defaultPriceUsd
  );
  const [promoPriceBrl, setPromoPriceBrl] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [privateFileKey, setPrivateFileKey] = useState("");
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [published, setPublished] = useState(true);
  const [featured, setFeatured] = useState(false);

  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingDigital, setUploadingDigital] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [lastCreatedTitle, setLastCreatedTitle] = useState<string | null>(null);

  const coverInputRef = useRef<HTMLInputElement>(null);
  const digitalInputRef = useRef<HTMLInputElement>(null);

  const selectMode = (next: CreateProductMode) => {
    setMode(next);
    setLastCreatedTitle(null);
    if (next === "INSTRUMENTALS") {
      setCategory(activeAudioConfig.defaultCategory);
      setPriceBrl(activeAudioConfig.defaultPriceBrl);
      setPriceUsd(activeAudioConfig.defaultPriceUsd);
    } else {
      const cfg = DIGITAL_CONFIGS.find((c) => c.mode === next);
      if (cfg) {
        setCategory(cfg.defaultCategory);
        setPriceBrl(cfg.defaultPriceBrl);
        setPriceUsd(cfg.defaultPriceUsd);
        setSpecNote("");
      }
    }
  };

  const selectAudioKind = (next: BeatAudioKind) => {
    setAudioKind(next);
    const cfg = AUDIO_KIND_CARDS.find((c) => c.id === next);
    if (cfg) {
      setCategory(cfg.defaultCategory);
      setPriceBrl(cfg.defaultPriceBrl);
      setPriceUsd(cfg.defaultPriceUsd);
    }
  };

  const handleUpload = async (file: File, kind: "cover" | "digital") => {
    if (kind === "cover") setUploadingCover(true);
    else setUploadingDigital(true);

    try {
      const fd = new FormData();
      fd.append("kind", kind);
      fd.append("file", file);
      const res = await fetch("/api/admin/uploads", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        onNotify(false, data.error || "Falha no upload do arquivo.");
        return;
      }
      if (kind === "cover") {
        setCoverUrl(data.url);
        onNotify(true, "Capa enviada e vinculada ao produto.");
      } else {
        setPrivateFileKey(data.privateFileKey);
        setUploadedFileName(file.name);
        onNotify(true, `Arquivo privado "${file.name}" salvo com proteção anti-pirataria.`);
      }
    } catch {
      onNotify(false, "Erro de rede ao enviar o arquivo.");
    } finally {
      setUploadingCover(false);
      setUploadingDigital(false);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "INSTRUMENTALS" && instrumentalTool === "FAST_BEAT") return;

    if (title.trim().length < 2) {
      onNotify(false, "Informe um nome com pelo menos 2 caracteres.");
      return;
    }
    if (descriptionPt.trim().length < 5) {
      onNotify(false, "Escreva uma breve descrição comercial do produto.");
      return;
    }

    setSubmitting(true);
    try {
      const isInstrumentalManual = mode === "INSTRUMENTALS";
      const resolvedType = isInstrumentalManual
        ? audioKind
        : mode === "DRUMKIT_PACK"
          ? packVariant
          : activeDigitalConfig.dbType;

      const parsedTags = tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      if (isInstrumentalManual) {
        parsedTags.unshift(activeAudioConfig.label);
      } else if (specNote.trim()) {
        parsedTags.unshift(specNote.trim());
      }

      const parsedBpm = isInstrumentalManual && bpm ? Number(bpm) : null;

      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: resolvedType,
          title: title.trim(),
          category:
            category.trim() ||
            (isInstrumentalManual
              ? activeAudioConfig.defaultCategory
              : activeDigitalConfig.defaultCategory),
          tags: Array.from(new Set(parsedTags)).slice(0, 12),
          descriptionPt: descriptionPt.trim(),
          descriptionEn: descriptionEn.trim() || descriptionPt.trim(),
          priceBrl: Number(priceBrl) || 0,
          priceUsd: Number(priceUsd) || 0,
          promoPriceBrl: promoPriceBrl ? Number(promoPriceBrl) : null,
          bpm: parsedBpm && parsedBpm >= 40 && parsedBpm <= 260 ? parsedBpm : null,
          musicalKey: isInstrumentalManual && musicalKey.trim() ? musicalKey.trim() : null,
          coverUrl: coverUrl || null,
          privateFileKey: privateFileKey || null,
          licenseSummary: isInstrumentalManual
            ? activeAudioConfig.defaultLicense
            : specNote.trim()
              ? `${activeDigitalConfig.defaultLicense} • ${specNote.trim()}`.slice(0, 180)
              : activeDigitalConfig.defaultLicense,
          published,
          featured,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(false, data.error || "Não foi possível cadastrar o produto.");
        return;
      }

      const itemLabel = isInstrumentalManual
        ? activeAudioConfig.label
        : activeDigitalConfig.shortLabel;

      setLastCreatedTitle(data.product.title);
      onNotify(
        true,
        `${itemLabel} "${data.product.title}" ${
          data.product.published ? "publicado na Minha Loja!" : "salvo como rascunho."
        }`
      );
      setTitle("");
      setSpecNote("");
      setTags("");
      setDescriptionPt("");
      setDescriptionEn("");
      setPromoPriceBrl("");
      setCoverUrl("");
      setPrivateFileKey("");
      setUploadedFileName("");
      await refreshCatalog();
      await onCatalogChanged();
    } finally {
      setSubmitting(false);
    }
  };

  const isInstrumental = mode === "INSTRUMENTALS";
  const isCourse = mode === "COURSE";
  const showManualForm = !isCourse && (!isInstrumental || instrumentalTool === "MANUAL");

  return (
    <div className="space-y-6">
      {/* ==================== TOP CATEGORY TABS (VENDER INSTRUMENTAIS + PRODUTOS DIGITAIS) ==================== */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#0D0D0F] p-2">
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-6">
          {/* Primary Tab 1: Vender Instrumentais */}
          <button
            type="button"
            onClick={() => selectMode("INSTRUMENTALS")}
            className={`flex items-center gap-2.5 rounded-xl px-3.5 py-3 text-left transition-all ${
              isInstrumental
                ? "border border-signal/50 bg-signal/15 text-[#FAFAFA] shadow-[0_0_0_1px_rgba(255,107,0,0.2)]"
                : "border border-transparent bg-transparent text-[#A1A1AA] hover:bg-white/[0.04] hover:text-[#FAFAFA]"
            }`}
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                isInstrumental
                  ? "bg-signal text-[#09090B]"
                  : "bg-[#18181B] text-[#A1A1AA]"
              }`}
            >
              <Music2 className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold">Vender Instrumentais</div>
              <div className="truncate text-[10px] text-[#71717A]">Beats, Trilhas &amp; Jingles</div>
            </div>
          </button>

          {/* Digital Product Tabs: E-books, Cursos, Drumkits & Packs, Presets, Plugins */}
          {DIGITAL_CONFIGS.map((cfg) => {
            const active = mode === cfg.mode;
            return (
              <button
                key={cfg.mode}
                type="button"
                onClick={() => selectMode(cfg.mode)}
                className={`flex items-center gap-2.5 rounded-xl px-3.5 py-3 text-left transition-all ${
                  active
                    ? "border border-white/[0.16] bg-[#19191E] text-[#FAFAFA]"
                    : "border border-transparent bg-transparent text-[#A1A1AA] hover:bg-white/[0.04] hover:text-[#FAFAFA]"
                }`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    active
                      ? "bg-[#FAFAFA] text-[#09090B]"
                      : "bg-[#18181B] text-[#A1A1AA]"
                  }`}
                >
                  {cfg.icon}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold">{cfg.label}</div>
                  <div className="truncate text-[10px] text-[#71717A]">{cfg.shortLabel}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ==================== INSIDE TAB 1: VENDER INSTRUMENTAIS (TOOL SWITCHER) ==================== */}
      {isInstrumental && (
        <div className="grid gap-3 md:grid-cols-2">
          {/* Option 1: Cadastro Direto (Manual) */}
          <button
            type="button"
            onClick={() => setInstrumentalTool("MANUAL")}
            className={`group flex items-start justify-between gap-4 rounded-2xl border p-4 text-left transition-all sm:p-5 ${
              instrumentalTool === "MANUAL"
                ? "border-white/[0.22] bg-[#151519]"
                : "border-white/[0.08] bg-[#111113] hover:border-white/[0.15]"
            }`}
          >
            <div className="flex items-start gap-3.5">
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${
                  instrumentalTool === "MANUAL"
                    ? "border-white/20 bg-[#FAFAFA] text-[#09090B]"
                    : "border-white/[0.08] bg-[#18181B] text-[#D4D4D8]"
                }`}
              >
                <PenLine className="h-5 w-5" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-[#FAFAFA]">
                    Cadastro Direto (Manual)
                  </h3>
                  {instrumentalTool === "MANUAL" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.1] px-2 py-0.5 font-mono text-[9px] font-semibold text-[#FAFAFA] uppercase">
                      <Check className="h-2.5 w-2.5" /> Ativo
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#71717A]">
                  Cadastre um Instrumental, Trilha ou Jingle preenchendo seus próprios dados, BPM, tonalidade, capa e áudio master.
                </p>
              </div>
            </div>
          </button>

          {/* Option 2: FastBeatPublishing (Ferramenta IA / Lote dentro de Vender Instrumentais) */}
          <button
            type="button"
            onClick={() => setInstrumentalTool("FAST_BEAT")}
            className={`group flex items-start justify-between gap-4 rounded-2xl border p-4 text-left transition-all sm:p-5 ${
              instrumentalTool === "FAST_BEAT"
                ? "border-signal/60 bg-[#141210] shadow-[0_0_0_1px_rgba(255,107,0,0.22)]"
                : "border-white/[0.08] bg-[#111113] hover:border-signal/40 hover:bg-[#151518]"
            }`}
          >
            <div className="flex items-start gap-3.5">
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${
                  instrumentalTool === "FAST_BEAT"
                    ? "border-signal/40 bg-signal text-[#09090B]"
                    : "border-signal/25 bg-signal/15 text-signal"
                }`}
              >
                <Zap className="h-5 w-5" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-[#FAFAFA]">
                    FastBeatPublishing
                  </h3>
                  <span className="inline-flex items-center gap-1 rounded-full border border-signal/35 bg-signal/15 px-2 py-0.5 font-mono text-[9px] font-semibold text-signal uppercase">
                    <Sparkles className="h-2.5 w-2.5" /> Ferramenta IA • Catálogo / Lote
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#A1A1AA]">
                  Quer subir vários beats de um catálogo, uma trilha ou um jingle rápido? A IA detecta BPM, tom, nome e preço — você só confirma e publica.
                </p>
              </div>
            </div>
          </button>
        </div>
      )}

      {/* ==================== WORKSPACE A: FASTBEATPUBLISHING (INSIDE VENDER INSTRUMENTAIS) ==================== */}
      {isInstrumental && instrumentalTool === "FAST_BEAT" && (
        <AiBeatManagerPanel
          initialSubTab="studio"
          hideInternalTabs
          onCatalogChanged={onCatalogChanged}
        />
      )}

      {/* ==================== WORKSPACE A2: CURSOS COM IA (MP4 + AUTO-NOME + LEGENDAS + EDIÇÃO + AGENTE IA) ==================== */}
      {isCourse && (
        <CourseAiStudio
          onCatalogChanged={onCatalogChanged}
          onGoToCatalog={onGoToCatalog}
          onNotify={onNotify}
        />
      )}

      {/* ==================== WORKSPACE B: MANUAL INSTRUMENTAL OR DIGITAL PRODUCT FORM ==================== */}
      {showManualForm && (
        <div className="rounded-2xl border border-white/[0.08] bg-[#111113] p-5 sm:p-6">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-4">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-signal/35 bg-signal/15 text-signal">
                {isInstrumental ? <Music2 className="h-5 w-5" /> : activeDigitalConfig.icon}
              </span>
              <div>
                <h3 className="font-sans text-base font-semibold text-[#FAFAFA]">
                  {isInstrumental
                    ? `Vender ${activeAudioConfig.label}`
                    : `Novo ${activeDigitalConfig.shortLabel}`}
                </h3>
                <p className="text-xs text-[#71717A]">
                  {isInstrumental
                    ? activeAudioConfig.hint
                    : activeDigitalConfig.subtitle}
                </p>
              </div>
            </div>

            {mode === "DRUMKIT_PACK" && (
              <div className="inline-flex rounded-xl border border-white/[0.08] bg-[#0B0B0D] p-1">
                <button
                  type="button"
                  onClick={() => setPackVariant("SOUND_KIT")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    packVariant === "SOUND_KIT"
                      ? "bg-[#FAFAFA] text-[#09090B]"
                      : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                  }`}
                >
                  Drumkit / Sound Kit
                </button>
                <button
                  type="button"
                  onClick={() => setPackVariant("SAMPLE_PACK")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    packVariant === "SAMPLE_PACK"
                      ? "bg-[#FAFAFA] text-[#09090B]"
                      : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                  }`}
                >
                  Sample Pack / Loops
                </button>
              </div>
            )}
          </div>

          {/* Format selector for Manual Vender Instrumentais (Instrumental vs Trilha vs Jingle) */}
          {isInstrumental && (
            <div className="mt-4 rounded-xl border border-white/[0.08] bg-[#0B0B0D] p-3.5">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-semibold tracking-wider text-signal uppercase">
                  Tipo de Áudio para Venda
                </span>
                <span className="text-[11px] text-[#71717A]">
                  Diferencie se é Instrumental, Trilha Sonora ou Jingle
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {AUDIO_KIND_CARDS.map((opt) => {
                  const active = audioKind === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => selectAudioKind(opt.id)}
                      className={`rounded-xl border p-3 text-left transition-all ${
                        active
                          ? "border-signal bg-signal/15 text-[#FAFAFA]"
                          : "border-white/[0.08] bg-[#141417] text-[#A1A1AA] hover:border-white/20 hover:text-[#FAFAFA]"
                      }`}
                    >
                      <div className="text-xs font-semibold">{opt.label}</div>
                      <div className="mt-0.5 text-[10px] text-[#71717A]">{opt.hint}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {lastCreatedTitle && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                <span>
                  <strong>{lastCreatedTitle}</strong> já está salvo na sua loja!
                </span>
              </div>
              <button
                type="button"
                onClick={onGoToCatalog}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400/20 px-3 py-1.5 font-semibold text-emerald-200 hover:bg-emerald-400/30"
              >
                <Disc3 className="h-3.5 w-3.5" /> Ver no Catálogo
              </button>
            </div>
          )}

          <form onSubmit={handleCreateProduct} className="mt-5 grid gap-6 lg:grid-cols-12">
            {/* Left Column: Identity & Description */}
            <div className="space-y-4 lg:col-span-7">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#D4D4D8]">
                  {isInstrumental
                    ? `Nome do ${activeAudioConfig.label} *`
                    : `Nome do ${activeDigitalConfig.shortLabel} *`}
                </label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    isInstrumental
                      ? audioKind === "JINGLE"
                        ? "Ex.: Jingle Verão Solar 30s"
                        : audioKind === "TRILHA"
                          ? "Ex.: Trilha Cinema Nocturne"
                          : "Ex.: Obsidian Pulse (Type Beat)"
                      : activeDigitalConfig.titlePlaceholder
                  }
                  className="w-full rounded-xl border border-white/[0.1] bg-[#0B0B0D] px-3.5 py-2.5 text-sm text-[#FAFAFA] placeholder-[#52525B] outline-none focus:border-signal/60"
                />
              </div>

              {isInstrumental ? (
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#D4D4D8]">
                      Gênero / Estilo
                    </label>
                    <input
                      required
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full rounded-xl border border-white/[0.1] bg-[#0B0B0D] px-3.5 py-2.5 text-xs text-[#FAFAFA] outline-none focus:border-signal/60"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#D4D4D8]">
                      BPM
                    </label>
                    <input
                      type="number"
                      min="40"
                      max="260"
                      value={bpm}
                      onChange={(e) => setBpm(e.target.value)}
                      className="w-full rounded-xl border border-white/[0.1] bg-[#0B0B0D] px-3.5 py-2.5 font-mono text-xs text-[#FAFAFA] outline-none focus:border-signal/60"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#D4D4D8]">
                      Tonalidade
                    </label>
                    <input
                      value={musicalKey}
                      onChange={(e) => setMusicalKey(e.target.value)}
                      placeholder="Ex.: F# Minor"
                      className="w-full rounded-xl border border-white/[0.1] bg-[#0B0B0D] px-3.5 py-2.5 font-mono text-xs text-[#FAFAFA] outline-none focus:border-signal/60"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#D4D4D8]">
                      Categoria
                    </label>
                    <input
                      required
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full rounded-xl border border-white/[0.1] bg-[#0B0B0D] px-3.5 py-2.5 text-xs text-[#FAFAFA] outline-none focus:border-signal/60"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#D4D4D8]">
                      {activeDigitalConfig.specLabel}
                    </label>
                    <input
                      value={specNote}
                      onChange={(e) => setSpecNote(e.target.value)}
                      placeholder={activeDigitalConfig.specPlaceholder}
                      className="w-full rounded-xl border border-white/[0.1] bg-[#0B0B0D] px-3.5 py-2.5 text-xs text-[#FAFAFA] placeholder-[#52525B] outline-none focus:border-signal/60"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#D4D4D8]">
                  Descrição Comercial (PT-BR) *
                </label>
                <textarea
                  required
                  rows={4}
                  value={descriptionPt}
                  onChange={(e) => setDescriptionPt(e.target.value)}
                  placeholder={
                    isInstrumental
                      ? "Descreva a vibe, instrumentação, referências e uso ideal para artistas ou marcas..."
                      : activeDigitalConfig.descPlaceholder
                  }
                  className="w-full rounded-xl border border-white/[0.1] bg-[#0B0B0D] p-3.5 text-xs leading-relaxed text-[#FAFAFA] placeholder-[#52525B] outline-none focus:border-signal/60"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">
                    Descrição em Inglês (Opcional)
                  </label>
                  <textarea
                    rows={2}
                    value={descriptionEn}
                    onChange={(e) => setDescriptionEn(e.target.value)}
                    placeholder="Se vazio, usa a descrição em PT-BR..."
                    className="w-full rounded-xl border border-white/[0.08] bg-[#0B0B0D] p-3 text-xs text-[#FAFAFA] placeholder-[#52525B] outline-none focus:border-signal/60"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">
                    Tags para Busca (separadas por vírgula)
                  </label>
                  <textarea
                    rows={2}
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    placeholder="duace, studio, exclusivo, download"
                    className="w-full rounded-xl border border-white/[0.08] bg-[#0B0B0D] p-3 font-mono text-xs text-[#FAFAFA] placeholder-[#52525B] outline-none focus:border-signal/60"
                  />
                </div>
              </div>
            </div>

            {/* Right Column: Pricing, Cover & Private File Upload */}
            <div className="space-y-4 lg:col-span-5">
              {/* Pricing Card */}
              <div className="rounded-2xl border border-white/[0.07] bg-[#0B0B0D] p-4 space-y-3">
                <div className="font-mono text-[10px] font-semibold tracking-wider text-[#A1A1AA] uppercase">
                  Preços Brasil &amp; Internacional
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="mb-1 block text-[11px] text-[#71717A]">Preço (R$)</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      required
                      value={priceBrl}
                      onChange={(e) => setPriceBrl(e.target.value)}
                      className="w-full rounded-xl border border-white/[0.1] bg-[#141417] px-3 py-2 font-mono text-sm font-semibold text-[#FAFAFA] outline-none focus:border-signal/60"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-[#71717A]">Global (US$)</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      required
                      value={priceUsd}
                      onChange={(e) => setPriceUsd(e.target.value)}
                      className="w-full rounded-xl border border-white/[0.1] bg-[#141417] px-3 py-2 font-mono text-sm font-semibold text-[#FAFAFA] outline-none focus:border-signal/60"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-[#71717A]">Promo (R$)</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={promoPriceBrl}
                      onChange={(e) => setPromoPriceBrl(e.target.value)}
                      placeholder="Opc."
                      className="w-full rounded-xl border border-white/[0.08] bg-[#141417] px-3 py-2 font-mono text-sm text-[#FAFAFA] placeholder-[#52525B] outline-none focus:border-signal/60"
                    />
                  </div>
                </div>
              </div>

              {/* Cover Upload */}
              <div className="rounded-2xl border border-white/[0.07] bg-[#0B0B0D] p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-white/[0.08] bg-[#141417]">
                      <Image
                        src={coverUrl || CURATED_PHOTOS.heroLedMono}
                        alt="Prévia da capa"
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-[#FAFAFA]">Capa do Produto</div>
                      <div className="text-[11px] text-[#71717A]">
                        {coverUrl ? "Capa personalizada carregada" : "JPG, PNG ou WebP (1:1)"}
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
                      if (f) handleUpload(f, "cover");
                      e.target.value = "";
                    }}
                  />
                  <button
                    type="button"
                    disabled={uploadingCover}
                    onClick={() => coverInputRef.current?.click()}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#18181B] px-3 py-2 text-xs font-medium text-[#FAFAFA] hover:border-white/25 disabled:opacity-50"
                  >
                    {uploadingCover ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="h-3.5 w-3.5" />
                    )}
                    Enviar Capa
                  </button>
                </div>
              </div>

              {/* Private Digital File Upload */}
              <div className="rounded-2xl border border-dashed border-white/[0.14] bg-[#0B0B0D] p-4">
                <input
                  ref={digitalInputRef}
                  type="file"
                  accept={isInstrumental ? ".wav,.mp3,.zip" : activeDigitalConfig.acceptAttr}
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUpload(f, "digital");
                    e.target.value = "";
                  }}
                />
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#FAFAFA]">
                      {isInstrumental
                        ? `Master Privado (${activeAudioConfig.label})`
                        : `Arquivo Digital Privado (${activeDigitalConfig.shortLabel})`}
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#71717A]">
                      {privateFileKey ? (
                        <span className="font-mono text-emerald-400">
                          ✓ {uploadedFileName || privateFileKey}
                        </span>
                      ) : isInstrumental ? (
                        "WAV, MP3 ou ZIP com stems (até 150 MB)"
                      ) : (
                        activeDigitalConfig.acceptHint
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={uploadingDigital}
                    onClick={() => digitalInputRef.current?.click()}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#FAFAFA] px-3.5 py-2 text-xs font-semibold text-[#09090B] hover:bg-white disabled:opacity-50"
                  >
                    {uploadingDigital ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    Subir Arquivo
                  </button>
                </div>
                <p className="mt-2.5 text-[10px] text-[#71717A]">
                  Protegido em storage privado — liberado automaticamente na Área do Cliente somente após pagamento confirmado.
                </p>
              </div>

              {/* Publish Switches & Submit */}
              <div className="space-y-3 rounded-2xl border border-white/[0.07] bg-[#0B0B0D] p-4">
                <label className="flex cursor-pointer items-center justify-between text-xs text-[#D4D4D8]">
                  <span>Colocar à venda imediatamente na loja</span>
                  <input
                    type="checkbox"
                    checked={published}
                    onChange={(e) => setPublished(e.target.checked)}
                    className="h-4 w-4 accent-signal"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between text-xs text-[#A1A1AA]">
                  <span>Destacar produto na vitrine</span>
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="h-4 w-4 accent-signal"
                  />
                </label>

                <button
                  type="submit"
                  disabled={submitting || uploadingCover || uploadingDigital}
                  className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-signal px-5 py-3 text-xs font-bold text-[#09090B] transition-colors hover:bg-signal-hover disabled:opacity-50"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Rocket className="h-4 w-4" />
                  )}
                  {published
                    ? `Publicar ${isInstrumental ? activeAudioConfig.label : activeDigitalConfig.shortLabel} na Minha Loja`
                    : `Salvar como Rascunho`}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
