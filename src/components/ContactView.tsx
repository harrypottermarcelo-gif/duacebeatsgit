"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Instagram,
  Mail,
  MessageCircle,
  Send,
  AlertCircle,
} from "lucide-react";
import { DUACE_BRAND } from "@/data/duace";
import { useAppPreferences } from "@/lib/i18n";

type Category = "BOOKING" | "PRODUCTION" | "PARTNERSHIP" | "PRESS" | "GENERAL";

const CATEGORIES: { id: Category; pt: string; en: string; descPt: string; descEn: string }[] = [
  {
    id: "BOOKING",
    pt: "Booking & Shows",
    en: "Booking & Live Shows",
    descPt: "Festivais, clubs, eventos corporativos e turnês",
    descEn: "Festivals, clubs, private events & tours",
  },
  {
    id: "PRODUCTION",
    pt: "Produção & Exclusivos",
    en: "Production & Exclusives",
    descPt: "Beats sob medida, licenças exclusivas e direção musical",
    descEn: "Custom production, exclusive rights & musical direction",
  },
  {
    id: "PARTNERSHIP",
    pt: "Parcerias & Marcas",
    en: "Brands & Partnerships",
    descPt: "Campanhas publicitárias, sync, collabs e publicidade",
    descEn: "Brand campaigns, sync licensing & collaborations",
  },
  {
    id: "PRESS",
    pt: "Imprensa & Entrevistas",
    en: "Press & Interviews",
    descPt: "Matérias, podcasts, credenciamento e mídia kit",
    descEn: "Editorial features, podcasts & press requests",
  },
];

