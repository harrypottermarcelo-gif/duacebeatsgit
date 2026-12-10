import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { BeatDetailView } from "@/components/BeatDetailView";
import { Footer } from "@/components/Footer";
import { STORE_BEATS_CATALOG } from "@/data/store";

export function generateStaticParams() {
  return STORE_BEATS_CATALOG.map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const beat = STORE_BEATS_CATALOG.find((b) => b.slug === slug);
  if (!beat) return { title: "Beat não encontrado — DUACE" };
  return {
    title: `${beat.title} (${beat.bpm} BPM, ${beat.musicalKey} ${beat.scale}) — DUACE Beats`,
    description: beat.descriptionPt,
  };
}

export default async function BeatDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const beat = STORE_BEATS_CATALOG.find((b) => b.slug === slug);
  if (!beat) notFound();

  return (
    <div className="min-h-screen bg-obsidian text-silver">
      <Navbar />
      <main>
        <BeatDetailView beat={beat} />
      </main>
      <Footer />
    </div>
  );
}

