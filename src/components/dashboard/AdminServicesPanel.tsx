"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Calendar, CheckCircle2, Clock, Download, ShieldAlert, Sliders } from "lucide-react";
import {
  EmptyState,
  LoadingState,
  StatCard,
  StatusBadge,
} from "@/components/dashboard/ui/DashboardPrimitives";

interface AdminServiceReq {
  id: string;
  orderId?: string | null;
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
  orderId?: string | null;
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
  view?: "ALL" | "MIX_MASTER" | "BOOKINGS" | "AGENDA";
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
    return <LoadingState label="Carregando agenda e compromissos..." />;
  }

  // Unified Agenda Mode: ALL commitments from placed orders (Sessions + Mentorships + Paid Mix & Master)
  if (view === "AGENDA" || view === "BOOKINGS") {
    const confirmedBookings = bookings.filter((b) => b.status === "CONFIRMED");
    const pendingBookings = bookings.filter((b) => b.status === "PENDING_PAYMENT");
    const completedBookings = bookings.filter((b) => b.status === "COMPLETED");
    const activeMixCommitments = services.filter(
      (s) => s.status === "IN_PROGRESS" || s.status === "IN_REVIEW"
    );

    const totalConfirmed = confirmedBookings.length + activeMixCommitments.length;

    return (
      <div className="space-y-5">
        {notice && (
          <div
            className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
              notice.ok
                ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-200"
                : "border-red-500/25 bg-red-500/10 text-red-200"
            }`}
          >
            {notice.ok ? <CheckCircle2 className="h-4 w-4" /> : <ShieldAlert className="h-4 w-4" />}
            <span>{notice.text}</span>
          </div>
        )}

        {/* 3 Proportional Agenda Summary Blocks */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5">
          <StatCard
            label="Compromissos Confirmados"
            value={totalConfirmed}
            hint="Pedidos pagos na agenda"
            icon={<Calendar className="h-4 w-4" />}
            accent={totalConfirmed > 0 ? "emerald" : "default"}
          />
          <StatCard
            label="Aguardando Pagamento"
            value={pendingBookings.length}
            hint="Reservas ainda não pagas"
            icon={<Clock className="h-4 w-4" />}
          />
          <StatCard
            label="Concluídos"
            value={completedBookings.length}
            hint="Sessões finalizadas"
            icon={<CheckCircle2 className="h-4 w-4" />}
          />
        </div>

        {/* Confirmed Commitments from Paid Orders */}
        <div className="rounded-2xl border border-white/[0.07] bg-[#111113] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-400">
                <Calendar className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-[#FAFAFA]">
                  Compromissos Confirmados (Pedidos Efetuados)
                </h3>
                <p className="text-xs text-[#71717A]">
                  Sessões presenciais, mentorias e entregas de Mix &amp; Master com pedido confirmado
                </p>
              </div>
            </div>
            <StatusBadge status="success" label={`${totalConfirmed} ativo(s)`} />
          </div>

          <div className="mt-5 space-y-3">
            {totalConfirmed === 0 ? (
              <EmptyState
                icon={<Calendar className="h-5 w-5" />}
                title="Nenhum compromisso confirmado ainda"
                description="Assim que um pedido de Sessão de Estúdio, Mentoria ou Mix & Master for pago, o compromisso aparecerá automaticamente aqui."
              />
            ) : (
              <>
                {confirmedBookings.map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-emerald-500/20 bg-[#0D0D0F] p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-[#1A1A1D] px-2.5 py-1 font-mono text-xs font-semibold text-[#FAFAFA]">
                          {b.date} • {String(b.startHour).padStart(2, "0")}h–
                          {String(b.endHour).padStart(2, "0")}h
                        </span>
                        <StatusBadge status="success" label="Confirmado" />
                        <StatusBadge status="neutral" label={b.modality === "ONLINE" ? "Online" : "Presencial"} />
                      </div>
                      <div className="mt-2 text-sm font-semibold text-[#FAFAFA]">
                        {b.optionName}
                      </div>
                      <div className="mt-0.5 text-xs text-[#71717A]">
                        {b.clientName} • {b.clientWhatsapp} • {b.currency} {b.totalAmount}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <a
                        href={`/api/services/bookings/${b.id}/ics`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#18181B] px-3 py-2 text-xs text-[#FAFAFA] hover:bg-[#222226]"
                      >
                        <Download className="h-3.5 w-3.5" /> .ICS
                      </a>
                      <select
                        value={b.status}
                        onChange={(e) => updateStatus("BOOKING", b.id, e.target.value)}
                        className="rounded-lg border border-white/[0.1] bg-[#18181B] px-3 py-2 text-xs text-[#FAFAFA]"
                      >
                        <option value="CONFIRMED">Confirmado</option>
                        <option value="COMPLETED">Concluído</option>
                        <option value="CANCELLED">Cancelado</option>
                      </select>
                    </div>
                  </div>
                ))}

                {activeMixCommitments.map((s) => (
                  <div
                    key={s.id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-signal/25 bg-[#0D0D0F] p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status="signal" label="Mix & Master" />
                        <StatusBadge
                          status="warning"
                          label={s.status === "IN_REVIEW" ? "Em Revisão" : "Em Produção"}
                        />
                      </div>
                      <div className="mt-2 text-sm font-semibold text-[#FAFAFA]">
                        {s.projectTitle} — {s.packageName}
                      </div>
                      <div className="mt-0.5 text-xs text-[#71717A]">
                        {s.clientName} ({s.clientEmail}) • {s.currency} {s.amount}
                      </div>
                    </div>

                    <select
                      value={s.status}
                      onChange={(e) => updateStatus("SERVICE_REQUEST", s.id, e.target.value)}
                      className="rounded-lg border border-white/[0.1] bg-[#18181B] px-3 py-2 text-xs text-[#FAFAFA]"
                    >
                      <option value="IN_PROGRESS">Em Produção</option>
                      <option value="IN_REVIEW">Em Revisão</option>
                      <option value="DELIVERED">Entregue</option>
                      <option value="CANCELLED">Cancelado</option>
                    </select>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>

        {/* Pending Payment Reservations (separated clearly) */}
        {pendingBookings.length > 0 && (
          <div className="rounded-2xl border border-white/[0.07] bg-[#111113] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#A1A1AA]">
                Reservas Aguardando Pagamento ({pendingBookings.length})
              </h3>
              <StatusBadge status="warning" label="Não pago" />
            </div>

            <div className="mt-4 space-y-2.5">
              {pendingBookings.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#0D0D0F] p-4 text-xs sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="font-mono font-semibold text-[#FAFAFA]">
                      {b.date} • {String(b.startHour).padStart(2, "0")}h–
                      {String(b.endHour).padStart(2, "0")}h — {b.optionName}
                    </div>
                    <div className="mt-0.5 text-[#71717A]">
                      {b.clientName} • {b.clientWhatsapp}
                    </div>
                  </div>
                  <select
                    value={b.status}
                    onChange={(e) => updateStatus("BOOKING", b.id, e.target.value)}
                    className="rounded-lg border border-white/[0.08] bg-[#18181B] px-3 py-1.5 text-xs text-[#FAFAFA]"
                  >
                    <option value="PENDING_PAYMENT">Aguardando Pgto</option>
                    <option value="CONFIRMED">Confirmar Manual</option>
                    <option value="CANCELLED">Cancelar</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Mix & Master Orders Status Block (embedded inside Pedidos)
  return (
    <div className="rounded-2xl border border-white/[0.07] bg-[#111113] p-5 sm:p-6">
      {notice && (
        <div
          className={`mb-4 flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium ${
            notice.ok
              ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-200"
              : "border-red-500/25 bg-red-500/10 text-red-200"
          }`}
        >
          {notice.ok ? <CheckCircle2 className="h-4 w-4" /> : <ShieldAlert className="h-4 w-4" />}
          <span>{notice.text}</span>
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1A1A1D] text-[#FAFAFA]">
            <Sliders className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-[#FAFAFA]">
              Status de Serviços — Mix &amp; Master ({services.length})
            </h3>
            <p className="text-xs text-[#71717A]">
              Pedidos de engenharia de áudio e andamento de entrega
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-2.5">
        {services.length === 0 ? (
          <EmptyState
            icon={<Sliders className="h-4 w-4" />}
            title="Sem pedidos de Mix & Master"
            description="Quando um artista contratar Mix & Master, o status do pedido aparecerá aqui."
          />
        ) : (
          services.map((s) => (
            <div
              key={s.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#0D0D0F] p-4 text-xs sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-sm font-semibold text-[#FAFAFA]">
                    {s.projectTitle}
                  </span>
                  <StatusBadge
                    status={
                      s.status === "DELIVERED"
                        ? "success"
                        : s.status === "CANCELLED"
                          ? "danger"
                          : "warning"
                    }
                    label={s.status}
                  />
                </div>
                <div className="mt-1 truncate text-xs text-[#71717A]">
                  {s.packageName} • {s.clientName} ({s.clientEmail}) • {s.currency} {s.amount}
                </div>
              </div>
              <select
                value={s.status}
                onChange={(e) => updateStatus("SERVICE_REQUEST", s.id, e.target.value)}
                className="rounded-lg border border-white/[0.08] bg-[#18181B] px-3 py-2 text-xs text-[#FAFAFA]"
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
  );
}