export function ContactView() {
  const { locale } = useAppPreferences();
  const [category, setCategory] = useState<Category>("BOOKING");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [organization, setOrganization] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot

  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{
    ok: boolean;
    inquiryId?: string;
    note?: string;
    error?: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setResult(null);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          name,
          email,
          organization,
          eventDate,
          message,
          locale,
          website,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResult({ ok: false, error: data.error || "Erro ao enviar mensagem." });
      } else {
        setResult({ ok: true, inquiryId: data.inquiryId, note: data.note });
        setName("");
        setEmail("");
        setOrganization("");
        setEventDate("");
        setMessage("");
      }
    } catch {
      setResult({
        ok: false,
        error:
          locale === "pt"
            ? "Falha de conexão. Tente novamente ou chame no WhatsApp."
            : "Connection failed. Please retry or reach out directly via email/WhatsApp.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-16">
      <section className="relative overflow-hidden bg-obsidian py-20 text-silver">
        <div className="bg-led-matrix absolute inset-0 opacity-30" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="font-mono text-[11px] font-semibold tracking-[0.22em] text-signal uppercase">
            CONTACT // BOOKING &amp; BUSINESS
          </div>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-bold leading-[1.03] tracking-tight text-alabaster sm:text-6xl">
            {locale === "pt"
              ? "Vamos levar o seu projeto ou palco para outro nível."
              : "Let's bring DUACE to your stage, release, or brand."}
          </h1>
          <p className="mt-4 max-w-2xl text-base text-muted-dark">
            {locale === "pt"
              ? "Atendimento direto para booking nacional/internacional, produção musical, parcerias comerciais e imprensa."
              : "Direct routing for national & international booking, music production, brand partnerships, and press."}
          </p>
        </div>
      </section>

      <section className="bg-editorial-grid bg-alabaster py-20 text-carbon">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12">
            {/* Left Direct Channels */}
            <div className="space-y-4 lg:col-span-4">
              <div className="rounded-2xl border border-hairline-light bg-carbon p-6 text-alabaster">
                <div className="font-mono text-[10px] font-semibold tracking-[0.2em] text-signal uppercase">
                  {locale === "pt" ? "Canais Oficiais Diretos" : "Direct Official Channels"}
                </div>
                <div className="mt-5 space-y-4">
                  <a
                    href={`mailto:${DUACE_BRAND.bookingEmail}`}
                    className="flex items-start gap-3 rounded-lg border border-white/10 bg-graphite p-3.5 transition-colors hover:border-signal"
                  >
                    <Mail className="mt-0.5 h-4 w-4 text-signal" />
                    <div>
                      <div className="font-mono text-[10px] text-muted-dark uppercase">
                        E-mail Booking &amp; Imprensa
                      </div>
                      <div className="text-sm font-semibold text-alabaster">
                        {DUACE_BRAND.bookingEmail}
                      </div>
                    </div>
                  </a>

                  <a
                    href={DUACE_BRAND.bookingWhatsappHref}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-start gap-3 rounded-lg border border-white/10 bg-graphite p-3.5 transition-colors hover:border-signal"
                  >
                    <MessageCircle className="mt-0.5 h-4 w-4 text-signal" />
                    <div>
                      <div className="font-mono text-[10px] text-muted-dark uppercase">
                        WhatsApp Eventos &amp; Agenda
                      </div>
                      <div className="text-sm font-semibold text-alabaster">
                        {DUACE_BRAND.bookingWhatsappDisplay}
                      </div>
                    </div>
                  </a>

                  <a
                    href={DUACE_BRAND.instagramUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-start gap-3 rounded-lg border border-white/10 bg-graphite p-3.5 transition-colors hover:border-signal"
                  >
                    <Instagram className="mt-0.5 h-4 w-4 text-signal" />
                    <div>
                      <div className="font-mono text-[10px] text-muted-dark uppercase">
                        Instagram Verificado
                      </div>
                      <div className="text-sm font-semibold text-alabaster">
                        {DUACE_BRAND.instagramHandle}
                      </div>
                    </div>
                  </a>
                </div>
              </div>

              <div className="rounded-2xl border border-hairline-light bg-travertine p-6">
                <div className="font-mono text-[10px] font-semibold tracking-[0.2em] text-muted-light uppercase">
                  {locale === "pt" ? "Links & Plataformas" : "Links & Platforms"}
                </div>
                <div className="mt-3 space-y-2 text-sm">
                  <a
                    href={DUACE_BRAND.youtubeChannelUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between py-1.5 font-medium text-carbon hover:text-signal"
                  >
                    <span>YouTube Music (@Duace)</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <a
                    href={DUACE_BRAND.appleMusicUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between py-1.5 font-medium text-carbon hover:text-signal"
                  >
                    <span>Apple Music</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <a
                    href={DUACE_BRAND.linktreeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between py-1.5 font-medium text-carbon hover:text-signal"
                  >
                    <span>linktr.ee/duaceoficial</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </div>

            {/* Right Interactive Routed Inquiry Form */}
            <div className="rounded-2xl border border-hairline-light bg-alabaster p-6 shadow-sm sm:p-8 lg:col-span-8">
              <div className="font-mono text-[11px] font-semibold tracking-[0.2em] text-signal uppercase">
                {locale === "pt" ? "Envie sua Proposta ou Solicitação" : "Send Your Inquiry"}
              </div>

              <form onSubmit={handleSubmit} className="mt-6 space-y-6">
                {/* Category Selector */}
                <div>
                  <label className="block font-mono text-[10px] font-semibold tracking-[0.18em] text-muted-light uppercase">
                    {locale === "pt" ? "Tipo de Contato" : "Inquiry Type"}
                  </label>
                  <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                    {CATEGORIES.map((c) => {
                      const active = c.id === category;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setCategory(c.id)}
                          className={`rounded-xl border p-3.5 text-left transition-all ${
                            active
                              ? "border-signal bg-carbon text-alabaster"
                              : "border-hairline-light bg-travertine/65 text-carbon hover:border-carbon"
                          }`}
                        >
                          <div className="text-sm font-bold">
                            {locale === "pt" ? c.pt : c.en}
                          </div>
                          <div
                            className={`mt-0.5 text-xs ${
                              active ? "text-silver/75" : "text-muted-light"
                            }`}
                          >
                            {locale === "pt" ? c.descPt : c.descEn}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Honeypot hidden field */}
                <input
                  type="text"
                  name="website"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  className="hidden"
                  tabIndex={-1}
                  autoComplete="off"
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block font-mono text-[10px] font-semibold tracking-[0.16em] text-muted-light uppercase">
                      {locale === "pt" ? "Seu Nome *" : "Your Name *"}
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={locale === "pt" ? "Nome completo" : "Full name"}
                      className="mt-1.5 w-full rounded-lg border border-hairline-light bg-white px-3.5 py-2.5 text-sm text-carbon outline-none focus:border-signal"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] font-semibold tracking-[0.16em] text-muted-light uppercase">
                      E-mail *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="voce@empresa.com"
                      className="mt-1.5 w-full rounded-lg border border-hairline-light bg-white px-3.5 py-2.5 text-sm text-carbon outline-none focus:border-signal"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block font-mono text-[10px] font-semibold tracking-[0.16em] text-muted-light uppercase">
                      {locale === "pt"
                        ? "Empresa / Evento / Artista"
                        : "Company / Festival / Artist"}
                    </label>
                    <input
                      type="text"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder={locale === "pt" ? "Opcional" : "Optional"}
                      className="mt-1.5 w-full rounded-lg border border-hairline-light bg-white px-3.5 py-2.5 text-sm text-carbon outline-none focus:border-signal"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] font-semibold tracking-[0.16em] text-muted-light uppercase">
                      {locale === "pt" ? "Data / Cidade Estimada" : "Estimated Date / City"}
                    </label>
                    <input
                      type="text"
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      placeholder={locale === "pt" ? "Ex.: Rio de Janeiro, Out/2026" : "e.g. São Paulo, Oct 2026"}
                      className="mt-1.5 w-full rounded-lg border border-hairline-light bg-white px-3.5 py-2.5 text-sm text-carbon outline-none focus:border-signal"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-mono text-[10px] font-semibold tracking-[0.16em] text-muted-light uppercase">
                    {locale === "pt" ? "Detalhes da Solicitação *" : "Project / Booking Details *"}
                  </label>
                  <textarea
                    required
                    minLength={10}
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      locale === "pt"
                        ? "Conte os detalhes do evento, projeto musical, campanha ou pauta..."
                        : "Share details about your event, music project, brand campaign, or press request..."
                    }
                    className="mt-1.5 w-full rounded-lg border border-hairline-light bg-white px-3.5 py-2.5 text-sm text-carbon outline-none focus:border-signal"
                  />
                </div>

                {result && (
                  <div
                    className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${
                      result.ok
                        ? "border-emerald-700/30 bg-emerald-50 text-emerald-950"
                        : "border-red-600/30 bg-red-50 text-red-950"
                    }`}
                  >
                    {result.ok ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                    ) : (
                      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
                    )}
                    <div>
                      {result.ok ? (
                        <>
                          <div className="font-semibold">
                            {locale === "pt"
                              ? `Solicitação registrada com sucesso (${result.inquiryId}).`
                              : `Inquiry logged successfully (${result.inquiryId}).`}
                          </div>
                          {result.note && (
                            <div className="mt-1 font-mono text-xs opacity-80">
                              {result.note}
                            </div>
                          )}
                        </>
                      ) : (
                        <div>{result.error}</div>
                      )}
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-md bg-signal px-6 py-3.5 text-xs font-semibold tracking-[0.16em] text-obsidian uppercase transition-colors hover:bg-signal-hover disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  {submitting
                    ? locale === "pt"
                      ? "Enviando..."
                      : "Sending..."
                    : locale === "pt"
                      ? "Enviar Mensagem"
                      : "Send Inquiry"}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

