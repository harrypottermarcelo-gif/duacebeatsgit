import { NextRequest, NextResponse } from "next/server";
import { requireUserPermission } from "@/server/auth";
import { readDb } from "@/server/db";

export async function GET(req: NextRequest) {
  const auth = await requireUserPermission(req, "audit.view");
  if (!auth.ok) return auth.response;

  const db = await readDb();
  return NextResponse.json({ auditLogs: db.auditLogs.slice(0, 150) });
}

