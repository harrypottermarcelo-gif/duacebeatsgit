import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { PressKitView } from "@/components/PressKitView";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "Press Kit Oficial & PDF — DUACE",
  description:
    "Baixe o Press Kit oficial de DUACE em PDF (PT/EN), copie o release completo, faça download de fotografias oficiais em alta resolução e logotipos em PNG.",
};

export default function PressKitPage() {
  return (
    <div className="min-h-screen bg-obsidian text-silver">
      <Navbar />
      <main>
        <PressKitView />
      </main>
      <Footer />
    </div>
  );
}

