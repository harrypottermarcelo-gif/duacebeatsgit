"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Calendar,
  Check,
  Clock,
  GraduationCap,
  Headphones,
  Loader2,
  MapPin,
  Pause,
  Play,
  ShieldCheck,
  Sliders,
  Upload,
  Video,
} from "lucide-react";
import {
  MENTORSHIP_PACKAGES,
  MIX_MASTER_PACKAGES,
  STUDIO_SESSION_OPTIONS,
} from "@/data/services";
import { useAppPreferences } from "@/lib/i18n";
import { IS_PANEL_ENABLED } from "@/lib/demo-mode";
import { useAuth } from "@/lib/auth-context";

interface SlotItem {
  startHour: number;
  endHour: number;
  label: string;
  available: boolean;
}

function getNextBusinessDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  if (d.getDay() === 0) d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

function makeWarmSaturationCurve(amount: number) {
  const k = Math.max(1, amount);
  const n = 2048;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
  }
  return curve;
}

export function ServicesHubView() {
  const router = useRouter();
  const { locale, currency, formatPrice } = useAppPreferences();
  const { user } = useAuth();

  // ---- Interactive Before / After Web Audio A/B Comparator ----
  const [abPlaying, setAbPlaying] = useState(false);
  const [abMode, setAbMode] = useState<"BEFORE" | "AFTER">("AFTER");
  const abModeRef = useRef<"BEFORE" | "AFTER">("AFTER");
  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    abModeRef.current = abMode;
  }, [abMode]);

  const stopAb = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setAbPlaying(false);
  };

  useEffect(() => () => stopAb(), []);

  const toggleAb = () => {
    if (abPlaying) {
      stopAb();
      return;
    }
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;

    const ctx = new Ctx();
    audioCtxRef.current = ctx;
    setAbPlaying(true);

    const bassPattern = [55, 0, 55, 65.41, 49, 0, 61.74, 55];
    let step = 0;

    const playStep = () => {
      if (!audioCtxRef.current) return;
      const now = ctx.currentTime;
      const mastered = abModeRef.current === "AFTER";
      const freq = bassPattern[step % bassPattern.length];

      // Kick / Bass impulse
      if (freq > 0) {
        const osc = ctx.createOscillator();
        const shaper = ctx.createWaveShaper();
        const lowShelf = ctx.createBiquadFilter();
        const highShelf = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = mastered ? "triangle" : "sine";
        osc.frequency.setValueAtTime(mastered ? freq * 2.1 : freq * 1.15, now);
        osc.frequency.exponentialRampToValueAtTime(freq, now + 0.06);

        shaper.curve = mastered ? makeWarmSaturationCurve(28) : makeWarmSaturationCurve(1);

        lowShelf.type = "lowshelf";
        lowShelf.frequency.setValueAtTime(90, now);
        lowShelf.gain.setValueAtTime(mastered ? 6 : -4, now);

        highShelf.type = "highshelf";
        highShelf.frequency.setValueAtTime(3200, now);
        highShelf.gain.setValueAtTime(mastered ? 7 : -7, now);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(mastered ? 0.34 : 0.14, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

        osc.connect(shaper);
        shaper.connect(lowShelf);
        lowShelf.connect(highShelf);
        highShelf.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 0.3);
      }

      // Crisp hi-hat air texture
      const bufSize = Math.floor(ctx.sampleRate * 0.045);
      const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(mastered ? 7500 : 3500, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(mastered ? 0.09 : 0.03, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

      noise.connect(hp);
      hp.connect(ng);
      ng.connect(ctx.destination);
      noise.start(now);

      step += 1;
    };

    playStep();
    timerRef.current = setInterval(playStep, 230);
  };

  // ---- Mix & Master Form State ----
  const [selectedMixPkg, setSelectedMixPkg] = useState(MIX_MASTER_PACKAGES[1].id);
  const [mixForm, setMixForm] = useState({
    clientName: "",
    clientEmail: "",
    clientWhatsapp: "",
    projectTitle: "",
    genre: "Trap / Funk",
    bpm: "",
    referenceLinks: "",
    notes: "",
  });
  const [mixFile, setMixFile] = useState<File | null>(null);
  const [mixSubmitting, setMixSubmitting] = useState(false);
  const [mixError, setMixError] = useState<string | null>(null);

  // ---- Studio Sessions & Mentorship Booking State ----
  const [bookingCategory, setBookingCategory] = useState<"STUDIO_SESSION" | "MENTORSHIP">(
    "STUDIO_SESSION"
  );
  const [selectedSessionId, setSelectedSessionId] = useState(STUDIO_SESSION_OPTIONS[1].id);
  const [selectedMentorshipId, setSelectedMentorshipId] = useState(MENTORSHIP_PACKAGES[1].id);
  const [mentorshipModality, setMentorshipModality] = useState<"ONLINE" | "IN_PERSON">("ONLINE");
  const [payDepositOnly, setPayDepositOnly] = useState(true);
  const [bookingDate, setBookingDate] = useState(getNextBusinessDate());
  const [slots, setSlots] = useState<SlotItem[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [closedReason, setClosedReason] = useState<string | null>(null);
  const [googleCalConfigured, setGoogleCalConfigured] = useState(false);
  const [selectedStartHour, setSelectedStartHour] = useState<number | null>(null);
  const [bookingForm, setBookingForm] = useState({
    clientName: "",
    clientEmail: "",
    clientWhatsapp: "",
    notes: "",
  });
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  // Autofill client name/email if signed in
  useEffect(() => {
    if (!user) return;
    setMixForm((prev) => ({
      ...prev,
      clientName: prev.clientName || user.fullName,
      clientEmail: prev.clientEmail || user.email,
      clientWhatsapp: prev.clientWhatsapp || user.phone || "",
    }));
    setBookingForm((prev) => ({
      ...prev,
      clientName: prev.clientName || user.fullName,
      clientEmail: prev.clientEmail || user.email,
      clientWhatsapp: prev.clientWhatsapp || user.phone || "",
    }));
  }, [user]);

  const activeSession = STUDIO_SESSION_OPTIONS.find((s) => s.id === selectedSessionId)!;
  const activeMentorship = MENTORSHIP_PACKAGES.find((m) => m.id === selectedMentorshipId)!;
  const activeDuration =
    bookingCategory === "STUDIO_SESSION"
      ? activeSession.durationHours
      : activeMentorship.durationHoursPerSession;

  // Fetch real-time slot availability whenever date or duration changes
  useEffect(() => {
    let alive = true;
    setSlotsLoading(true);
    setClosedReason(null);
    setSelectedStartHour(null);

    fetch(`/api/services/availability?date=${bookingDate}&durationHours=${activeDuration}`, {
      cache: "no-store",
    })
      .then((r) => r.json())
      .then((data) => {
        if (!alive) return;
        setSlots(Array.isArray(data.slots) ? data.slots : []);
        setClosedReason(data.closedReason || null);
        setGoogleCalConfigured(Boolean(data.googleCalendarConfigured));
        const firstFree = (data.slots || []).find((s: SlotItem) => s.available);
        if (firstFree) setSelectedStartHour(firstFree.startHour);
      })
      .catch(() => {
        if (alive) setSlots([]);
      })
      .finally(() => {
        if (alive) setSlotsLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [bookingDate, activeDuration]);

  const handleMixSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMixSubmitting(true);
    setMixError(null);
    try {
      const fd = new FormData();
      fd.append("packageId", selectedMixPkg);
      fd.append("clientName", mixForm.clientName);
      fd.append("clientEmail", mixForm.clientEmail);
      fd.append("clientWhatsapp", mixForm.clientWhatsapp);
      fd.append("projectTitle", mixForm.projectTitle);
      fd.append("genre", mixForm.genre);
      fd.append("bpm", mixForm.bpm);
      fd.append("referenceLinks", mixForm.referenceLinks);
      fd.append("notes", mixForm.notes);
      fd.append("currency", currency);
      if (mixFile) fd.append("file", mixFile);

      const res = await fetch("/api/services/mix-master", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setMixError(data.error || "Não foi possível enviar o pedido.");
        return;
      }
      router.push(data.checkoutUrl);
    } catch {
      setMixError("Erro de rede ao enviar projeto.");
    } finally {
      setMixSubmitting(false);
    }
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedStartHour === null) {
      setBookingError(
        locale === "pt"
          ? "Selecione um horário disponível no calendário."
          : "Please select an available time slot."
      );
      return;
    }

    setBookingSubmitting(true);
    setBookingError(null);
    try {
      const res = await fetch("/api/services/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: bookingCategory,
          optionId: bookingCategory === "STUDIO_SESSION" ? selectedSessionId : selectedMentorshipId,
          modality: bookingCategory === "STUDIO_SESSION" ? "IN_PERSON" : mentorshipModality,
          date: bookingDate,
          startHour: selectedStartHour,
          clientName: bookingForm.clientName,
          clientEmail: bookingForm.clientEmail,
          clientWhatsapp: bookingForm.clientWhatsapp,
          notes: bookingForm.notes,
          currency,
          payDepositOnly: bookingCategory === "STUDIO_SESSION" ? payDepositOnly : false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBookingError(data.error || "Não foi possível concluir a reserva.");
        return;
      }
      router.push(data.checkoutUrl);
    } catch {
      setBookingError("Erro de rede ao registrar reserva.");
    } finally {
      setBookingSubmitting(false);
    }
  };

  return (
    <div className="pt-16">
      {/* HERO — Stage Obsidian */}
      <section className="relative overflow-hidden bg-obsidian pb-16 pt-20 text-center text-silver">
        <div className="bg-led-matrix absolute inset-0 opacity-35" />
        <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-signal/35 bg-signal/10 px-4 py-1 font-mono text-[10px] font-semibold tracking-[0.22em] text-signal uppercase">
            <Sliders className="h-3.5 w-3.5" />
            <span>DUACE STUDIO SERVICES // BRL &amp; USD</span>
          </div>
          <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.03] tracking-tight text-alabaster sm:text-6xl">
            {locale === "pt"
              ? "Mix & Master, Estúdio & Mentorias."
              : "Mix & Master, Studio Sessions & Mentorship."}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-muted-dark">
            {locale === "pt"
              ? "Engenharia sonora com padrão de grandes gravadoras e palcos de festival. Envie seus stems, reserve horários no estúdio sem conflito ou agende sua mentoria individual."
              : "Major-label and main-stage sonic engineering. Upload your multitracks, book conflict-free studio sessions, or schedule private 1-on-1 mentorship."}
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3 font-mono text-[11px] uppercase">
            <a
              href="#mix-master"
              className="rounded-full bg-signal px-5 py-2.5 font-bold text-obsidian hover:bg-signal-hover"
            >
              01 // Mix &amp; Master
            </a>
            <a
              href="#sessions"
              className="rounded-full border border-white/15 bg-graphite px-5 py-2.5 text-alabaster hover:border-signal hover:text-signal"
            >
              02 // {locale === "pt" ? "Sessões Presenciais" : "Studio Sessions"}
            </a>
            <a
              href="#mentorship"
              className="rounded-full border border-white/15 bg-graphite px-5 py-2.5 text-alabaster hover:border-bronze hover:text-bronze-soft"
            >
              03 // {locale === "pt" ? "Mentorias" : "Mentorship"}
            </a>
          </div>
        </div>
      </section>

      {/* ==================== 01. MIX & MASTER ==================== */}
      <section
        id="mix-master"
        className="border-t border-white/10 bg-graphite py-20 text-silver"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-end gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="font-mono text-[11px] font-semibold tracking-[0.2em] text-signal uppercase">
                01 // MIXING &amp; MASTERING
              </div>
              <h2 className="mt-2 font-display text-3xl font-bold text-alabaster sm:text-4xl">
                {locale === "pt"
                  ? "Som pronto para disputar topo das plataformas."
                  : "Sound engineered to compete on global charts."}
              </h2>
            </div>

            {/* Interactive Before / After Web Audio A/B Comparator */}
            <div className="hardware-panel rounded-2xl p-5 lg:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 font-mono text-[10px] tracking-widest text-bronze-soft uppercase">
                  <Headphones className="h-3.5 w-3.5 text-signal" />
                  <span>
                    {locale === "pt"
                      ? "COMPARADOR A/B (WEB AUDIO DSP)"
                      : "LIVE A/B COMPARATOR (WEB AUDIO DSP)"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={toggleAb}
                  className="inline-flex items-center gap-1.5 rounded-full bg-signal px-4 py-1.5 font-mono text-[10px] font-bold text-obsidian uppercase hover:bg-signal-hover"
                >
                  {abPlaying ? (
                    <>
                      <Pause className="h-3 w-3 fill-current" />
                      {locale === "pt" ? "Pausar" : "Stop"}
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3 fill-current" />
                      {locale === "pt" ? "Ouvir Antes / Depois" : "Play Before / After"}
                    </>
                  )}
                </button>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-obsidian p-1">
                <button
                  type="button"
                  onClick={() => setAbMode("BEFORE")}
                  className={`rounded-lg py-2 font-mono text-[11px] font-semibold uppercase transition-colors ${
                    abMode === "BEFORE"
                      ? "bg-white/15 text-alabaster"
                      : "text-muted-dark hover:text-silver"
                  }`}
                >
                  {locale === "pt" ? "ANTES (Raw Mix)" : "BEFORE (Raw Mix)"}
                </button>
                <button
                  type="button"
                  onClick={() => setAbMode("AFTER")}
                  className={`rounded-lg py-2 font-mono text-[11px] font-semibold uppercase transition-colors ${
                    abMode === "AFTER"
                      ? "bg-signal text-obsidian"
                      : "text-muted-dark hover:text-silver"
                  }`}
                >
                  {locale === "pt" ? "DEPOIS (DUACE Master)" : "AFTER (DUACE Master)"}
                </button>
              </div>
              <p className="mt-2.5 font-mono text-[10px] text-muted-dark">
                {abMode === "AFTER"
                  ? "LUFS competitivo • Sub-grave controlado • Brilho editorial & punch de transientes"
                  : "Sinal bruto sem saturação harmônica, sem EQ cirúrgica e com menor presença"}
              </p>
            </div>
          </div>

          {/* 3 Mix & Master Packages */}
          <div className="mt-12 grid gap-5 lg:grid-cols-3">
            {MIX_MASTER_PACKAGES.map((pkg) => {
              const selected = selectedMixPkg === pkg.id;
              return (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => setSelectedMixPkg(pkg.id)}
                  className={`flex flex-col justify-between rounded-2xl border p-6 text-left transition-all ${
                    selected
                      ? "border-signal bg-obsidian shadow-[0_0_0_1px_rgba(255,107,0,0.45)]"
                      : "border-white/10 bg-obsidian/55 hover:border-white/25"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] text-signal uppercase">
                        {pkg.turnaroundDays} {locale === "pt" ? "dias úteis" : "business days"}
                      </span>
                      {pkg.recommended && (
                        <span className="rounded bg-signal px-2 py-0.5 font-mono text-[9px] font-bold text-obsidian uppercase">
                          {locale === "pt" ? "Mais Escolhido" : "Most Popular"}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 font-display text-2xl font-bold text-alabaster">
                      {locale === "pt" ? pkg.namePt : pkg.nameEn}
                    </h3>
                    <p className="mt-1.5 text-xs text-muted-dark">
                      {locale === "pt" ? pkg.taglinePt : pkg.taglineEn}
                    </p>
                    <div className="mt-4 font-mono text-3xl font-bold text-alabaster">
                      {formatPrice(pkg.priceBrl, pkg.priceUsd)}
                    </div>

                    <ul className="mt-5 space-y-2 text-xs text-silver/85">
                      {(locale === "pt" ? pkg.featuresPt : pkg.featuresEn).map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-signal" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div
                    className={`mt-6 rounded-lg py-2 text-center font-mono text-[11px] font-semibold uppercase ${
                      selected
                        ? "bg-signal text-obsidian"
                        : "border border-white/15 bg-graphite text-silver"
                    }`}
                  >
                    {selected
                      ? locale === "pt"
                        ? "Pacote Selecionado"
                        : "Selected Package"
                      : locale === "pt"
                        ? "Selecionar Pacote"
                        : "Select Package"}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Mix & Master Project Form + Real File Upload */}
          <form
            onSubmit={handleMixSubmit}
            className="mt-10 rounded-2xl border border-white/12 bg-obsidian p-6 sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
              <div>
                <h3 className="font-display text-xl font-bold text-alabaster">
                  {locale === "pt"
                    ? "Enviar Projeto & Seguir para Pagamento"
                    : "Submit Project & Proceed to Checkout"}
                </h3>
                <p className="mt-1 text-xs text-muted-dark">
                  {locale === "pt"
                    ? "Arquivos enviados são salvos no storage privado protegido do DUACE."
                    : "Uploaded stems are stored inside DUACE's private encrypted storage."}
                </p>
              </div>
              <span className="font-mono text-xs text-signal">
                {
                  (
                    MIX_MASTER_PACKAGES.find((p) => p.id === selectedMixPkg) ||
                    MIX_MASTER_PACKAGES[0]
                  ).namePt
                }
              </span>
            </div>

            {mixError && (
              <div className="mt-4 rounded-xl border border-red-500/35 bg-red-500/15 px-4 py-3 text-xs text-red-200">
                {mixError}
              </div>
            )}

            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                  {locale === "pt" ? "Seu Nome / Artista *" : "Your Name / Artist *"}
                </label>
                <input
                  required
                  value={mixForm.clientName}
                  onChange={(e) => setMixForm({ ...mixForm, clientName: e.target.value })}
                  className="w-full rounded-xl border border-white/12 bg-graphite px-3.5 py-2.5 text-sm text-alabaster outline-none focus:border-signal"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                  E-mail *
                </label>
                <input
                  type="email"
                  required
                  value={mixForm.clientEmail}
                  onChange={(e) => setMixForm({ ...mixForm, clientEmail: e.target.value })}
                  className="w-full rounded-xl border border-white/12 bg-graphite px-3.5 py-2.5 text-sm text-alabaster outline-none focus:border-signal"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                  WhatsApp
                </label>
                <input
                  value={mixForm.clientWhatsapp}
                  onChange={(e) => setMixForm({ ...mixForm, clientWhatsapp: e.target.value })}
                  placeholder="+55 21 99999-9999"
                  className="w-full rounded-xl border border-white/12 bg-graphite px-3.5 py-2.5 text-sm text-alabaster outline-none focus:border-signal"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                  {locale === "pt" ? "Nome da Faixa / Projeto *" : "Track / Project Title *"}
                </label>
                <input
                  required
                  value={mixForm.projectTitle}
                  onChange={(e) => setMixForm({ ...mixForm, projectTitle: e.target.value })}
                  placeholder="Ex.: Single Verão 2026"
                  className="w-full rounded-xl border border-white/12 bg-graphite px-3.5 py-2.5 text-sm text-alabaster outline-none focus:border-signal"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                  {locale === "pt" ? "Gênero & BPM" : "Genre & BPM"}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={mixForm.genre}
                    onChange={(e) => setMixForm({ ...mixForm, genre: e.target.value })}
                    placeholder="Trap / Funk"
                    className="w-full rounded-xl border border-white/12 bg-graphite px-3 py-2.5 text-sm text-alabaster outline-none focus:border-signal"
                  />
                  <input
                    value={mixForm.bpm}
                    onChange={(e) => setMixForm({ ...mixForm, bpm: e.target.value })}
                    placeholder="132 BPM"
                    className="w-full rounded-xl border border-white/12 bg-graphite px-3 py-2.5 font-mono text-sm text-alabaster outline-none focus:border-signal"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                  {locale === "pt" ? "Upload WAV / MP3 / ZIP (até 50MB)" : "Upload WAV / MP3 / ZIP (up to 50MB)"}
                </label>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 bg-graphite px-3 py-2.5 text-xs text-silver hover:border-signal">
                  <Upload className="h-4 w-4 text-signal" />
                  <span className="truncate">
                    {mixFile ? mixFile.name : locale === "pt" ? "Anexar arquivo..." : "Attach file..."}
                  </span>
                  <input
                    type="file"
                    accept=".wav,.mp3,.zip,.rar,.flac,.aiff,.m4a"
                    className="hidden"
                    onChange={(e) => setMixFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                  {locale === "pt"
                    ? "Link de Stems / Referências (Drive, WeTransfer, Spotify)"
                    : "Stems / Reference Links (Drive, WeTransfer, Spotify)"}
                </label>
                <input
                  value={mixForm.referenceLinks}
                  onChange={(e) => setMixForm({ ...mixForm, referenceLinks: e.target.value })}
                  placeholder="https://drive.google.com/..."
                  className="w-full rounded-xl border border-white/12 bg-graphite px-3.5 py-2.5 text-sm text-alabaster outline-none focus:border-signal"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                  {locale === "pt" ? "Observações técnicas" : "Technical notes"}
                </label>
                <input
                  value={mixForm.notes}
                  onChange={(e) => setMixForm({ ...mixForm, notes: e.target.value })}
                  placeholder={
                    locale === "pt"
                      ? "Ex.: Voz mais à frente, sub-grave bem presente..."
                      : "E.g. Upfront vocal, deep club sub..."
                  }
                  className="w-full rounded-xl border border-white/12 bg-graphite px-3.5 py-2.5 text-sm text-alabaster outline-none focus:border-signal"
                />
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
              <div className="flex items-center gap-2 text-xs text-muted-dark">
                <ShieldCheck className="h-4 w-4 text-bronze-soft" />
                <span>
                  {locale === "pt"
                    ? IS_PANEL_ENABLED
                      ? "Acompanhamento completo do status na sua Minha Conta."
                      : "Atendimento e acompanhamento direto via contato oficial."
                    : IS_PANEL_ENABLED
                      ? "Track full order status inside your Account Dashboard."
                      : "Direct tracking and support via official booking contact."}
                </span>
              </div>
              <button
                type="submit"
                disabled={mixSubmitting}
                className="inline-flex items-center gap-2 rounded-full bg-signal px-6 py-3 font-mono text-xs font-bold tracking-wider text-obsidian uppercase hover:bg-signal-hover disabled:opacity-50"
              >
                {mixSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {locale === "pt" ? "Continuar para Checkout" : "Proceed to Checkout"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* ==================== 02 & 03. SESSÕES PRESENCIAIS + MENTORIAS (BOOKING ENGINE) ==================== */}
      <section
        id="sessions"
        className="bg-editorial-grid border-t border-hairline-light bg-alabaster py-24 text-carbon"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <div className="font-mono text-[11px] font-semibold tracking-[0.2em] text-signal uppercase">
                02 &amp; 03 // STUDIO BOOKING &amp; MENTORSHIP
              </div>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-carbon sm:text-5xl">
                {locale === "pt"
                  ? "Agenda inteligente sem reservas duplicadas."
                  : "Smart studio booking with conflict protection."}
              </h2>
            </div>

            {/* Switch between In-Person Sessions and Mentorships */}
            <div
              id="mentorship"
              className="grid grid-cols-2 gap-1.5 rounded-2xl border border-hairline-light bg-travertine p-1.5"
            >
              <button
                type="button"
                onClick={() => setBookingCategory("STUDIO_SESSION")}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 font-mono text-xs font-semibold uppercase transition-colors ${
                  bookingCategory === "STUDIO_SESSION"
                    ? "bg-carbon text-alabaster"
                    : "text-muted-light hover:text-carbon"
                }`}
              >
                <MapPin className="h-3.5 w-3.5 text-signal" />
                {locale === "pt" ? "Sessões Presenciais" : "Studio Sessions"}
              </button>
              <button
                type="button"
                onClick={() => setBookingCategory("MENTORSHIP")}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 font-mono text-xs font-semibold uppercase transition-colors ${
                  bookingCategory === "MENTORSHIP"
                    ? "bg-carbon text-alabaster"
                    : "text-muted-light hover:text-carbon"
                }`}
              >
                <GraduationCap className="h-3.5 w-3.5 text-signal" />
                {locale === "pt" ? "Mentorias" : "Mentorships"}
              </button>
            </div>
          </div>

          {/* Cards for Selected Category */}
          {bookingCategory === "STUDIO_SESSION" ? (
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {STUDIO_SESSION_OPTIONS.map((opt) => {
                const active = selectedSessionId === opt.id;
                const depositBrl = Math.round((opt.priceBrl * opt.depositPercent) / 100);
                const depositUsd = Math.round((opt.priceUsd * opt.depositPercent) / 100);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedSessionId(opt.id)}
                    className={`flex flex-col justify-between rounded-2xl border p-6 text-left transition-all ${
                      active
                        ? "border-signal bg-carbon text-alabaster shadow-xl"
                        : "border-hairline-light bg-travertine text-carbon hover:border-carbon/40"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between font-mono text-[10px] uppercase">
                        <span className="text-signal">{opt.durationHours}h • Presencial</span>
                        <span>Sinal {opt.depositPercent}%</span>
                      </div>
                      <h3 className="mt-2 font-display text-xl font-bold">
                        {locale === "pt" ? opt.namePt : opt.nameEn}
                      </h3>
                      <p className={`mt-2 text-xs leading-relaxed ${active ? "text-silver/80" : "text-muted-light"}`}>
                        {locale === "pt" ? opt.descriptionPt : opt.descriptionEn}
                      </p>
                    </div>
                    <div className="mt-5 border-t border-current/10 pt-4">
                      <div className="font-mono text-2xl font-bold">
                        {formatPrice(opt.priceBrl, opt.priceUsd)}
                      </div>
                      <div className={`font-mono text-[10px] ${active ? "text-bronze-soft" : "text-muted-light"}`}>
                        {locale === "pt"
                          ? `ou sinal de ${formatPrice(depositBrl, depositUsd)} para travar horário`
                          : `or ${formatPrice(depositBrl, depositUsd)} deposit to lock slot`}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {MENTORSHIP_PACKAGES.map((mnt) => {
                const active = selectedMentorshipId === mnt.id;
                return (
                  <button
                    key={mnt.id}
                    type="button"
                    onClick={() => setSelectedMentorshipId(mnt.id)}
                    className={`flex flex-col justify-between rounded-2xl border p-6 text-left transition-all ${
                      active
                        ? "border-signal bg-carbon text-alabaster shadow-xl"
                        : "border-hairline-light bg-travertine text-carbon hover:border-carbon/40"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between font-mono text-[10px] uppercase">
                        <span className="text-signal">
                          {mnt.sessionsCount}x {mnt.durationHoursPerSession}h
                        </span>
                        <span>Online / Presencial</span>
                      </div>
                      <h3 className="mt-2 font-display text-xl font-bold">
                        {locale === "pt" ? mnt.namePt : mnt.nameEn}
                      </h3>
                      <p className={`mt-2 text-xs leading-relaxed ${active ? "text-silver/80" : "text-muted-light"}`}>
                        {locale === "pt" ? mnt.descriptionPt : mnt.descriptionEn}
                      </p>
                      <ul className="mt-4 space-y-1.5 text-xs">
                        {(locale === "pt" ? mnt.highlightsPt : mnt.highlightsEn).map((h) => (
                          <li key={h} className="flex items-start gap-1.5">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-signal" />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="mt-5 border-t border-current/10 pt-4 font-mono text-2xl font-bold">
                      {formatPrice(mnt.priceBrl, mnt.priceUsd)}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Calendar & Live Conflict-Free Slot Picker */}
          <form
            onSubmit={handleBookingSubmit}
            className="mt-10 grid gap-8 rounded-3xl border border-hairline-light bg-carbon p-6 text-silver shadow-2xl sm:p-8 lg:grid-cols-12"
          >
            {/* Left: Date & Real-Time Slots */}
            <div className="space-y-5 lg:col-span-6">
              <div className="flex items-center justify-between">
                <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-signal uppercase">
                  <Calendar className="h-4 w-4" />
                  {locale === "pt" ? "Escolher Data & Horário" : "Pick Date & Time Slot"}
                </div>
                <span className="rounded-full border border-white/12 bg-obsidian px-2.5 py-0.5 font-mono text-[10px] text-muted-dark">
                  {googleCalConfigured ? "Google Calendar: Sync Ativo" : "Agenda Local + .ICS"}
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                    {locale === "pt" ? "Data da Sessão" : "Session Date"}
                  </label>
                  <input
                    type="date"
                    min={new Date().toISOString().slice(0, 10)}
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-obsidian px-3.5 py-2.5 font-mono text-sm text-alabaster outline-none focus:border-signal"
                  />
                </div>

                {bookingCategory === "MENTORSHIP" ? (
                  <div>
                    <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                      {locale === "pt" ? "Modalidade" : "Modality"}
                    </label>
                    <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/15 bg-obsidian p-1">
                      <button
                        type="button"
                        onClick={() => setMentorshipModality("ONLINE")}
                        className={`inline-flex items-center justify-center gap-1 rounded-lg py-2 font-mono text-[11px] font-semibold ${
                          mentorshipModality === "ONLINE"
                            ? "bg-signal text-obsidian"
                            : "text-silver"
                        }`}
                      >
                        <Video className="h-3.5 w-3.5" /> Online
                      </button>
                      <button
                        type="button"
                        onClick={() => setMentorshipModality("IN_PERSON")}
                        className={`inline-flex items-center justify-center gap-1 rounded-lg py-2 font-mono text-[11px] font-semibold ${
                          mentorshipModality === "IN_PERSON"
                            ? "bg-signal text-obsidian"
                            : "text-silver"
                        }`}
                      >
                        <MapPin className="h-3.5 w-3.5" /> Presencial
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                      {locale === "pt" ? "Forma de Reserva" : "Booking Payment"}
                    </label>
                    <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/15 bg-obsidian p-1">
                      <button
                        type="button"
                        onClick={() => setPayDepositOnly(true)}
                        className={`rounded-lg py-2 font-mono text-[11px] font-semibold ${
                          payDepositOnly ? "bg-signal text-obsidian" : "text-silver"
                        }`}
                      >
                        Sinal 30%
                      </button>
                      <button
                        type="button"
                        onClick={() => setPayDepositOnly(false)}
                        className={`rounded-lg py-2 font-mono text-[11px] font-semibold ${
                          !payDepositOnly ? "bg-signal text-obsidian" : "text-silver"
                        }`}
                      >
                        Integral
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between font-mono text-[10px] text-muted-dark uppercase">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-signal" />
                    {locale === "pt"
                      ? `Horários (${activeDuration}h — Brasília)`
                      : `Available Slots (${activeDuration}h — BRT)`}
                  </span>
                  {slotsLoading && <span>Verificando agenda...</span>}
                </div>

                {closedReason ? (
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
                    {closedReason}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {slots.map((slot) => {
                      const picked = selectedStartHour === slot.startHour;
                      return (
                        <button
                          key={slot.startHour}
                          type="button"
                          disabled={!slot.available}
                          onClick={() => setSelectedStartHour(slot.startHour)}
                          className={`rounded-xl border px-3 py-2.5 font-mono text-xs transition-all ${
                            !slot.available
                              ? "cursor-not-allowed border-white/5 bg-obsidian/40 text-muted-dark/40 line-through"
                              : picked
                                ? "border-signal bg-signal font-bold text-obsidian"
                                : "border-white/12 bg-obsidian text-alabaster hover:border-signal/60"
                          }`}
                        >
                          {slot.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Right: Client Details + Confirm */}
            <div className="space-y-4 border-t border-white/10 pt-6 lg:col-span-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <h3 className="font-display text-xl font-bold text-alabaster">
                {locale === "pt" ? "Confirmar Reserva" : "Confirm Reservation"}
              </h3>

              {bookingError && (
                <div className="rounded-xl border border-red-500/35 bg-red-500/15 px-4 py-3 text-xs text-red-200">
                  {bookingError}
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                    {locale === "pt" ? "Nome Completo *" : "Full Name *"}
                  </label>
                  <input
                    required
                    value={bookingForm.clientName}
                    onChange={(e) => setBookingForm({ ...bookingForm, clientName: e.target.value })}
                    className="w-full rounded-xl border border-white/12 bg-obsidian px-3.5 py-2.5 text-sm text-alabaster outline-none focus:border-signal"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                    WhatsApp *
                  </label>
                  <input
                    required
                    value={bookingForm.clientWhatsapp}
                    onChange={(e) =>
                      setBookingForm({ ...bookingForm, clientWhatsapp: e.target.value })
                    }
                    placeholder="+55 21 99999-9999"
                    className="w-full rounded-xl border border-white/12 bg-obsidian px-3.5 py-2.5 text-sm text-alabaster outline-none focus:border-signal"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                  E-mail *
                </label>
                <input
                  type="email"
                  required
                  value={bookingForm.clientEmail}
                  onChange={(e) => setBookingForm({ ...bookingForm, clientEmail: e.target.value })}
                  className="w-full rounded-xl border border-white/12 bg-obsidian px-3.5 py-2.5 text-sm text-alabaster outline-none focus:border-signal"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                  {locale === "pt" ? "Objetivo da sessão / observações" : "Session goals / notes"}
                </label>
                <textarea
                  rows={2}
                  value={bookingForm.notes}
                  onChange={(e) => setBookingForm({ ...bookingForm, notes: e.target.value })}
                  className="w-full rounded-xl border border-white/12 bg-obsidian px-3.5 py-2 text-sm text-alabaster outline-none focus:border-signal"
                />
              </div>

              <button
                type="submit"
                disabled={bookingSubmitting || selectedStartHour === null}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-signal py-3.5 font-mono text-xs font-bold tracking-wider text-obsidian uppercase hover:bg-signal-hover disabled:opacity-45"
              >
                {bookingSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {locale === "pt"
                  ? "Reservar Horário & Ir para Checkout"
                  : "Lock Slot & Proceed to Checkout"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}

