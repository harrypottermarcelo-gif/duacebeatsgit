import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { getClientIp, requireAuthenticatedUser } from "@/server/auth";
import { appendAudit, mutateDb, readDb } from "@/server/db";

export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ productId: string }> }
) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const { productId } = await context.params;
  const db = await readDb();
  const product = db.products.find((p) => p.id === productId);

  if (!product) {
    return NextResponse.json({ error: "Produto não encontrado." }, { status: 404 });
  }

  // SECURITY: Verify paid entitlement (or SUPER_ADMIN owner) before releasing any private digital file
  const hasEntitlement =
    auth.user.role === "SUPER_ADMIN" ||
    db.orders.some(
      (o) =>
        o.userId === auth.user.id &&
        o.status === "PAID" &&
        o.items.some((i) => i.productId === product.id)
    );

  if (!hasEntitlement) {
    await mutateDb((d) => {
      appendAudit(d, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: "UNAUTHORIZED_DOWNLOAD_BLOCKED",
        entityType: "PRODUCT",
        entityId: product.id,
        details: "Tentativa de download de arquivo digital sem licença paga confirmada.",
        ip: getClientIp(req),
      });
    });

    return NextResponse.json(
      { error: "Download bloqueado. Nenhuma licença paga encontrada para este produto." },
      { status: 403 }
    );
  }

  if (!product.privateFileKey) {
    return NextResponse.json(
      { error: "Nenhum arquivo digital anexado a este produto ainda." },
      { status: 404 }
    );
  }

  // Prevent path traversal while supporting private-uploads/ and private-uploads/ai-beats/
  const privRoot = path.resolve(process.cwd(), "data", "private-uploads");
  const normalizedKey = product.privateFileKey.replace(/\\/g, "/").replace(/^\/+/, "");
  const fullPath = path.resolve(privRoot, normalizedKey);
  if (!fullPath.startsWith(privRoot + path.sep)) {
    return NextResponse.json({ error: "Caminho de arquivo inválido." }, { status: 400 });
  }
  const safeName = path.basename(fullPath);

  try {
    const bytes = await fs.readFile(fullPath);
    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${safeName}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "Arquivo não encontrado no storage privado." }, { status: 404 });
  }
}

