"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Command, Search, X } from "lucide-react";

export interface GlobalSearchItem {
  id: string;
  category: string;
  title: string;
  subtitle?: string;
  keywords?: string[];
  icon?: React.ReactNode;
  onSelect: () => void;
}

export function GlobalSearchModal({
  open,
  onClose,
  items,
  placeholder = "Buscar função, beat, pedido, usuário ou serviço...",
}: {
  open: boolean;
  onClose: () => void;
  items: GlobalSearchItem[];
  placeholder?: string;
}) {
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 12);
    return items
      .filter((item) => {
        const hay = [item.title, item.subtitle || "", item.category, ...(item.keywords || [])]
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 18);
  }, [items, query]);

  const grouped = useMemo(() => {
    const map = new Map<string, GlobalSearchItem[]>();
    for (const item of filtered) {
      const list = map.get(item.category) || [];
      list.push(item);
      map.set(item.category, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIdx((i) => (filtered.length > 0 ? (i + 1) % filtered.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIdx((i) =>
          filtered.length > 0 ? (i - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === "Enter" && filtered[activeIdx]) {
        e.preventDefault();
        filtered[activeIdx].onSelect();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, filtered, activeIdx, onClose]);

  if (!open) return null;

  let flatCursor = -1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-4 pt-16 backdrop-blur-md sm:pt-24"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Busca Global"
        className="w-full max-w-xl overflow-hidden rounded-3xl border border-white/[0.1] bg-[#19191E] shadow-[0_30px_90px_-20px_rgba(0,0,0,0.95)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Input Row */}
        <div className="flex items-center gap-3 border-b border-white/[0.08] px-5 py-4">
          <Search className="h-4 w-4 shrink-0 text-signal" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            className="w-full bg-transparent text-sm text-[#F5F5F5] outline-none placeholder:text-[#71717A]"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#71717A] hover:bg-white/[0.06] hover:text-[#F5F5F5]"
            aria-label="Fechar busca"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Grouped Results */}
        <div className="max-h-[420px] overflow-y-auto p-3">
          {filtered.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-[#F5F5F5]">
                Nenhum resultado encontrado para &ldquo;{query}&rdquo;
              </p>
              <p className="mt-1 text-xs text-[#71717A]">
                Tente buscar por beat, pedido, licença, cupom, agenda, download ou senha.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {grouped.map(([category, groupItems]) => (
                <div key={category}>
                  <div className="mb-1.5 px-3 font-mono text-[10px] font-semibold tracking-wider text-[#71717A] uppercase">
                    {category}
                  </div>
                  <div className="space-y-1">
                    {groupItems.map((item) => {
                      flatCursor += 1;
                      const idx = flatCursor;
                      const highlighted = idx === activeIdx;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onMouseEnter={() => setActiveIdx(idx)}
                          onClick={() => {
                            item.onSelect();
                            onClose();
                          }}
                          className={`flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-colors ${
                            highlighted
                              ? "bg-[#202026] text-[#F5F5F5]"
                              : "text-[#A1A1AA] hover:bg-white/[0.04]"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${
                                highlighted
                                  ? "border-signal/40 bg-signal/15 text-signal"
                                  : "border-white/[0.08] bg-[#121215] text-[#71717A]"
                              }`}
                            >
                              {item.icon || <Command className="h-3.5 w-3.5" />}
                            </span>
                            <div className="min-w-0">
                              <div className="truncate text-xs font-semibold text-[#F5F5F5]">
                                {item.title}
                              </div>
                              {item.subtitle && (
                                <div className="truncate text-[11px] text-[#71717A]">
                                  {item.subtitle}
                                </div>
                              )}
                            </div>
                          </div>
                          <ArrowRight
                            className={`h-3.5 w-3.5 shrink-0 transition-opacity ${
                              highlighted ? "text-signal opacity-100" : "opacity-0"
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer keyboard hints */}
        <div className="flex items-center justify-between border-t border-white/[0.08] bg-[#121215] px-5 py-2.5 font-mono text-[10px] text-[#71717A]">
          <span>↑↓ navegar • Enter abrir • Esc fechar</span>
          <span>Filtrado pelas suas permissões</span>
        </div>
      </div>
    </div>
  );
}

