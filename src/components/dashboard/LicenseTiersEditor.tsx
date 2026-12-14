"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Crown,
  Disc3,
  FileCheck2,
  FileText,
  Music2,
  Plus,
  Radio,
  Save,
  ShieldAlert,
  Sliders,
  Sparkles,
  X,
} from "lucide-react";
import type { StoreLicenseTier } from "@/data/store";
import { useStore } from "@/lib/store-context";
import { AnimatedWindowModal, WizardStep } from "@/components/dashboard/ui/AnimatedWindowModal";
import { LoadingState, SectionHeader, StatusBadge } from "@/components/dashboard/ui/DashboardPrimitives";

const WIZARD_STEPS: WizardStep[] = [
  { id: "identity", label: "Preços & Nome" },
  { id: "formats", label: "Arquivos" },
  { id: "rights", label: "Direitos & Limites" },
  { id: "clauses", label: "Cláusulas & Prévia" },
];

const FORMAT_PRESETS = [
  { label: "MP3 320kbps", desc: "Arquivo leve para demos e streaming inicial" },
  { label: "WAV 24-bit", desc: "Áudio sem compressão em qualidade de estúdio" },
  { label: "Trackout Stems", desc: "Canais separados para mixagem avançada" },
  { label: "Contrato PDF Assinado", desc: "Termo comercial personalizado por pedido" },
  { label: "Transferência Exclusiva", desc: "Retirada da venda pública na loja" },
];

const STREAM_PRESETS = [
  { pt: "Até 100.000 streams", en: "Up to 100,000 streams" },
  { pt: "Até 500.000 streams", en: "Up to 500,000 streams" },
  { pt: "Até 1.000.000 streams", en: "Up to 1,000,000 streams" },
  { pt: "Ilimitado", en: "Unlimited" },
];

const VIDEO_PRESETS = [
  { pt: "1 videoclipe monetizado", en: "1 monetized music video" },
  { pt: "Até 2 videoclipes", en: "Up to 2 music videos" },
  { pt: "Videoclipes ilimitados", en: "Unlimited music videos" },
];

const SALES_PRESETS = [
  { pt: "Até 2.500 cópias", en: "Up to 2,500 copies" },
  { pt: "Até 10.000 cópias", en: "Up to 10,000 copies" },
  { pt: "Vendas ilimitadas", en: "Unlimited sales" },
];

const CLAUSE_TEMPLATES = [
  {
    title: "Crédito Obrigatório DUACE",
    pt: "Crédito obrigatório em todas as plataformas de streaming e fichas técnicas como 'Prod. DUACE' (Marcelo Favilla).",
    en: "Mandatory production credit across all DSPs and liner notes as 'Prod. DUACE' (Marcelo Favilla).",
  },
  {
    title: "Divisão Publishing 50/50",
    pt: "Os direitos autorais (Publishing / Composição) permanecem divididos em 50% para o Produtor (DUACE) e 50% para o Artista Licenciado.",
    en: "Publishing rights remain split 50% Producer (DUACE) and 50% Licensee Artist.",
  },
  {
    title: "Proibição de Content ID (Lease)",
    pt: "É vedado registrar o instrumental isolado em sistemas de Content ID (YouTube/Meta) em licenças não-exclusivas.",
    en: "Registering the raw instrumental in Content ID (YouTube/Meta) is prohibited on non-exclusive leases.",
  },
];

