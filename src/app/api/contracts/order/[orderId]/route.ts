import { NextRequest, NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { requireAuthenticatedUser } from "@/server/auth";
import { readDb } from "@/server/db";
import { DUACE_BRAND } from "@/data/duace";

export const runtime = "nodejs";

function sanitize(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2014/g, "-")
    .replace(/\u2013/g, "-")
    .replace(/\u2022/g, "*")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "");
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ orderId: string }> }
) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const { orderId } = await context.params;
  const db = await readDb();
  const order = db.orders.find((o) => o.id === orderId);

  if (!order) {
    return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
  }

  // Only order owner (matching userId or buyerEmail) or SUPER_ADMIN DUACE may download
  const isOwner =
    auth.user.role === "SUPER_ADMIN" ||
    order.userId === auth.user.id ||
    order.buyerEmail.toLowerCase() === auth.user.email.toLowerCase();

  if (!isOwner) {
    return NextResponse.json({ error: "Acesso negado a este recibo/contrato." }, { status: 403 });
  }

  if (order.status !== "PAID") {
    return NextResponse.json(
      { error: "O contrato definitivo / recibo só é emitido após confirmação do pagamento (PAID)." },
      { status: 403 }
    );
  }

  const pdf = await PDFDocument.create();
  pdf.setTitle(`DUACE Official License & Receipt — ${order.orderNumber}`);
  pdf.setAuthor("DUACE (Marcelo Favilla)");

  const fontRegular = await pdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fontMono = await pdf.embedFont(StandardFonts.Courier);

  const alabaster = rgb(242 / 255, 238 / 255, 230 / 255);
  const carbon = rgb(20 / 255, 20 / 255, 19 / 255);
  const muted = rgb(92 / 255, 88 / 255, 80 / 255);
  const signal = rgb(255 / 255, 107 / 255, 0 / 255);

  const page = pdf.addPage([595.28, 841.89]);
  const { width: W, height: H } = page.getSize();
  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: alabaster });
  page.drawRectangle({ x: 0, y: H - 28, width: W, height: 28, color: carbon });
  page.drawText(
    sanitize(`CERTIFICADO OFICIAL DE COMPRA & LICENCIAMENTO  *  PEDIDO ${order.orderNumber}  *  STATUS: PAID`),
    { x: 42, y: H - 18, size: 7.5, font: fontMono, color: signal }
  );

  try {
    const wmBytes = await fs.readFile(
      path.join(process.cwd(), "public", "media", "duace", "logos", "wordmark-2026-dark.png")
    );
    const wm = await pdf.embedPng(wmBytes);
    const wmW = 128;
    const wmH = (wm.height / wm.width) * wmW;
    page.drawImage(wm, { x: 42, y: H - 76, width: wmW, height: wmH });
  } catch {
    // Fallback if wordmark unavailable
  }

  const hash = crypto
    .createHash("sha256")
    .update(`${order.id}|${order.orderNumber}|${order.buyerEmail}|${order.paidAt}`)
    .digest("hex")
    .slice(0, 28)
    .toUpperCase();

  let y = H - 120;
  page.drawText(sanitize(`LICENCIANTE: ${DUACE_BRAND.legalName} ("DUACE") — ${DUACE_BRAND.bookingEmail}`), {
    x: 42,
    y,
    size: 9.5,
    font: fontBold,
    color: carbon,
  });
  y -= 18;
  page.drawText(sanitize(`COMPRADOR: ${order.buyerName} <${order.buyerEmail}>`), {
    x: 42,
    y,
    size: 9.5,
    font: fontRegular,
    color: carbon,
  });
  y -= 16;
  page.drawText(
    sanitize(`PAGAMENTO: ${order.paymentMethod}  |  TOTAL: ${order.currency} ${order.totalAmount.toFixed(2)}  |  CONFIRMADO EM: ${(order.paidAt || order.createdAt).slice(0, 10)}`),
    { x: 42, y, size: 8.5, font: fontMono, color: muted }
  );
  y -= 28;
  page.drawText("ITENS LICENCIADOS / SERVICOS CONTRATADOS", {
    x: 42,
    y,
    size: 10,
    font: fontBold,
    color: signal,
  });
  y -= 18;

  for (const item of order.items) {
    page.drawText(
      sanitize(`- [${item.type}] ${item.title} (${item.license})  —  ${order.currency} ${item.price.toFixed(2)}`),
      { x: 48, y, size: 9, font: fontRegular, color: carbon }
    );
    y -= 16;
  }

  y -= 20;
  page.drawText(sanitize(`HASH DE AUTENTICIDADE SHA-256: ${hash}`), {
    x: 42,
    y,
    size: 8,
    font: fontMono,
    color: muted,
  });

  const bytes = await pdf.save();
  return new NextResponse(Buffer.from(bytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="DUACE-Contract-${order.orderNumber}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}

