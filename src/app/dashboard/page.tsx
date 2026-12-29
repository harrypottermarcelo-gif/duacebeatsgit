import { redirect } from "next/navigation";
import { getCurrentSessionFromCookies } from "@/server/auth";
import { getDashboardPathForRole } from "@/server/rbac";
import { IS_PANEL_ENABLED } from "@/lib/demo-mode";
import { PanelUnavailableView } from "@/components/PanelUnavailableView";

export default async function DashboardRouterPage() {
  if (!IS_PANEL_ENABLED) {
    return <PanelUnavailableView />;
  }

  const auth = await getCurrentSessionFromCookies();
  if (!auth) {
    redirect("/minha-conta");
  }
  redirect(getDashboardPathForRole(auth.user.role));
}

