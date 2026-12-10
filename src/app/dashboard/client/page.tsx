import { redirect } from "next/navigation";
import { getCurrentSessionFromCookies } from "@/server/auth";
import { toPublicUser } from "@/server/db";
import { ClientDashboard } from "@/components/dashboard/ClientDashboard";

export default async function ClientDashboardPage() {
  const auth = await getCurrentSessionFromCookies();
  if (!auth) {
    redirect("/minha-conta");
  }

  return <ClientDashboard initialUser={toPublicUser(auth.user)} />;
}

