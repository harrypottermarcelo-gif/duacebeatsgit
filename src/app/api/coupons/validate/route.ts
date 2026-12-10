import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { readDb } from "@/server/db";
import { validateCouponForSubtotal } from "@/server/payments";

const schema = z.object({
  code: z.string().trim().min(2).max(32),
  subtotal: z.number().min(0),
  currency: z.enum(["BRL", "USD"]),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ valid: false, message: "Código de cupom inválido." }, { status: 400 });
    }

    const db = await readDb();
    const result = validateCouponForSubtotal(
      db,
      parsed.data.code,
      parsed.data.subtotal,
      parsed.data.currency
    );

    return NextResponse.json(result, { status: result.valid ? 200 : 400 });
  } catch {
    return NextResponse.json({ valid: false, message: "Erro ao validar cupom." }, { status: 500 });
  }
}

