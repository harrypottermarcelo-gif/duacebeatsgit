import { NextRequest, NextResponse } from "next/server";
import { requireUserPermission } from "@/server/auth";
import { readDb } from "@/server/db";
import { buildManualPublishingPackageText } from "@/server/social-publishers";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireUserPermission(req, "marketplace.manage");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const db = await readDb();
  const job = db.publicationJobs.find((j) => j.id === id);
  if (!job) {
    return NextResponse.json({ error: "Publicação não encontrada." }, { status: 404 });
  }

  const txt = buildManualPublishingPackageText(job);
  return new NextResponse(txt, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename="DUACE-${job.channel}-${job.id}.txt"`,
      "Cache-Control": "no-store",
    },
  });
}

