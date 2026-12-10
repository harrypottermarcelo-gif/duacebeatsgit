import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import fs from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";

const contactSchema = z.object({
  category: z.enum(["BOOKING", "PRODUCTION", "PARTNERSHIP", "PRESS", "GENERAL"]),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  organization: z.string().trim().max(140).optional().default(""),
  eventDate: z.string().trim().max(60).optional().default(""),
  budgetRange: z.string().trim().max(80).optional().default(""),
  message: z.string().trim().min(10).max(3000),
  locale: z.enum(["pt", "en"]).optional().default("pt"),
  website: z.string().max(0).optional(), // Honeypot anti-spam
});

// Simple per-IP in-memory rate limit (5 inquiries / 10 minutes)
const ipRateMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = ipRateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    ipRateMap.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 5) return false;
  entry.count += 1;
  return true;
}

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";

    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { error: "Muitas tentativas. Tente novamente em alguns minutos." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = contactSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Dados inválidos. Verifique os campos obrigatórios.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const record = {
      id: `inq_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      ...parsed.data,
      receivedAt: new Date().toISOString(),
      status: "NEW",
      emailProviderConfigured: Boolean(process.env.RESEND_API_KEY),
    };

    // Persist locally in structured JSONL inbox until PostgreSQL (DATABASE_URL) is provisioned in Phase 5/6
    const dataDir = path.join(process.cwd(), "data");
    await fs.mkdir(dataDir, { recursive: true });
    await fs.appendFile(
      path.join(dataDir, "inquiries.jsonl"),
      JSON.stringify(record) + "\n",
      "utf8"
    );

    return NextResponse.json(
      {
        ok: true,
        inquiryId: record.id,
        persisted: true,
        emailDispatched: false,
        note: process.env.RESEND_API_KEY
          ? "Ready for email dispatch"
          : "Registrado no servidor (configure RESEND_API_KEY para disparo automático de e-mail).",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[Contact API Error]", err);
    return NextResponse.json(
      { error: "Erro interno ao registrar sua mensagem." },
      { status: 500 }
    );
  }
}

