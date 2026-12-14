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
  Rocket,
  Sliders,
  Sparkles,
  Upload,
  Zap,
} from "lucide-react";
import { AiBeatManagerPanel } from "@/components/dashboard/AiBeatManagerPanel";
import { CURATED_PHOTOS } from "@/data/duace";
import { useStore } from "@/lib/store-context";

export type CreateProductMode =
  | "FAST_BEAT"
  | "EBOOK"
  | "COURSE"
  | "DRUMKIT_PACK"
  | "PRESET"
  | "PLUGIN";

interface DigitalPresetConfig {
  mode: Exclude<CreateProductMode, "FAST_BEAT">;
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
    icon: <BookOpen className="h-5 w-5" />,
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
    icon: <GraduationCap className="h-5 w-5" />,
  },
  {
    mode: "DRUMKIT_PACK",
    dbType: "SOUND_KIT",
    label: "Drumkits & Packs",
    shortLabel: "Drumkits & Packs",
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
    icon: <FolderArchive className="h-5 w-5" />,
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
    icon: <Sliders className="h-5 w-5" />,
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
    icon: <Cpu className="h-5 w-5" />,
  },
];

export function CreateProductStudio({
  initialMode = "FAST_BEAT",
  onCatalogChanged,
  onGoToCatalog,
  onNotify,
}: {
  initialMode?: CreateProductMode;
  onCatalogChanged: () => Promise<void> | void;
  onGoToCatalog: () => void;
  onNotify: (ok: boolean, text: string) => void;
}) {
  const { refreshCatalog } = useStore();
  const [mode, setMode] = useState<CreateProductMode>(initialMode);
  const [packVariant, setPackVariant] = useState<"SOUND_KIT" | "SAMPLE_PACK">("SOUND_KIT");

  // Digital product form state
  const activeConfig =
    DIGITAL_CONFIGS.find((c) => c.mode === mode) || DIGITAL_CONFIGS[0];

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(activeConfig.defaultCategory);
  const [specNote, setSpecNote] = useState("");
  const [tags, setTags] = useState("");
  const [descriptionPt, setDescriptionPt] = useState("");
  const [descriptionEn, setDescriptionEn] = useState("");
  const [priceBrl, setPriceBrl] = useState(activeConfig.defaultPriceBrl);
  const [priceUsd, setPriceUsd] = useState(activeConfig.defaultPriceUsd);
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
    if (next !== "FAST_BEAT") {
      const cfg = DIGITAL_CONFIGS.find((c) => c.mode === next);
      if (cfg) {
        setCategory(cfg.defaultCategory);
        setPriceBrl(cfg.defaultPriceBrl);
        setPriceUsd(cfg.defaultPriceUsd);
        setSpecNote("");
      }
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

  const handleCreateDigitalProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "FAST_BEAT") return;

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
      const resolvedType =
        mode === "DRUMKIT_PACK" ? packVariant : activeConfig.dbType;

      const parsedTags = tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      if (specNote.trim()) {
        parsedTags.unshift(specNote.trim());
      }

      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: resolvedType,
          title: title.trim(),
          category: category.trim() || activeConfig.defaultCategory,
          tags: Array.from(new Set(parsedTags)).slice(0, 12),
          descriptionPt: descriptionPt.trim(),
          descriptionEn: descriptionEn.trim() || descriptionPt.trim(),
          priceBrl: Number(priceBrl) || 0,
          priceUsd: Number(priceUsd) || 0,
          promoPriceBrl: promoPriceBrl ? Number(promoPriceBrl) : null,
          coverUrl: coverUrl || null,
          privateFileKey: privateFileKey || null,
          licenseSummary: specNote.trim()
            ? `${activeConfig.defaultLicense} • ${specNote.trim()}`.slice(0, 180)
            : activeConfig.defaultLicense,
          published,
          featured,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(false, data.error || "Não foi possível cadastrar o produto.");
        return;
      }

      setLastCreatedTitle(data.product.title);
      onNotify(
        true,
        `${activeConfig.shortLabel} "${data.product.title}" ${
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

  return (
    <div className="space-y-6">
      {/* ==================== TOP CREATION MODE SELECTOR ==================== */}
      <div className="space-y-3">
        {/* Featured Primary Mode: FastBeatPublishing */}
        <button
          type="button"
          onClick={() => selectMode("FAST_BEAT")}
          className={`group flex w-full flex-col justify-between gap-4 rounded-2xl border p-5 text-left transition-all sm:flex-row sm:items-center ${
            mode === "FAST_BEAT"
              ? "border-signal/60 bg-[#141210] shadow-[0_0_0_1px_rgba(255,107,0,0.22)]"
              : "border-white/[0.08] bg-[#111113] hover:border-white/[0.18] hover:bg-[#151518]"
          }`}
        >
          <div className="flex items-start gap-4">
            <span
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border ${
                mode === "FAST_BEAT"
                  ? "border-signal/40 bg-signal/15 text-signal"
                  : "border-white/[0.08] bg-[#18181B] text-signal"
              }`}
            >
              <Zap className="h-6 w-6" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-sans text-base font-semibold text-[#FAFAFA]">
                  FastBeatPublishing
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full border border-signal/35 bg-signal/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-signal uppercase">
                  <Sparkles className="h-2.5 w-2.5" /> IA Automática
                </span>
              </div>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#A1A1AA]">
                Suba seu áudio (.WAV ou .MP3) — a IA detecta BPM, tom, nome, descrições e preço automaticamente. Você apenas diferencia se é{" "}
                <span className="font-medium text-[#FAFAFA]">Instrumental</span>,{" "}
                <span className="font-medium text-[#FAFAFA]">Trilha</span> ou{" "}
                <span className="font-medium text-[#FAFAFA]">Jingle</span> e confirma para colocar à venda.
              </p>
            </div>
          </div>

          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold ${
              mode === "FAST_BEAT"
                ? "bg-signal text-[#09090B]"
                : "border border-white/[0.1] bg-[#18181B] text-[#FAFAFA] group-hover:border-signal/50"
            }`}
          >
            {mode === "FAST_BEAT" ? (
              <>
                <Check className="h-3.5 w-3.5" /> Selecionado
              </>
            ) : (
              "Usar FastBeatPublishing"
            )}
          </span>
        </button>

        {/* 5 Digital Product Type Cards */}
        <div>
          <div className="mb-2.5 flex items-center justify-between px-0.5">
            <span className="font-mono text-[10px] font-semibold tracking-[0.16em] text-[#71717A] uppercase">
              Ou cadastre um Produto Digital
            </span>
            <span className="text-[11px] text-[#71717A]">
              Upload privado protegido + entrega automática pós-pagamento
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            {DIGITAL_CONFIGS.map((cfg) => {
              const active = mode === cfg.mode;
              return (
                <button
                  key={cfg.mode}
                  type="button"
                  onClick={() => selectMode(cfg.mode)}
                  className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition-all ${
                    active
                      ? "border-signal/60 bg-[#17171B] shadow-[0_0_0_1px_rgba(255,107,0,0.25)]"
                      : "border-white/[0.08] bg-[#111113] hover:border-white/[0.18] hover:bg-[#151518]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border ${
                        active
                          ? "border-signal/40 bg-signal/15 text-signal"
                          : "border-white/[0.08] bg-[#18181B] text-[#D4D4D8] group-hover:text-[#FAFAFA]"
                      }`}
                    >
                      {cfg.icon}
                    </span>
                    {active && (
                      <span className="h-2 w-2 rounded-full bg-signal shadow-[0_0_8px_rgba(255,107,0,0.8)]" />
                    )}
                  </div>
                  <div className="mt-3.5">
                    <div className="text-xs font-semibold text-[#FAFAFA]">
                      {cfg.label}
                    </div>
                    <div className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[#71717A]">
                      {cfg.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ==================== WORKSPACE: FASTBEATPUBLISHING ==================== */}
      {mode === "FAST_BEAT" && (
        <AiBeatManagerPanel
          initialSubTab="studio"
          hideInternalTabs
          onCatalogChanged={onCatalogChanged}
        />
      )}

      {/* ==================== WORKSPACE: DIGITAL PRODUCT UPLOADER ==================== */}
      {mode !== "FAST_BEAT" && (
        <div className="rounded-2xl border border-white/[0.08] bg-[#111113] p-5 sm:p-6">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-4">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-signal/35 bg-signal/15 text-signal">
                {activeConfig.icon}
              </span>
              <div>
                <h3 className="font-sans text-base font-semibold text-[#FAFAFA]">
                  Novo {activeConfig.shortLabel}
                </h3>
                <p className="text-xs text-[#71717A]">{activeConfig.subtitle}</p>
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

          <form onSubmit={handleCreateDigitalProduct} className="mt-5 grid gap-6 lg:grid-cols-12">
            {/* Left Column: Identity & Description */}
            <div className="space-y-4 lg:col-span-7">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#D4D4D8]">
                  Nome do {activeConfig.shortLabel} *
                </label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={activeConfig.titlePlaceholder}
                  className="w-full rounded-xl border border-white/[0.1] bg-[#0B0B0D] px-3.5 py-2.5 text-sm text-[#FAFAFA] placeholder-[#52525B] outline-none focus:border-signal/60"
                />
              </div>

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
                    {activeConfig.specLabel}
                  </label>
                  <input
                    value={specNote}
                    onChange={(e) => setSpecNote(e.target.value)}
                    placeholder={activeConfig.specPlaceholder}
                    className="w-full rounded-xl border border-white/[0.1] bg-[#0B0B0D] px-3.5 py-2.5 text-xs text-[#FAFAFA] placeholder-[#52525B] outline-none focus:border-signal/60"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#D4D4D8]">
                  Descrição Comercial (PT-BR) *
                </label>
                <textarea
                  required
                  rows={4}
                  value={descriptionPt}
                  onChange={(e) => setDescriptionPt(e.target.value)}
                  placeholder={activeConfig.descPlaceholder}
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
                  accept={activeConfig.acceptAttr}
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
                      Arquivo Digital Privado ({activeConfig.shortLabel})
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#71717A]">
                      {privateFileKey ? (
                        <span className="font-mono text-emerald-400">
                          ✓ {uploadedFileName || privateFileKey}
                        </span>
                      ) : (
                        activeConfig.acceptHint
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
                    ? `Publicar ${activeConfig.shortLabel} na Minha Loja`
                    : `Salvar ${activeConfig.shortLabel} como Rascunho`}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

