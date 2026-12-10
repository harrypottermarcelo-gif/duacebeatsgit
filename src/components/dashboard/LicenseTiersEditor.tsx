"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, FileText, Save, ShieldAlert } from "lucide-react";
import type { StoreLicenseTier } from "@/data/store";
import { useStore } from "@/lib/store-context";

export function LicenseTiersEditor() {
  const { refreshCatalog } = useStore();
  const [tiers, setTiers] = useState<StoreLicenseTier[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingCode, setSavingCode] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);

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

  const updateField = <K extends keyof StoreLicenseTier>(
    code: StoreLicenseTier["code"],
    field: K,
    value: StoreLicenseTier[K]
  ) => {
    setTiers((prev) =>
      prev.map((t) => (t.code === code ? { ...t, [field]: value } : t))
    );
  };

  const handleSave = async (tier: StoreLicenseTier) => {
    setSavingCode(tier.code);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/admin/licenses", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: tier.code,
          namePt: tier.namePt,
          nameEn: tier.nameEn,
          priceBrl: Number(tier.priceBrl),
          priceUsd: Number(tier.priceUsd),
          formats: tier.formats.map((f) => f.trim()).filter(Boolean),
          streamLimitPt: tier.streamLimitPt,
          streamLimitEn: tier.streamLimitEn,
          salesLimitPt: tier.salesLimitPt,
          salesLimitEn: tier.salesLimitEn,
          musicVideoLimitPt: tier.musicVideoLimitPt,
          musicVideoLimitEn: tier.musicVideoLimitEn,
          radioAllowed: tier.radioAllowed,
          customClausePt: tier.customClausePt || "",
          customClauseEn: tier.customClauseEn || "",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg({ ok: false, text: data.error || "Erro ao salvar licença." });
      } else {
        setStatusMsg({
          ok: true,
          text: `Licença ${tier.namePt} atualizada na Loja e no gerador de Contrato PDF.`,
        });
        await refreshCatalog();
      }
    } catch {
      setStatusMsg({ ok: false, text: "Erro de rede ao salvar licença." });
    } finally {
      setSavingCode(null);
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-white/10 bg-graphite p-8 text-center font-mono text-xs text-muted-dark">
        Carregando modalidades de licença...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-graphite p-5">
        <div>
          <div className="font-mono text-[10px] tracking-[0.2em] text-signal uppercase">
            LICENSING ENGINE // BRL &amp; USD + PDF AUTOMÁTICO
          </div>
          <h2 className="mt-1 font-display text-xl font-bold text-alabaster">
            Configuração de Licenças &amp; Termos de Contrato
          </h2>
          <p className="mt-1 text-xs text-muted-dark">
            Qualquer alteração feita aqui atualiza instantaneamente a loja de beats (`/beats`), o carrinho e o PDF legal gerado em `/api/contracts/preview`.
          </p>
        </div>
      </div>

      {statusMsg && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
            statusMsg.ok
              ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-200"
              : "border-red-500/35 bg-red-500/15 text-red-200"
          }`}
        >
          {statusMsg.ok ? <CheckCircle2 className="h-4 w-4" /> : <ShieldAlert className="h-4 w-4" />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        {tiers.map((tier) => (
          <div
            key={tier.code}
            className="rounded-2xl border border-white/10 bg-graphite p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div>
                <span className="rounded bg-signal/15 px-2 py-0.5 font-mono text-[10px] font-bold text-signal">
                  {tier.code}
                </span>
                <h3 className="mt-1 font-display text-lg font-bold text-alabaster">
                  {tier.namePt}
                </h3>
              </div>
              <a
                href={`/api/contracts/preview?beatSlug=obsidian-pulse&tier=${tier.code}&lang=pt&currency=BRL`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-obsidian px-3 py-1.5 font-mono text-[10px] text-bronze-soft uppercase hover:border-signal hover:text-signal"
              >
                <FileText className="h-3.5 w-3.5" /> Ver PDF Atual
              </a>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                  Preço Brasil (BRL)
                </label>
                <input
                  type="number"
                  min={0}
                  value={tier.priceBrl}
                  onChange={(e) => updateField(tier.code, "priceBrl", Number(e.target.value))}
                  className="w-full rounded-lg border border-white/12 bg-obsidian px-3 py-2 font-mono text-xs text-alabaster outline-none focus:border-signal"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                  Preço Internacional (USD)
                </label>
                <input
                  type="number"
                  min={0}
                  value={tier.priceUsd}
                  onChange={(e) => updateField(tier.code, "priceUsd", Number(e.target.value))}
                  className="w-full rounded-lg border border-white/12 bg-obsidian px-3 py-2 font-mono text-xs text-alabaster outline-none focus:border-signal"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                Formatos entregues (separados por vírgula)
              </label>
              <input
                type="text"
                value={tier.formats.join(", ")}
                onChange={(e) =>
                  updateField(
                    tier.code,
                    "formats",
                    e.target.value.split(",").map((s) => s.trim())
                  )
                }
                className="w-full rounded-lg border border-white/12 bg-obsidian px-3 py-2 text-xs text-alabaster outline-none focus:border-signal"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                  Limite Streams (PT)
                </label>
                <input
                  type="text"
                  value={tier.streamLimitPt}
                  onChange={(e) => updateField(tier.code, "streamLimitPt", e.target.value)}
                  className="w-full rounded-lg border border-white/12 bg-obsidian px-3 py-2 text-xs text-alabaster outline-none focus:border-signal"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                  Stream Limit (EN)
                </label>
                <input
                  type="text"
                  value={tier.streamLimitEn}
                  onChange={(e) => updateField(tier.code, "streamLimitEn", e.target.value)}
                  className="w-full rounded-lg border border-white/12 bg-obsidian px-3 py-2 text-xs text-alabaster outline-none focus:border-signal"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                  Limite Vendas (PT)
                </label>
                <input
                  type="text"
                  value={tier.salesLimitPt}
                  onChange={(e) => updateField(tier.code, "salesLimitPt", e.target.value)}
                  className="w-full rounded-lg border border-white/12 bg-obsidian px-3 py-2 text-xs text-alabaster outline-none focus:border-signal"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                  Videoclipes (PT)
                </label>
                <input
                  type="text"
                  value={tier.musicVideoLimitPt}
                  onChange={(e) => updateField(tier.code, "musicVideoLimitPt", e.target.value)}
                  className="w-full rounded-lg border border-white/12 bg-obsidian px-3 py-2 text-xs text-alabaster outline-none focus:border-signal"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                Cláusula Adicional no Contrato PDF (PT — opcional)
              </label>
              <textarea
                rows={2}
                value={tier.customClausePt || ""}
                onChange={(e) => updateField(tier.code, "customClausePt", e.target.value)}
                placeholder="Ex: Crédito obrigatório no Spotify como DUACE e prazo de renovação..."
                className="w-full rounded-lg border border-white/12 bg-obsidian px-3 py-2 text-xs text-alabaster outline-none focus:border-signal"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-silver">
                <input
                  type="checkbox"
                  checked={tier.radioAllowed}
                  onChange={(e) => updateField(tier.code, "radioAllowed", e.target.checked)}
                  className="accent-signal"
                />
                <span>Execução em Rádio permitida</span>
              </label>

              <button
                type="button"
                disabled={savingCode === tier.code}
                onClick={() => handleSave(tier)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-signal px-4 py-2 font-mono text-xs font-bold text-obsidian uppercase hover:bg-signal-hover disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {savingCode === tier.code ? "Salvando..." : "Salvar Licença"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

