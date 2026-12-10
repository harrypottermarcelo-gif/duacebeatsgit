import { redirect } from "next/navigation";
import { getCurrentSessionFromCookies } from "@/server/auth";
import { getDashboardPathForRole } from "@/server/rbac";

export default async function DashboardRouterPage() {
  const auth = await getCurrentSessionFromCookies();
  if (!auth) {
    redirect("/minha-conta");
  }
  redirect(getDashboardPathForRole(auth.user.role));
}

