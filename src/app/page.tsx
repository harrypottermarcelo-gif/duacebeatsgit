import { Navbar } from "@/components/Navbar";
import { HeroPrototype } from "@/components/HeroPrototype";
import { PartnerBrandsShowcase } from "@/components/PartnerBrandsShowcase";
import { MajorReleasesShowcase } from "@/components/MajorReleasesShowcase";
import { EditorialAlabasterSection } from "@/components/EditorialAlabasterSection";
import { OrbitalTelemetryAndGallery } from "@/components/OrbitalTelemetryAndGallery";
import { HomeStoreMinimal } from "@/components/HomeStoreMinimal";
import { OrbitalClosingCta } from "@/components/OrbitalClosingCta";
import { Footer } from "@/components/Footer";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-obsidian text-silver">
      <Navbar />
      <main className="mx-auto w-full text-center">
        <HeroPrototype />
        <PartnerBrandsShowcase theme="dark" showGrid={false} />
        <MajorReleasesShowcase compact />
        <EditorialAlabasterSection />
        <OrbitalTelemetryAndGallery />
        <HomeStoreMinimal />
        <OrbitalClosingCta />
      </main>
      <Footer />
    </div>
  );
}
