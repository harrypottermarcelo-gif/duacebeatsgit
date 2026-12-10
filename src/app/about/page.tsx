import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { AboutView } from "@/components/AboutView";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "Sobre DUACE (Marcelo Favilla) — Biografia & Trajetória",
  description:
    "Conheça a trajetória de DUACE: produtor musical, DJ oficial do MC Lan, braço direito do DJ Cia, lançamentos com Alok, Bibi Babydoll, MC GW, MC GP, Reykon e cinema em Gramado/Netflix.",
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-obsidian text-silver">
      <Navbar />
      <main>
        <AboutView />
      </main>
      <Footer />
    </div>
  );
}

