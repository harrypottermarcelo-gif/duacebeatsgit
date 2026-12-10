"use client";

import React from "react";
import { AlertCircle, CheckCircle2, ChevronRight, Inbox, Loader2, X } from "lucide-react";

export interface PillTab {
  id: string;
  label: string;
  icon?: React.ReactNode;
  badge?: string | number;
}

export function PillNavigation({
  items,
  activeId,
  onChange,
}: {
  items: PillTab[];
  activeId: string;
  onChange: (id: string) => void;
}) {
  return (
    <div
      role="tablist"
      className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-2xl border border-white/[0.08] bg-[#121215] p-1"
    >
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal ${
              active
                ? "bg-[#202026] text-[#F5F5F5] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                : "text-[#A1A1AA] hover:text-[#F5F5F5]"
            }`}
          >
            {item.icon && (
              <span className={active ? "text-signal" : "text-[#71717A]"}>{item.icon}</span>
            )}
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                  active
                    ? "bg-signal/15 text-signal"
                    : "bg-white/[0.05] text-[#71717A]"
                }`}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  accent = "default",
  onClick,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: React.ReactNode;
  accent?: "default" | "signal" | "bronze" | "emerald";
  onClick?: () => void;
}) {
  const valueColor =
    accent === "signal"
      ? "text-signal"
      : accent === "bronze"
        ? "text-bronze-soft"
        : accent === "emerald"
          ? "text-emerald-400"
          : "text-[#F5F5F5]";

  const Comp = onClick ? "button" : "div";

  return (
    <Comp
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#19191E] p-5 text-left transition-all ${
        onClick
          ? "cursor-pointer hover:border-white/[0.16] hover:bg-[#202026] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal"
          : ""
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#A1A1AA]">{label}</span>
        {icon && (
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#121215] text-[#71717A] transition-colors group-hover:text-signal">
            {icon}
          </span>
        )}
      </div>
      <div className={`mt-3 font-display text-2xl font-bold tracking-tight sm:text-3xl ${valueColor}`}>
        {value}
      </div>
      {hint && <div className="mt-1.5 text-[11px] text-[#71717A]">{hint}</div>}
    </Comp>
  );
}

export function SectionHeader({
  breadcrumbs,
  title,
  description,
  actions,
}: {
  breadcrumbs?: string[];
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        {breadcrumbs && breadcrumbs.length > 0 && (
          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-[#71717A]">
            {breadcrumbs.map((b, i) => (
              <React.Fragment key={`${b}-${i}`}>
                {i > 0 && <ChevronRight className="h-3 w-3 opacity-60" />}
                <span className={i === breadcrumbs.length - 1 ? "text-[#A1A1AA]" : ""}>{b}</span>
              </React.Fragment>
            ))}
          </div>
        )}
        <h2 className="font-display text-2xl font-bold tracking-tight text-[#F5F5F5]">
          {title}
        </h2>
        {description && <p className="mt-1 text-sm text-[#A1A1AA]">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.1] bg-[#121215]/70 px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.08] bg-[#19191E] text-[#71717A]">
        {icon || <Inbox className="h-5 w-5" />}
      </div>
      <h3 className="mt-4 text-sm font-semibold text-[#F5F5F5]">{title}</h3>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-[#A1A1AA]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function LoadingState({ label = "Carregando..." }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2.5 rounded-2xl border border-white/[0.08] bg-[#19191E] p-12 text-xs text-[#A1A1AA]">
      <Loader2 className="h-4 w-4 animate-spin text-signal" />
      <span>{label}</span>
    </div>
  );
}

export function StatusBadge({
  status,
  label,
}: {
  status: "success" | "warning" | "danger" | "neutral" | "signal";
  label: string;
}) {
  const styles = {
    success: "border-emerald-500/25 bg-emerald-500/10 text-emerald-300",
    warning: "border-amber-500/25 bg-amber-500/10 text-amber-300",
    danger: "border-red-500/25 bg-red-500/10 text-red-300",
    signal: "border-signal/30 bg-signal/15 text-signal",
    neutral: "border-white/[0.1] bg-white/[0.04] text-[#A1A1AA]",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${styles[status]}`}
    >
      {label}
    </span>
  );
}

export function ToastBanner({
  toast,
  onDismiss,
}: {
  toast: { ok: boolean; text: string } | null;
  onDismiss?: () => void;
}) {
  if (!toast) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-medium ${
        toast.ok
          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
          : "border-red-500/30 bg-red-500/10 text-red-200"
      }`}
    >
      <div className="flex items-center gap-2.5">
        {toast.ok ? (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
        ) : (
          <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
        )}
        <span>{toast.text}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg p-1 opacity-70 hover:opacity-100"
          aria-label="Fechar aviso"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirmar",
  danger = false,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onCancel}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        className="w-full max-w-md rounded-3xl border border-white/[0.1] bg-[#19191E] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="font-display text-lg font-bold text-[#F5F5F5]">{title}</h3>
        <p className="mt-2 text-xs leading-relaxed text-[#A1A1AA]">{description}</p>
        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-white/[0.12] bg-[#121215] px-4 py-2 text-xs font-medium text-[#A1A1AA] hover:text-[#F5F5F5]"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-full px-5 py-2 text-xs font-semibold ${
              danger
                ? "bg-red-500 text-white hover:bg-red-600"
                : "bg-signal text-[#0B0B0C] hover:bg-signal-hover"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

