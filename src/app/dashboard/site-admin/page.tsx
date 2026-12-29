import { redirect } from "next/navigation";
import { getCurrentSessionFromCookies } from "@/server/auth";
import { getDashboardPathForRole } from "@/server/rbac";
import { toPublicUser } from "@/server/db";
import { SiteAdminDashboard } from "@/components/dashboard/SiteAdminDashboard";
import { IS_PANEL_ENABLED } from "@/lib/demo-mode";
import { PanelUnavailableView } from "@/components/PanelUnavailableView";

export default async function SiteAdminPage() {
  if (!IS_PANEL_ENABLED) {
    return <PanelUnavailableView />;
  }

  const auth = await getCurrentSessionFromCookies();
  if (!auth) redirect("/minha-conta");

  if (auth.user.role !== "ADMIN" && auth.user.role !== "SUPER_ADMIN") {
    redirect(getDashboardPathForRole(auth.user.role));
  }

  return <SiteAdminDashboard initialUser={toPublicUser(auth.user)} />;
}