export function LicenseTiersEditor() {
  const { refreshCatalog } = useStore();
  const [tiers, setTiers] = useState<StoreLicenseTier[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Animated Window Wizard state
  const [editingTier, setEditingTier] = useState<StoreLicenseTier | null>(null);
  const [wizardStep, setWizardStep] = useState(0);
  const [customFormatInput, setCustomFormatInput] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/licenses", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (active && Array.isArray(d.licenseTiers)) {
          setTiers(d.licenseTiers);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const openWizard = (tier: StoreLicenseTier) => {
    setEditingTier({ ...tier, formats: [...tier.formats] });
    setWizardStep(0);
    setCustomFormatInput("");
    setStatusMsg(null);
  };

  const updateDraft = <K extends keyof StoreLicenseTier>(
    field: K,
    value: StoreLicenseTier[K]
  ) => {
    setEditingTier((prev) => (prev ? { ...prev, [field]: value } : null));
  };

  const toggleFormat = (label: string) => {
    if (!editingTier) return;
    const exists = editingTier.formats.some(
      (f) => f.toLowerCase() === label.toLowerCase()
    );
    const next = exists
      ? editingTier.formats.filter((f) => f.toLowerCase() !== label.toLowerCase())
      : [...editingTier.formats, label];
    updateDraft("formats", next);
  };

  const addCustomFormat = () => {
    const clean = customFormatInput.trim();
    if (!clean || !editingTier) return;
    if (!editingTier.formats.includes(clean)) {
      updateDraft("formats", [...editingTier.formats, clean]);
    }
    setCustomFormatInput("");
  };

  const handleSave = async () => {
    if (!editingTier) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/admin/licenses", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: editingTier.code,
          namePt: editingTier.namePt,
          nameEn: editingTier.nameEn,
          priceBrl: Number(editingTier.priceBrl),
          priceUsd: Number(editingTier.priceUsd),
          formats: editingTier.formats.map((f) => f.trim()).filter(Boolean),
          streamLimitPt: editingTier.streamLimitPt,
          streamLimitEn: editingTier.streamLimitEn,
          salesLimitPt: editingTier.salesLimitPt,
          salesLimitEn: editingTier.salesLimitEn,
          musicVideoLimitPt: editingTier.musicVideoLimitPt,
          musicVideoLimitEn: editingTier.musicVideoLimitEn,
          radioAllowed: editingTier.radioAllowed,
          customClausePt: editingTier.customClausePt || "",
          customClauseEn: editingTier.customClauseEn || "",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg({ ok: false, text: data.error || "Erro ao salvar licença." });
      } else {
        setTiers((prev) =>
          prev.map((t) => (t.code === editingTier.code ? editingTier : t))
        );
        setStatusMsg({
          ok: true,
          text: `Contrato ${editingTier.namePt} atualizado instantaneamente na Loja e no gerador de PDF.`,
        });
        setEditingTier(null);
        await refreshCatalog();
      }
    } catch {
      setStatusMsg({ ok: false, text: "Erro de rede ao salvar licença." });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingState label="Carregando contratos e modalidades de licença..." />;
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        breadcrumbs={["Loja", "Licenças & Contratos PDF"]}
        title="Modalidades de Licenciamento"
        description="Escolha qualquer contrato abaixo para configurar passo a passo em uma janela guiada. As alterações refletem ao vivo na loja e no PDF jurídico."
      />

      {statusMsg && (
        <div
          className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs font-medium ${
            statusMsg.ok
              ? "border-emerald-500/35 bg-emerald-500/12 text-emerald-200"
              : "border-red-500/35 bg-red-500/12 text-red-200"
          }`}
        >
          {statusMsg.ok ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <ShieldAlert className="h-4 w-4 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Clean Scannable Summary Cards — zero inline input overload */}
      <div className="grid gap-4 md:grid-cols-2">
        {tiers.map((tier) => {
          const isExclusive = tier.code === "EXCLUSIVE";
          return (
            <div
              key={tier.code}
              className={`group flex flex-col justify-between rounded-3xl border p-6 transition-all ${
                isExclusive
                  ? "border-signal/35 bg-gradient-to-br from-[#19191E] via-[#19191E] to-signal/[0.06]"
                  : "border-white/[0.08] bg-[#19191E] hover:border-white/[0.16]"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <StatusBadge
                        status={isExclusive ? "signal" : "neutral"}
                        label={tier.code}
                      />
                      {tier.radioAllowed && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                          <Radio className="h-3 w-3" /> Rádio
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2.5 font-display text-xl font-bold text-[#F5F5F5]">
                      {tier.namePt}
                    </h3>
                    <p className="text-xs text-[#71717A]">{tier.nameEn}</p>
                  </div>

                  <div className="text-right font-mono">
                    <div className="text-lg font-bold text-[#F5F5F5]">
                      R$ {tier.priceBrl}
                    </div>
                    <div className="text-xs text-bronze-soft">
                      US$ {tier.priceUsd}
                    </div>
                  </div>
                </div>

                {/* Included Formats */}
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {tier.formats.map((fmt) => (
                    <span
                      key={fmt}
                      className="rounded-full border border-white/[0.08] bg-[#121215] px-2.5 py-1 font-mono text-[10px] text-[#A1A1AA]"
                    >
                      {fmt}
                    </span>
                  ))}
                </div>

                {/* Key Limits Summary */}
                <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-white/[0.06] bg-[#121215] p-3 text-[11px]">
                  <div>
                    <div className="font-mono text-[9px] text-[#71717A] uppercase">
                      Streams
                    </div>
                    <div className="mt-0.5 truncate font-medium text-[#F5F5F5]">
                      {tier.streamLimitPt}
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[9px] text-[#71717A] uppercase">
                      Vendas
                    </div>
                    <div className="mt-0.5 truncate font-medium text-[#F5F5F5]">
                      {tier.salesLimitPt}
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[9px] text-[#71717A] uppercase">
                      Clipes
                    </div>
                    <div className="mt-0.5 truncate font-medium text-[#F5F5F5]">
                      {tier.musicVideoLimitPt}
                    </div>
                  </div>
                </div>
              </div>

              {/* Clean Actions */}
              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-4">
                <button
                  type="button"
                  onClick={() => openWizard(tier)}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-signal px-4 py-2.5 text-xs font-semibold text-[#0B0B0C] transition-colors hover:bg-signal-hover"
                >
                  <Sliders className="h-3.5 w-3.5" />
                  Configurar Passo a Passo
                </button>
                <a
                  href={`/api/contracts/preview?beatSlug=obsidian-pulse&tier=${tier.code}&lang=pt&currency=BRL`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#121215] px-4 py-2.5 text-xs font-medium text-[#F5F5F5] hover:border-white/25"
                >
                  <FileText className="h-3.5 w-3.5 text-bronze-soft" />
                  Ver PDF
                </a>
              </div>
            </div>
          );
        })}
      </div>

      {/* ==================== ANIMATED STEP-BY-STEP CONTRACT WIZARD WINDOW ==================== */}
      <AnimatedWindowModal
        open={Boolean(editingTier)}
        onClose={() => setEditingTier(null)}
        eyebrow={editingTier ? `CONTRATO ${editingTier.code} // PASSO ${wizardStep + 1} DE 4` : ""}
        title={editingTier ? `Configurar ${editingTier.namePt}` : ""}
        subtitle="Monte os preços, arquivos e direitos passo a passo com prévia em tempo real."
        icon={editingTier?.code === "EXCLUSIVE" ? <Crown className="h-5 w-5" /> : <FileCheck2 className="h-5 w-5" />}
        size="xl"
        steps={WIZARD_STEPS}
        currentStep={wizardStep}
        onStepClick={(idx) => setWizardStep(idx)}
        footer={
          editingTier && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() =>
                  wizardStep === 0 ? setEditingTier(null) : setWizardStep((s) => s - 1)
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#121215] px-4 py-2.5 text-xs font-medium text-[#A1A1AA] hover:text-[#F5F5F5]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {wizardStep === 0 ? "Cancelar" : "Voltar"}
              </button>

              <div className="flex items-center gap-2">
                <a
                  href={`/api/contracts/preview?beatSlug=obsidian-pulse&tier=${editingTier.code}&lang=pt&currency=BRL`}
                  target="_blank"
                  rel="noreferrer"
                  className="hidden items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#121215] px-4 py-2.5 text-xs text-[#A1A1AA] hover:text-[#F5F5F5] sm:inline-flex"
                >
                  <FileText className="h-3.5 w-3.5" /> Prévia PDF
                </a>

                {wizardStep < WIZARD_STEPS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setWizardStep((s) => s + 1)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-signal px-6 py-2.5 text-xs font-semibold text-[#0B0B0C] hover:bg-signal-hover"
                  >
                    Próximo Passo
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSave}
                    className="inline-flex items-center gap-1.5 rounded-full bg-signal px-6 py-2.5 text-xs font-semibold text-[#0B0B0C] hover:bg-signal-hover disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {saving ? "Salvando..." : "Salvar Contrato & Atualizar Loja"}
                  </button>
                )}
              </div>
            </div>
          )
        }
      >
        {editingTier && (
          <>
            {/* STEP 1: IDENTITY & PRICING */}
            {wizardStep === 0 && (
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">
                      Nome do Contrato (Português)
                    </label>
                    <input
                      value={editingTier.namePt}
                      onChange={(e) => updateDraft("namePt", e.target.value)}
                      className="w-full rounded-2xl border border-white/[0.1] bg-[#121215] px-4 py-3 text-sm text-[#F5F5F5] outline-none focus:border-signal"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">
                      Contract Name (English)
                    </label>
                    <input
                      value={editingTier.nameEn}
                      onChange={(e) => updateDraft("nameEn", e.target.value)}
                      className="w-full rounded-2xl border border-white/[0.1] bg-[#121215] px-4 py-3 text-sm text-[#F5F5F5] outline-none focus:border-signal"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-white/[0.08] bg-[#19191E] p-4">
                    <label className="block font-mono text-[10px] tracking-wider text-signal uppercase">
                      Mercado Brasil (BRL — PIX &amp; Cartão)
                    </label>
                    <div className="mt-2 flex items-center gap-2">
                      <span className="font-mono text-lg font-bold text-[#71717A]">R$</span>
                      <input
                        type="number"
                        min={0}
                        value={editingTier.priceBrl}
                        onChange={(e) => updateDraft("priceBrl", Number(e.target.value))}
                        className="w-full bg-transparent font-display text-2xl font-bold text-[#F5F5F5] outline-none"
                      />
                    </div>
                  </div>

                  <div className="rounded-2xl border border-white/[0.08] bg-[#19191E] p-4">
                    <label className="block font-mono text-[10px] tracking-wider text-bronze-soft uppercase">
                      Mercado Internacional (USD — Stripe)
                    </label>
                    <div className="mt-2 flex items-center gap-2">
                      <span className="font-mono text-lg font-bold text-[#71717A]">$</span>
                      <input
                        type="number"
                        min={0}
                        value={editingTier.priceUsd}
                        onChange={(e) => updateDraft("priceUsd", Number(e.target.value))}
                        className="w-full bg-transparent font-display text-2xl font-bold text-[#F5F5F5] outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: VISUAL FILE FORMATS PICKER */}
            {wizardStep === 1 && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-sm font-semibold text-[#F5F5F5]">
                    Selecione os arquivos liberados após o pagamento
                  </h3>
                  <p className="mt-1 text-xs text-[#71717A]">
                    Clique nos cartões para ativar ou remover entregáveis deste contrato.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {FORMAT_PRESETS.map((preset) => {
                    const active = editingTier.formats.some(
                      (f) => f.toLowerCase() === preset.label.toLowerCase()
                    );
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => toggleFormat(preset.label)}
                        className={`flex items-start justify-between gap-3 rounded-2xl border p-4 text-left transition-all ${
                          active
                            ? "border-signal bg-signal/10 text-[#F5F5F5]"
                            : "border-white/[0.08] bg-[#19191E] text-[#A1A1AA] hover:border-white/[0.18]"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <span
                            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                              active
                                ? "bg-signal text-[#0B0B0C]"
                                : "bg-[#121215] text-[#71717A]"
                            }`}
                          >
                            {active ? <Check className="h-4 w-4" /> : <Disc3 className="h-4 w-4" />}
                          </span>
                          <div>
                            <div className="text-xs font-semibold text-[#F5F5F5]">
                              {preset.label}
                            </div>
                            <div className="mt-0.5 text-[11px] text-[#71717A]">
                              {preset.desc}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Custom format chip adder */}
                <div className="rounded-2xl border border-white/[0.08] bg-[#19191E] p-4">
                  <label className="mb-2 block text-xs font-medium text-[#A1A1AA]">
                    Adicionar entregável personalizado
                  </label>
                  <div className="flex gap-2">
                    <input
                      value={customFormatInput}
                      onChange={(e) => setCustomFormatInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addCustomFormat();
                        }
                      }}
                      placeholder="Ex.: Projeto FL Studio / Ableton"
                      className="flex-1 rounded-xl border border-white/[0.1] bg-[#121215] px-3.5 py-2 text-xs text-[#F5F5F5] outline-none focus:border-signal"
                    />
                    <button
                      type="button"
                      onClick={addCustomFormat}
                      className="inline-flex items-center gap-1 rounded-xl bg-white/[0.08] px-4 py-2 text-xs font-medium text-[#F5F5F5] hover:bg-signal hover:text-[#0B0B0C]"
                    >
                      <Plus className="h-3.5 w-3.5" /> Incluir
                    </button>
                  </div>

                  {editingTier.formats.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {editingTier.formats.map((f) => (
                        <span
                          key={f}
                          className="inline-flex items-center gap-1.5 rounded-full border border-signal/35 bg-signal/10 px-3 py-1 font-mono text-[11px] text-signal"
                        >
                          {f}
                          <button
                            type="button"
                            onClick={() => toggleFormat(f)}
                            className="hover:text-white"
                            aria-label={`Remover ${f}`}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 3: COMMERCIAL RIGHTS & QUICK PRESETS */}
            {wizardStep === 2 && (
              <div className="space-y-5">
                {/* Streams */}
                <div className="rounded-2xl border border-white/[0.08] bg-[#19191E] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#F5F5F5]">
                      Limite de Streams (Spotify, Apple Music, Deezer)
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {STREAM_PRESETS.map((p) => {
                      const active = editingTier.streamLimitPt === p.pt;
                      return (
                        <button
                          key={p.pt}
                          type="button"
                          onClick={() => {
                            updateDraft("streamLimitPt", p.pt);
                            updateDraft("streamLimitEn", p.en);
                          }}
                          className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                            active
                              ? "bg-signal text-[#0B0B0C]"
                              : "border border-white/[0.08] bg-[#121215] text-[#A1A1AA] hover:text-[#F5F5F5]"
                          }`}
                        >
                          {p.pt}
                        </button>
                      );
                    })}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      value={editingTier.streamLimitPt}
                      onChange={(e) => updateDraft("streamLimitPt", e.target.value)}
                      placeholder="Texto PT"
                      className="rounded-xl border border-white/[0.08] bg-[#121215] px-3 py-2 text-xs text-[#F5F5F5]"
                    />
                    <input
                      value={editingTier.streamLimitEn}
                      onChange={(e) => updateDraft("streamLimitEn", e.target.value)}
                      placeholder="English text"
                      className="rounded-xl border border-white/[0.08] bg-[#121215] px-3 py-2 text-xs text-[#F5F5F5]"
                    />
                  </div>
                </div>

                {/* Sales & Music Videos */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-white/[0.08] bg-[#19191E] p-4 space-y-2.5">
                    <div className="text-xs font-semibold text-[#F5F5F5]">
                      Limite de Vendas / Cópias
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {SALES_PRESETS.map((p) => (
                        <button
                          key={p.pt}
                          type="button"
                          onClick={() => {
                            updateDraft("salesLimitPt", p.pt);
                            updateDraft("salesLimitEn", p.en);
                          }}
                          className={`rounded-full px-2.5 py-1 text-[11px] ${
                            editingTier.salesLimitPt === p.pt
                              ? "bg-signal text-[#0B0B0C] font-semibold"
                              : "bg-[#121215] text-[#A1A1AA] hover:text-[#F5F5F5]"
                          }`}
                        >
                          {p.pt}
                        </button>
                      ))}
                    </div>
                    <input
                      value={editingTier.salesLimitPt}
                      onChange={(e) => updateDraft("salesLimitPt", e.target.value)}
                      className="w-full rounded-xl border border-white/[0.08] bg-[#121215] px-3 py-2 text-xs text-[#F5F5F5]"
                    />
                  </div>

                  <div className="rounded-2xl border border-white/[0.08] bg-[#19191E] p-4 space-y-2.5">
                    <div className="text-xs font-semibold text-[#F5F5F5]">
                      Videoclipes Monetizados
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {VIDEO_PRESETS.map((p) => (
                        <button
                          key={p.pt}
                          type="button"
                          onClick={() => {
                            updateDraft("musicVideoLimitPt", p.pt);
                            updateDraft("musicVideoLimitEn", p.en);
                          }}
                          className={`rounded-full px-2.5 py-1 text-[11px] ${
                            editingTier.musicVideoLimitPt === p.pt
                              ? "bg-signal text-[#0B0B0C] font-semibold"
                              : "bg-[#121215] text-[#A1A1AA] hover:text-[#F5F5F5]"
                          }`}
                        >
                          {p.pt}
                        </button>
                      ))}
                    </div>
                    <input
                      value={editingTier.musicVideoLimitPt}
                      onChange={(e) => updateDraft("musicVideoLimitPt", e.target.value)}
                      className="w-full rounded-xl border border-white/[0.08] bg-[#121215] px-3 py-2 text-xs text-[#F5F5F5]"
                    />
                  </div>
                </div>

                {/* Radio Broadcasting Toggle */}
                <button
                  type="button"
                  onClick={() => updateDraft("radioAllowed", !editingTier.radioAllowed)}
                  className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition-all ${
                    editingTier.radioAllowed
                      ? "border-emerald-500/40 bg-emerald-500/10"
                      : "border-white/[0.08] bg-[#19191E]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Radio
                      className={`h-5 w-5 ${
                        editingTier.radioAllowed ? "text-emerald-300" : "text-[#71717A]"
                      }`}
                    />
                    <div>
                      <div className="text-xs font-semibold text-[#F5F5F5]">
                        Execução em Rádio &amp; Transmissão Comercial
                      </div>
                      <div className="text-[11px] text-[#71717A]">
                        Permite que o artista veicule a faixa em estações de rádio e TV.
                      </div>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase ${
                      editingTier.radioAllowed
                        ? "bg-emerald-500/20 text-emerald-200"
                        : "bg-white/[0.06] text-[#71717A]"
                    }`}
                  >
                    {editingTier.radioAllowed ? "Permitido" : "Bloqueado"}
                  </span>
                </button>
              </div>
            )}

            {/* STEP 4: CLAUSES + LIVE BUYER PREVIEW */}
            {wizardStep === 3 && (
              <div className="grid gap-5 lg:grid-cols-12">
                <div className="space-y-4 lg:col-span-7">
                  <div>
                    <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#F5F5F5]">
                      <Sparkles className="h-3.5 w-3.5 text-signal" />
                      Cláusulas Rápidas (1 clique para inserir no PDF)
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {CLAUSE_TEMPLATES.map((tpl) => (
                        <button
                          key={tpl.title}
                          type="button"
                          onClick={() => {
                            const nextPt = editingTier.customClausePt
                              ? `${editingTier.customClausePt}\n${tpl.pt}`
                              : tpl.pt;
                            const nextEn = editingTier.customClauseEn
                              ? `${editingTier.customClauseEn}\n${tpl.en}`
                              : tpl.en;
                            updateDraft("customClausePt", nextPt);
                            updateDraft("customClauseEn", nextEn);
                          }}
                          className="rounded-full border border-white/[0.1] bg-[#19191E] px-3 py-1.5 text-[11px] text-[#A1A1AA] hover:border-signal hover:text-signal"
                        >
                          + {tpl.title}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">
                      Cláusula Adicional no Contrato PDF (PT)
                    </label>
                    <textarea
                      rows={3}
                      value={editingTier.customClausePt || ""}
                      onChange={(e) => updateDraft("customClausePt", e.target.value)}
                      placeholder="Cláusulas extras incluídas automaticamente no PDF..."
                      className="w-full rounded-2xl border border-white/[0.1] bg-[#121215] p-3.5 text-xs text-[#F5F5F5] outline-none focus:border-signal"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">
                      Additional PDF Clause (EN — International Buyers)
                    </label>
                    <textarea
                      rows={2}
                      value={editingTier.customClauseEn || ""}
                      onChange={(e) => updateDraft("customClauseEn", e.target.value)}
                      placeholder="English legal terms for international USD checkout..."
                      className="w-full rounded-2xl border border-white/[0.1] bg-[#121215] p-3.5 text-xs text-[#F5F5F5] outline-none focus:border-signal"
                    />
                  </div>
                </div>

                {/* Live Customer-Facing Card Preview */}
                <div className="lg:col-span-5">
                  <div className="rounded-3xl border border-signal/35 bg-gradient-to-b from-[#19191E] to-[#121215] p-5">
                    <div className="font-mono text-[10px] tracking-wider text-signal uppercase">
                      PRÉVIA NA LOJA (VISÃO DO CLIENTE)
                    </div>
                    <div className="mt-3 flex items-baseline justify-between">
                      <h4 className="font-display text-lg font-bold text-[#F5F5F5]">
                        {editingTier.namePt}
                      </h4>
                      <span className="font-mono text-xl font-extrabold text-signal">
                        R$ {editingTier.priceBrl}
                      </span>
                    </div>
                    <div className="text-right font-mono text-[11px] text-bronze-soft">
                      Internacional: US$ {editingTier.priceUsd}
                    </div>

                    <ul className="mt-4 space-y-2 border-t border-white/[0.08] pt-4 text-xs text-[#A1A1AA]">
                      <li className="flex items-center gap-2">
                        <Music2 className="h-3.5 w-3.5 shrink-0 text-signal" />
                        <span>{editingTier.formats.join(" + ") || "Nenhum formato"}</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        <span>Streams: {editingTier.streamLimitPt}</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        <span>Vendas: {editingTier.salesLimitPt}</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        <span>Clipes: {editingTier.musicVideoLimitPt}</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Radio className="h-3.5 w-3.5 shrink-0 text-bronze-soft" />
                        <span>
                          Rádio: {editingTier.radioAllowed ? "Autorizado" : "Não incluído"}
                        </span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </AnimatedWindowModal>
    </div>
  );
}
