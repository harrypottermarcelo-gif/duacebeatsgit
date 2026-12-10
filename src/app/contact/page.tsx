import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { ContactView } from "@/components/ContactView";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "Contato, Booking & Imprensa — DUACE",
  description:
    "Entre em contato com DUACE para booking de shows, produção musical, licenciamento exclusivo, parcerias comerciais e imprensa. E-mail contato@duace.com.br.",
};

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-obsidian text-silver">
      <Navbar />
      <main>
        <ContactView />
      </main>
      <Footer />
    </div>
  );
}

