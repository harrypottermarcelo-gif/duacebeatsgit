import { redirect } from "next/navigation";
import { getCurrentSessionFromCookies } from "@/server/auth";
import { toPublicUser } from "@/server/db";
import { ClientDashboard } from "@/components/dashboard/ClientDashboard";
import { IS_PANEL_ENABLED } from "@/lib/demo-mode";
import { PanelUnavailableView } from "@/components/PanelUnavailableView";

export default async function ClientDashboardPage() {
  if (!IS_PANEL_ENABLED) {
    return <PanelUnavailableView />;
  }

  const auth = await getCurrentSessionFromCookies();
  if (!auth) {
    redirect("/minha-conta");
  }

  return <ClientDashboard initialUser={toPublicUser(auth.user)} />;
}

