import { redirect } from "next/navigation";
import { getCurrentSessionFromCookies } from "@/server/auth";
import { getDashboardPathForRole } from "@/server/rbac";
import { toPublicUser } from "@/server/db";
import { SuperAdminDashboard } from "@/components/dashboard/SuperAdminDashboard";

export default async function SuperAdminPage() {
  const auth = await getCurrentSessionFromCookies();
  if (!auth) {
    redirect("/minha-conta");
  }
  // STRICT SERVER-SIDE RBAC GUARD: Only SUPER_ADMIN (DUACE) may render /dashboard/admin
  if (auth.user.role !== "SUPER_ADMIN") {
    redirect(getDashboardPathForRole(auth.user.role));
  }

  return <SuperAdminDashboard initialUser={toPublicUser(auth.user)} />;
}

