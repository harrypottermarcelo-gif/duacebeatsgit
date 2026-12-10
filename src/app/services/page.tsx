import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { ServicesHubView } from "@/components/ServicesHubView";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "Serviços Profissionais — Mix & Master, Estúdio & Mentorias",
  description:
    "Contrate Mix & Master profissional com comparador Antes/Depois, agende Sessões Presenciais de estúdio com Google Calendar ou reserve Mentorias 1:1 com DUACE.",
};

export default function ServicesPage() {
  return (
    <div className="min-h-screen bg-obsidian text-silver">
      <Navbar />
      <main>
        <ServicesHubView />
      </main>
      <Footer />
    </div>
  );
}

