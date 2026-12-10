"use client";

import React from "react";
import Link from "next/link";
import { FileText, Lock, ShoppingBag, Trash2, X } from "lucide-react";
import { useAppPreferences } from "@/lib/i18n";
import { useStore } from "@/lib/store-context";

export function CartDrawer() {
  const { locale, currency, formatPrice } = useAppPreferences();
  const { cart, cartOpen, setCartOpen, removeFromCart, clearCart, cartTotalBrl, cartTotalUsd } =
    useStore();

  if (!cartOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-obsidian/75 backdrop-blur-sm"
      onClick={() => setCartOpen(false)}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col border-l border-white/12 bg-graphite text-silver shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.18em] text-alabaster uppercase">
            <ShoppingBag className="h-4 w-4 text-signal" />
            <span>
              {locale === "pt" ? `Carrinho (${cart.length})` : `Cart (${cart.length})`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            className="rounded p-1.5 text-muted-dark hover:bg-white/10 hover:text-alabaster"
            aria-label="Close cart"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <ShoppingBag className="h-10 w-10 text-muted-dark/50" />
              <p className="mt-4 text-sm text-muted-dark">
                {locale === "pt"
                  ? "Seu carrinho está vazio."
                  : "Your cart is currently empty."}
              </p>
              <div className="mt-5 flex gap-2">
                <Link
                  href="/beats"
                  onClick={() => setCartOpen(false)}
                  className="rounded-md bg-signal px-4 py-2 font-mono text-xs font-semibold text-obsidian uppercase"
                >
                  Beats
                </Link>
                <Link
                  href="/plugins"
                  onClick={() => setCartOpen(false)}
                  className="rounded-md border border-white/15 bg-obsidian px-4 py-2 font-mono text-xs text-alabaster uppercase"
                >
                  Plugins
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {cart.map((item) => (
                <div
                  key={item.key}
                  className="rounded-xl border border-white/10 bg-obsidian p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-[9px] tracking-widest text-signal uppercase">
                        {item.type}
                      </span>
                      <div className="font-display text-base font-bold text-alabaster">
                        {item.title}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-muted-dark">
                        {item.subtitle}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.key)}
                      className="rounded p-1 text-muted-dark hover:text-red-400"
                      aria-label={`Remove ${item.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-white/8 pt-3">
                    {item.type === "BEAT" && item.licenseCode ? (
                      <a
                        href={`/api/contracts/preview?beatSlug=${item.slug}&tier=${item.licenseCode}&lang=${locale}&currency=${currency}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-[10px] text-bronze-soft hover:underline"
                      >
                        <FileText className="h-3 w-3" />
                        {locale === "pt" ? "Contrato PDF" : "Contract PDF"}
                      </a>
                    ) : item.type === "PLUGIN" ? (
                      <span className="font-mono text-[10px] text-muted-dark">
                        Key + Installers
                      </span>
                    ) : (
                      <span className="font-mono text-[10px] text-muted-dark">
                        {locale === "pt" ? "Download Digital" : "Digital Download"}
                      </span>
                    )}
                    <span className="font-mono text-sm font-bold text-alabaster">
                      {formatPrice(item.priceBrl, item.priceUsd)}
                    </span>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={clearCart}
                className="font-mono text-[10px] text-muted-dark underline hover:text-silver"
              >
                {locale === "pt" ? "Limpar carrinho" : "Clear cart"}
              </button>
            </div>
          )}
        </div>

        {/* Footer / Checkout Gate Notice */}
        {cart.length > 0 && (
          <div className="border-t border-white/10 bg-obsidian p-6">
            <div className="flex items-baseline justify-between">
              <span className="font-mono text-xs text-muted-dark uppercase">
                Total ({currency})
              </span>
              <span className="font-mono text-2xl font-bold text-alabaster">
                {formatPrice(cartTotalBrl, cartTotalUsd)}
              </span>
            </div>

            <div className="mt-4 rounded-lg border border-bronze/30 bg-bronze/10 p-3 text-[11px] leading-relaxed text-bronze-soft">
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase">
                <Lock className="h-3.5 w-3.5" />
                {locale === "pt"
                  ? "PIX / Cartão BRL & Stripe USD"
                  : "PIX / Card BRL & Stripe USD"}
              </div>
              <p className="mt-1 text-silver/80">
                {locale === "pt"
                  ? "Downloads digitais e contratos definitivos são liberados automaticamente após confirmação de webhook."
                  : "Digital downloads and final contracts unlock automatically after verified webhook confirmation."}
              </p>
            </div>

            <Link
              href="/checkout"
              onClick={() => setCartOpen(false)}
              className="mt-4 inline-flex w-full items-center justify-center rounded-md bg-signal py-3 font-mono text-xs font-semibold tracking-wider text-obsidian uppercase hover:bg-signal-hover"
            >
              {locale === "pt" ? "Ir para Checkout Seguro" : "Proceed to Secure Checkout"}
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}

