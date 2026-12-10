"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Calendar, CheckCircle2, Plug, ShieldAlert, Sliders } from "lucide-react";

interface AdminServiceReq {
  id: string;
  packageName: string;
  projectTitle: string;
  clientName: string;
  clientEmail: string;
  currency: string;
  amount: number;
  uploadedFileName: string | null;
  status: string;
  createdAt: string;
}

interface AdminBooking {
  id: string;
  category: string;
  optionName: string;
  modality: string;
  date: string;
  startHour: number;
  endHour: number;
  clientName: string;
  clientEmail: string;
  clientWhatsapp: string;
  currency: string;
  totalAmount: number;
  status: string;
  calendarSyncStatus: string;
}

interface Integrations {
  mercadoPagoConfigured: boolean;
  stripeConfigured: boolean;
  googleCalendarConfigured: boolean;
  resendConfigured: boolean;
}

export function AdminServicesPanel({
  view = "ALL",
}: {
  view?: "ALL" | "MIX_MASTER" | "BOOKINGS";
}) {
  const [services, setServices] = useState<AdminServiceReq[]>([]);
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [integrations, setIntegrations] = useState<Integrations | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/services", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setServices(data.serviceRequests || []);
      setBookings(data.bookings || []);
      setIntegrations(data.integrations || null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateStatus = async (
    resource: "SERVICE_REQUEST" | "BOOKING",
    id: string,
    status: string
  ) => {
    setNotice(null);
    const res = await fetch("/api/admin/services", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resource, id, status }),
    });
    const data = await res.json();
    if (!res.ok) {
      setNotice({ ok: false, text: data.error || "Erro ao atualizar status." });
      return;
    }
    setNotice({ ok: true, text: `Status atualizado para ${status}.` });
    await load();
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-white/10 bg-graphite p-8 text-center font-mono text-xs text-muted-dark">
        Carregando serviços, agendamentos e integrações...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {notice && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
            notice.ok
              ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-200"
              : "border-red-500/35 bg-red-500/15 text-red-200"
          }`}
        >
          {notice.ok ? <CheckCircle2 className="h-4 w-4" /> : <ShieldAlert className="h-4 w-4" />}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Real External Integrations Health */}
      {view !== "MIX_MASTER" && integrations && (
        <div className="rounded-2xl border border-white/10 bg-graphite p-5">
          <div className="flex items-center gap-2 font-mono text-[10px] font-semibold tracking-[0.2em] text-signal uppercase">
            <Plug className="h-3.5 w-3.5" />
            <span>Status Real das Integrações (.env.local)</span>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                name: "Mercado Pago (PIX / BRL)",
                ok: integrations.mercadoPagoConfigured,
                env: "MERCADO_PAGO_ACCESS_TOKEN",
              },
              {
                name: "Stripe (USD / Global)",
                ok: integrations.stripeConfigured,
                env: "STRIPE_SECRET_KEY",
              },
              {
                name: "Google Calendar API",
                ok: integrations.googleCalendarConfigured,
                env: "GOOGLE_CALENDAR_ID",
              },
              {
                name: "Resend (E-mail)",
                ok: integrations.resendConfigured,
                env: "RESEND_API_KEY",
              },
            ].map((item) => (
              <div
                key={item.name}
                className="rounded-xl border border-white/10 bg-obsidian p-3.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-alabaster">{item.name}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[9px] font-bold uppercase ${
                      item.ok
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-amber-500/20 text-amber-300"
                    }`}
                  >
                    {item.ok ? "Ativo" : "Aguardando Chave"}
                  </span>
                </div>
                <code className="mt-2 block truncate font-mono text-[10px] text-muted-dark">
                  {item.env}
                </code>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bookings (Studio Sessions & Mentorships) */}
      {(view === "ALL" || view === "BOOKINGS") && (
      <div className="rounded-2xl border border-white/[0.08] bg-[#19191E] p-6">
        <div className="flex items-center gap-2 font-display text-lg font-bold text-alabaster">
          <Calendar className="h-4 w-4 text-signal" />
          Agendamentos de Estúdio &amp; Mentorias ({bookings.length})
        </div>
        {bookings.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-white/12 bg-obsidian/50 p-6 text-center text-xs text-muted-dark">
            Nenhum agendamento registrado ainda.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {bookings.map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-obsidian p-4"
              >
                <div>
                  <div className="flex items-center gap-2 font-mono text-[10px] text-signal uppercase">
                    <span>{b.category}</span>
                    <span>•</span>
                    <span>{b.modality}</span>
                    <span>•</span>
                    <span>
                      {b.date} ({String(b.startHour).padStart(2, "0")}h–
                      {String(b.endHour).padStart(2, "0")}h)
                    </span>
                  </div>
                  <div className="mt-1 font-display text-base font-bold text-alabaster">
                    {b.optionName} — {b.clientName}
                  </div>
                  <div className="font-mono text-[10px] text-muted-dark">
                    {b.clientEmail} • {b.clientWhatsapp} • Calendar: {b.calendarSyncStatus}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={b.status}
                    onChange={(e) => updateStatus("BOOKING", b.id, e.target.value)}
                    className="rounded-lg border border-white/15 bg-graphite px-3 py-1.5 font-mono text-xs text-alabaster outline-none"
                  >
                    <option value="PENDING_PAYMENT">PENDING_PAYMENT</option>
                    <option value="CONFIRMED">CONFIRMED</option>
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="CANCELLED">CANCELLED</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      )}

      {/* Mix & Master Requests */}
      {(view === "ALL" || view === "MIX_MASTER") && (
      <div className="rounded-2xl border border-white/[0.08] bg-[#19191E] p-6">
        <div className="flex items-center gap-2 font-display text-lg font-bold text-alabaster">
          <Sliders className="h-4 w-4 text-signal" />
          Projetos de Mix &amp; Master ({services.length})
        </div>
        {services.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-white/12 bg-obsidian/50 p-6 text-center text-xs text-muted-dark">
            Nenhum pedido de Mix &amp; Master recebido ainda.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {services.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-obsidian p-4"
              >
                <div>
                  <div className="font-mono text-[10px] text-signal uppercase">
                    {s.packageName} • {s.currency} {s.amount}
                  </div>
                  <div className="mt-1 font-display text-base font-bold text-alabaster">
                    {s.projectTitle} — {s.clientName}
                  </div>
                  <div className="font-mono text-[10px] text-muted-dark">
                    {s.clientEmail}{" "}
                    {s.uploadedFileName ? `• Arquivo: ${s.uploadedFileName}` : ""}
                  </div>
                </div>
                <select
                  value={s.status}
                  onChange={(e) => updateStatus("SERVICE_REQUEST", s.id, e.target.value)}
                  className="rounded-lg border border-white/15 bg-graphite px-3 py-1.5 font-mono text-xs text-alabaster outline-none"
                >
                  <option value="AWAITING_PAYMENT">AWAITING_PAYMENT</option>
                  <option value="IN_PROGRESS">IN_PROGRESS</option>
                  <option value="IN_REVIEW">IN_REVIEW</option>
                  <option value="DELIVERED">DELIVERED</option>
                  <option value="CANCELLED">CANCELLED</option>
                </select>
              </div>
            ))}
          </div>
        )}
      </div>
      )}
    </div>
  );
}

