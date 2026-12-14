"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, X } from "lucide-react";

export interface WizardStep {
  id: string;
  label: string;
  description?: string;
}

interface AnimatedWindowModalProps {
  open: boolean;
  onClose: () => void;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  size?: "md" | "lg" | "xl";
  steps?: WizardStep[];
  currentStep?: number;
  onStepClick?: (index: number) => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

const SIZE_MAP = {
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
};

export function AnimatedWindowModal({
  open,
  onClose,
  eyebrow,
  title,
  subtitle,
  icon,
  size = "lg",
  steps,
  currentStep = 0,
  onStepClick,
  footer,
  children,
}: AnimatedWindowModalProps) {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReduced ? 0.01 : 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-md sm:items-center sm:p-5"
        >
          <motion.div
            initial={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.94, y: 24 }
            }
            animate={
              prefersReduced
                ? { opacity: 1 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            exit={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 16 }
            }
            transition={{
              type: "spring",
              damping: 28,
              stiffness: 320,
              mass: 0.85,
            }}
            onClick={(e) => e.stopPropagation()}
            className={`flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl border border-white/[0.12] bg-[#141418] shadow-[0_32px_90px_-16px_rgba(0,0,0,0.95)] sm:rounded-3xl ${SIZE_MAP[size]}`}
          >
            {/* Window Top Bar */}
            <div className="shrink-0 border-b border-white/[0.08] bg-[#19191E]/95 px-5 py-4 sm:px-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 items-start gap-3">
                  {icon && (
                    <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-signal/30 bg-signal/15 text-signal">
                      {icon}
                    </div>
                  )}
                  <div className="min-w-0">
                    {eyebrow && (
                      <div className="font-mono text-[10px] font-semibold tracking-[0.2em] text-signal uppercase">
                        {eyebrow}
                      </div>
                    )}
                    <h2 className="mt-0.5 truncate font-display text-lg font-bold text-[#F5F5F5] sm:text-xl">
                      {title}
                    </h2>
                    {subtitle && (
                      <p className="mt-0.5 text-xs text-[#A1A1AA]">{subtitle}</p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Fechar janela"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-[#121215] text-[#A1A1AA] transition-colors hover:border-white/25 hover:text-[#F5F5F5]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Optional Step-by-Step Guided Progress Bar */}
              {steps && steps.length > 1 && (
                <div className="mt-4 grid gap-2" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
                  {steps.map((step, idx) => {
                    const isDone = idx < currentStep;
                    const isCurrent = idx === currentStep;
                    const clickable = Boolean(onStepClick);
                    return (
                      <button
                        key={step.id}
                        type="button"
                        disabled={!clickable}
                        onClick={() => onStepClick?.(idx)}
                        className={`group flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition-all ${
                          isCurrent
                            ? "border-signal/60 bg-signal/12 text-[#F5F5F5]"
                            : isDone
                              ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-200 hover:border-emerald-500/45"
                              : "border-white/[0.06] bg-[#121215] text-[#71717A] hover:border-white/[0.14]"
                        }`}
                      >
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-bold ${
                            isCurrent
                              ? "bg-signal text-[#0B0B0C]"
                              : isDone
                                ? "bg-emerald-500/30 text-emerald-200"
                                : "bg-white/[0.06] text-[#71717A]"
                          }`}
                        >
                          {isDone ? <Check className="h-3 w-3" /> : idx + 1}
                        </span>
                        <span className="truncate text-[11px] font-medium">
                          {step.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Scrollable Body with Smooth Step Transition */}
            <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 sm:py-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={steps ? `step-${currentStep}` : "content"}
                  initial={prefersReduced ? { opacity: 1 } : { opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={prefersReduced ? { opacity: 1 } : { opacity: 0, x: -10 }}
                  transition={{ duration: prefersReduced ? 0.01 : 0.16 }}
                >
                  {children}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Sticky Footer */}
            {footer && (
              <div className="shrink-0 border-t border-white/[0.08] bg-[#19191E]/95 px-5 py-4 sm:px-6">
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

