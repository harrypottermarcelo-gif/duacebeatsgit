"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Calendar, CheckCircle2, ShieldAlert, Sliders } from "lucide-react";
import { EmptyState, LoadingState, StatusBadge } from "@/components/dashboard/ui/DashboardPrimitives";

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

export function AdminServicesPanel({
  view = "ALL",
}: {
  view?: "ALL" | "MIX_MASTER" | "BOOKINGS";
}) {
  const [services, setServices] = useState<AdminServiceReq[]>([]);
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/services", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setServices(data.serviceRequests || []);
      setBookings(data.bookings || []);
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
    return <LoadingState label="Carregando solicitações e agenda..." />;
  }

  return (
    <div className="space-y-4">
      {notice && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
            notice.ok
              ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-200"
              : "border-red-500/25 bg-red-500/10 text-red-200"
          }`}
        >
          {notice.ok ? <CheckCircle2 className="h-4 w-4" /> : <ShieldAlert className="h-4 w-4" />}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Mix & Master Requests */}
      {view !== "BOOKINGS" && (
        <div className="rounded-2xl border border-white/[0.07] bg-[#111113] p-4 sm:p-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1A1A1D] text-[#FAFAFA]">
              <Sliders className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-[#FAFAFA]">
                Mix &amp; Master ({services.length})
              </h3>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {services.length === 0 ? (
              <EmptyState
                icon={<Sliders className="h-4 w-4" />}
                title="Sem solicitações de Mix & Master"
                description="Pedidos enviados em /services aparecerão aqui."
              />
            ) : (
              services.map((s) => (
                <div
                  key={s.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#0D0D0F] p-3.5 text-xs sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-semibold text-[#FAFAFA]">
                        {s.projectTitle}
                      </span>
                      <StatusBadge
                        status={s.status === "DELIVERED" ? "success" : "neutral"}
                        label={s.status}
                      />
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-[#71717A]">
                      {s.packageName} • {s.clientName} • {s.currency} {s.amount}
                    </div>
                  </div>
                  <select
                    value={s.status}
                    onChange={(e) => updateStatus("SERVICE_REQUEST", s.id, e.target.value)}
                    className="rounded-lg border border-white/[0.08] bg-[#18181B] px-2.5 py-1.5 text-[11px] text-[#FAFAFA]"
                  >
                    <option value="AWAITING_PAYMENT">Aguardando Pgto</option>
                    <option value="IN_PROGRESS">Em Produção</option>
                    <option value="IN_REVIEW">Em Revisão</option>
                    <option value="DELIVERED">Entregue</option>
                    <option value="CANCELLED">Cancelado</option>
                  </select>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Studio & Mentorship Bookings */}
      {view !== "MIX_MASTER" && (
        <div className="rounded-2xl border border-white/[0.07] bg-[#111113] p-4 sm:p-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1A1A1D] text-[#FAFAFA]">
              <Calendar className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-[#FAFAFA]">
                Agenda de Estúdio &amp; Mentorias ({bookings.length})
              </h3>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {bookings.length === 0 ? (
              <EmptyState
                icon={<Calendar className="h-4 w-4" />}
                title="Agenda livre"
                description="Sessões presenciais e mentorias reservadas aparecerão aqui."
              />
            ) : (
              bookings.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#0D0D0F] p-3.5 text-xs sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[#FAFAFA]">
                        {b.date} • {String(b.startHour).padStart(2, "0")}h–
                        {String(b.endHour).padStart(2, "0")}h
                      </span>
                      <StatusBadge
                        status={b.status === "CONFIRMED" ? "success" : "neutral"}
                        label={b.status}
                      />
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-[#71717A]">
                      {b.optionName} • {b.clientName} ({b.clientWhatsapp})
                    </div>
                  </div>
                  <select
                    value={b.status}
                    onChange={(e) => updateStatus("BOOKING", b.id, e.target.value)}
                    className="rounded-lg border border-white/[0.08] bg-[#18181B] px-2.5 py-1.5 text-[11px] text-[#FAFAFA]"
                  >
                    <option value="PENDING_PAYMENT">Aguardando Pgto</option>
                    <option value="CONFIRMED">Confirmado</option>
                    <option value="COMPLETED">Concluído</option>
                    <option value="CANCELLED">Cancelado</option>
                  </select>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
