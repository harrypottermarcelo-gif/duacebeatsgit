import type { Metadata } from "next";
import React, { Suspense } from "react";
import { Navbar } from "@/components/Navbar";
import { CheckoutView } from "@/components/CheckoutView";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "Checkout Seguro — PIX, Cartão BRL & Stripe USD",
  description:
    "Finalize compras de Beats, Plugins, Mix & Master, Sessões de Estúdio e Mentorias com pagamento verificado via Mercado Pago (PIX/Cartão BRL) ou Stripe (USD).",
};

export default function CheckoutPage() {
  return (
    <div className="min-h-screen bg-obsidian text-silver">
      <Navbar />
      <main>
        <Suspense
          fallback={
            <div className="py-36 text-center font-mono text-xs text-muted-dark">
              Carregando checkout...
            </div>
          }
        >
          <CheckoutView />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}

