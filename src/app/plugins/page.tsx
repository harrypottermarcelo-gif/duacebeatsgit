import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { PluginsStoreView } from "@/components/PluginsStoreView";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "Plugins de Áudio — DUACE Audio Software",
  description:
    "Loja oficial de plugins de áudio VST3, AU e AAX de DUACE com licenciamento por chave/dispositivo, instaladores macOS/Windows e atualizações.",
};

export default function PluginsStorePage() {
  return (
    <div className="min-h-screen bg-obsidian text-silver">
      <Navbar />
      <main>
        <PluginsStoreView />
      </main>
      <Footer />
    </div>
  );
}

