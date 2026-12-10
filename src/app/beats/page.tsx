import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { BeatsStoreView } from "@/components/BeatsStoreView";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "Beats Store — DUACE Music Store",
  description:
    "Loja oficial de beats do produtor musical DUACE. Filtre por BPM, tonalidade e gênero, ouça previews no player global e licencie em BRL ou USD com contrato PDF.",
};

export default function BeatsStorePage() {
  return (
    <div className="min-h-screen bg-obsidian text-silver">
      <Navbar />
      <main>
        <BeatsStoreView />
      </main>
      <Footer />
    </div>
  );
}

