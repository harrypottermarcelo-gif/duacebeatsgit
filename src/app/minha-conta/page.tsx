import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { MinhaContaAuthView } from "@/components/MinhaContaAuthView";
import { Footer } from "@/components/Footer";
import { getCurrentSessionFromCookies } from "@/server/auth";
import { getDashboardPathForRole } from "@/server/rbac";
import { IS_PANEL_ENABLED } from "@/lib/demo-mode";
import { PanelUnavailableView } from "@/components/PanelUnavailableView";

export const metadata: Metadata = {
  title: "Minha Conta — DUACE",
  description: "Login, cadastro e recuperação de senha na plataforma oficial DUACE.",
};

export default async function MinhaContaPage() {
  if (!IS_PANEL_ENABLED) {
    return <PanelUnavailableView />;
  }

  const auth = await getCurrentSessionFromCookies();
  if (auth) {
    redirect(getDashboardPathForRole(auth.user.role));
  }

  return (
    <div className="min-h-screen bg-obsidian text-silver">
      <Navbar />
      <main>
        <MinhaContaAuthView />
      </main>
      <Footer />
    </div>
  );
}

