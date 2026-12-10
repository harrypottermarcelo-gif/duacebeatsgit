import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { PortfolioView } from "@/components/PortfolioView";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "Portfólio & Lançamentos — DUACE",
  description:
    "Lançamentos oficiais com capas e YouTube (Alok, VINNE, MC Lan, Bibi Babydoll, MC GW, MC GP, MC Meno K, Reykon, Kawe, DJ Cia), discografia, Main Shows e cinema.",
};

export default function PortfolioPage() {
  return (
    <div className="min-h-screen bg-obsidian text-silver">
      <Navbar />
      <main>
        <PortfolioView />
      </main>
      <Footer />
    </div>
  );
}

