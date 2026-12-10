import { NextRequest, NextResponse } from "next/server";
import { requireUserPermission } from "@/server/auth";
import { readDb } from "@/server/db";

export async function GET(req: NextRequest) {
  const auth = await requireUserPermission(req, ["orders.view", "sales.view"]);
  if (!auth.ok) return auth.response;

  const db = await readDb();
  const header = "orderNumber,date,buyerName,buyerEmail,currency,totalAmount,status,paymentMethod,itemsCount";
  const rows = db.orders.map((o) =>
    [
      o.orderNumber,
      o.createdAt,
      `"${o.buyerName.replace(/"/g, '""')}"`,
      o.buyerEmail,
      o.currency,
      o.totalAmount,
      o.status,
      o.paymentMethod,
      o.items.length,
    ].join(",")
  );
  const csv = [header, ...rows].join("\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="duace-vendas-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}

