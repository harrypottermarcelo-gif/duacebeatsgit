import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { PluginDetailView } from "@/components/PluginDetailView";
import { Footer } from "@/components/Footer";
import { STORE_PLUGINS_CATALOG } from "@/data/store";

export function generateStaticParams() {
  return STORE_PLUGINS_CATALOG.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const plugin = STORE_PLUGINS_CATALOG.find((p) => p.slug === slug);
  if (!plugin) return { title: "Plugin não encontrado — DUACE" };
  return {
    title: `${plugin.name} (${plugin.formats.join("/")}) — DUACE Audio Software`,
    description: plugin.taglinePt,
  };
}

export default async function PluginDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const plugin = STORE_PLUGINS_CATALOG.find((p) => p.slug === slug);
  if (!plugin) notFound();

  return (
    <div className="min-h-screen bg-obsidian text-silver">
      <Navbar />
      <main>
        <PluginDetailView plugin={plugin} />
      </main>
      <Footer />
    </div>
  );
}

