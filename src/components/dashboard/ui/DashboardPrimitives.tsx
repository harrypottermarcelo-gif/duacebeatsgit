"use client";

import React from "react";
import { AlertCircle, CheckCircle2, Inbox, Loader2, X } from "lucide-react";

export interface PillItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  badge?: number | string;
}

/**
 * Clean minimalist tab navigation (Linear / Radix pure-black underline + subtle pill)
 */
export function PillNavigation({
  items,
  activeId,
  onChange,
  className = "",
}: {
  items: PillItem[];
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={`flex items-center gap-1 overflow-x-auto border-b border-white/[0.07] pb-2 ${className}`}
    >
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            role="tab"
            aria-selected={active}
            type="button"
            onClick={() => onChange(item.id)}
            className={`relative inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 sm:text-[13px] ${
              active
                ? "bg-[#1A1A1D] text-[#FAFAFA]"
                : "text-[#71717A] hover:bg-white/[0.03] hover:text-[#D4D4D8]"
            }`}
          >
            {item.icon && (
              <span className={active ? "text-[#FAFAFA]" : "text-[#71717A]"}>
                {item.icon}
              </span>
            )}
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span
                className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                  active
                    ? "bg-white/[0.1] text-[#FAFAFA]"
                    : "bg-white/[0.04] text-[#71717A]"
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

/**
 * Ultra-clean monochrome KPI StatCard matching the pure-black reference aesthetic
 * Uses crisp Inter tabular-nums (never stretched wide display fonts on numbers)
 */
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
  accent?: "default" | "signal" | "emerald" | "bronze";
  onClick?: () => void;
}) {
  const hintColor = {
    default: "text-[#71717A]",
    signal: "text-signal",
    emerald: "text-emerald-400",
    bronze: "text-[#A1A1AA]",
  }[accent];

  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`group flex flex-col justify-between rounded-2xl border border-white/[0.07] bg-[#111113] p-5 text-left transition-colors sm:p-6 ${
        onClick
          ? "cursor-pointer hover:border-white/[0.14] hover:bg-[#141417] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
          : ""
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#A1A1AA] sm:text-[13px]">{label}</span>
        {icon && <span className="text-[#52525B]">{icon}</span>}
      </div>
      <div className="mt-3.5 flex flex-wrap items-baseline gap-2">
        <span className="font-sans text-3xl font-semibold tracking-tight text-[#FAFAFA] tabular-nums">
          {value}
        </span>
      </div>
      {hint && <p className={`mt-2 text-xs ${hintColor}`}>{hint}</p>}
    </Tag>
  );
}

/**
 * Compact Section Header (zero clutter, single line on desktop, stacked cleanly on mobile)
 */
export function SectionHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  breadcrumbs?: string[];
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <div className="min-w-0">
        <h2 className="font-sans text-base font-semibold tracking-tight text-[#FAFAFA]">
          {title}
        </h2>
        {description && (
          <p className="mt-0.5 text-xs text-[#71717A]">{description}</p>
        )}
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
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.08] bg-[#0D0D0F] px-5 py-10 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.07] bg-[#141416] text-[#71717A]">
        {icon || <Inbox className="h-4 w-4" />}
      </div>
      <h3 className="mt-3 text-sm font-medium text-[#FAFAFA]">{title}</h3>
      <p className="mt-1 max-w-sm text-xs text-[#71717A]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingState({ label = "Carregando..." }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2.5 rounded-2xl border border-white/[0.07] bg-[#111113] p-10 text-xs text-[#A1A1AA]">
      <Loader2 className="h-4 w-4 animate-spin text-[#FAFAFA]" />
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
    success: "bg-emerald-500/12 text-emerald-400",
    warning: "bg-amber-500/12 text-amber-300",
    danger: "bg-red-500/12 text-red-400",
    signal: "bg-signal/15 text-signal",
    neutral: "bg-white/[0.06] text-[#A1A1AA]",
  };
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 font-sans text-[11px] font-medium ${styles[status]}`}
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
      className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium ${
        toast.ok
          ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-200"
          : "border-red-500/25 bg-red-500/10 text-red-200"
      }`}
    >
      <div className="flex items-center gap-2">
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
  cancelLabel = "Cancelar",
  danger = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-white/[0.1] bg-[#141416] p-6 shadow-2xl"
      >
        <h3
          id="confirm-dialog-title"
          className="font-sans text-base font-semibold text-[#FAFAFA]"
        >
          {title}
        </h3>
        <p className="mt-2 text-xs leading-relaxed text-[#A1A1AA]">{description}</p>
        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-white/[0.1] bg-[#1A1A1D] px-4 py-2 text-xs font-medium text-[#A1A1AA] hover:text-[#FAFAFA]"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-lg px-4 py-2 text-xs font-semibold ${
              danger
                ? "bg-red-500 text-white hover:bg-red-600"
                : "bg-[#FAFAFA] text-[#09090B] hover:bg-white"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
