import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { MIX_MASTER_PACKAGES } from "@/data/services";
import { getClientIp, getCurrentSessionFromRequest } from "@/server/auth";
import { generateId } from "@/server/crypto";
import { appendAudit, mutateDb } from "@/server/db";

export const runtime = "nodejs";

const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB direct upload limit

const payloadSchema = z.object({
  packageId: z.string().min(2),
  clientName: z.string().trim().min(2).max(120),
  clientEmail: z.string().trim().email().max(180),
  clientWhatsapp: z.string().trim().max(40).optional().default(""),
  projectTitle: z.string().trim().min(2).max(140),
  genre: z.string().trim().max(60).optional().default(""),
  bpm: z.string().trim().max(20).optional().default(""),
  referenceLinks: z.string().trim().max(800).optional().default(""),
  notes: z.string().trim().max(2000).optional().default(""),
  currency: z.enum(["BRL", "USD"]).default("BRL"),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSessionFromRequest(req);
    const contentType = req.headers.get("content-type") || "";

    let rawFields: Record<string, string> = {};
    let uploadedFileKey: string | null = null;
    let uploadedFileName: string | null = null;

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      for (const [k, v] of form.entries()) {
        if (typeof v === "string") rawFields[k] = v;
      }
      const file = form.get("file");
      if (file && file instanceof File && file.size > 0) {
        if (file.size > MAX_UPLOAD_BYTES) {
          return NextResponse.json(
            { error: "Arquivo excede 50 MB. Envie um link do Google Drive / WeTransfer no campo de referência." },
            { status: 400 }
          );
        }
        const safeExt = path.extname(file.name).toLowerCase().replace(/[^.a-z0-9]/g, "") || ".bin";
        const allowed = [".wav", ".mp3", ".zip", ".rar", ".flac", ".aiff", ".m4a"];
        if (!allowed.includes(safeExt)) {
          return NextResponse.json(
            { error: "Formato não permitido. Envie WAV, MP3, FLAC, AIFF, M4A, ZIP ou RAR." },
            { status: 400 }
          );
        }
        const dir = path.join(process.cwd(), "data", "private-uploads", "services");
        await fs.mkdir(dir, { recursive: true });
        const key = `${generateId("stem")}${safeExt}`;
        const bytes = Buffer.from(await file.arrayBuffer());
        await fs.writeFile(path.join(dir, key), bytes);
        uploadedFileKey = `services/${key}`;
        uploadedFileName = file.name.slice(0, 140);
      }
    } else {
      rawFields = await req.json();
    }

    const parsed = payloadSchema.safeParse(rawFields);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Verifique os campos obrigatórios do projeto de Mix & Master.", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const pkg = MIX_MASTER_PACKAGES.find((p) => p.id === parsed.data.packageId);
    if (!pkg) {
      return NextResponse.json({ error: "Pacote de Mix & Master inválido." }, { status: 400 });
    }

    const amount = parsed.data.currency === "BRL" ? pkg.priceBrl : pkg.priceUsd;
    const now = new Date().toISOString();

    const created = await mutateDb((db) => {
      const serviceId = generateId("svc");
      const orderId = generateId("ord");
      const orderNumber = `DUACE-${new Date().getFullYear()}-${String(db.orders.length + 1).padStart(4, "0")}`;

      const serviceReq = {
        id: serviceId,
        userId: session?.user.id ?? null,
        orderId,
        packageId: pkg.id,
        packageName: pkg.namePt,
        clientName: parsed.data.clientName,
        clientEmail: parsed.data.clientEmail.toLowerCase(),
        clientWhatsapp: parsed.data.clientWhatsapp,
        projectTitle: parsed.data.projectTitle,
        genre: parsed.data.genre,
        bpm: parsed.data.bpm,
        referenceLinks: parsed.data.referenceLinks,
        notes: parsed.data.notes,
        uploadedFileKey,
        uploadedFileName,
        currency: parsed.data.currency,
        amount,
        status: "AWAITING_PAYMENT" as const,
        createdAt: now,
        updatedAt: now,
      };

      const order = {
        id: orderId,
        orderNumber,
        userId: session?.user.id ?? null,
        buyerName: parsed.data.clientName,
        buyerEmail: parsed.data.clientEmail.toLowerCase(),
        currency: parsed.data.currency,
        subtotalAmount: amount,
        discountAmount: 0,
        couponCode: null,
        totalAmount: amount,
        status: "PENDING" as const,
        paymentMethod: parsed.data.currency === "BRL" ? "PIX / Cartão (BRL)" : "Card (USD)",
        provider: "DIRECT_PENDING" as const,
        providerPaymentId: null,
        providerCheckoutUrl: null,
        relatedServiceId: serviceId,
        relatedBookingId: null,
        items: [
          {
            productId: pkg.id,
            title: `${pkg.namePt} — ${parsed.data.projectTitle}`,
            type: "SERVICE" as const,
            license: `${pkg.turnaroundDays} dias úteis • ${pkg.revisionsIncluded} revisões`,
            price: amount,
          },
        ],
        createdAt: now,
        paidAt: null,
      };

      db.serviceRequests.unshift(serviceReq);
      db.orders.unshift(order);

      appendAudit(db, {
        actorId: session?.user.id ?? null,
        actorEmail: parsed.data.clientEmail.toLowerCase(),
        actorRole: session?.user.role ?? "GUEST",
        action: "MIX_MASTER_REQUEST_CREATED",
        entityType: "SERVICE_REQUEST",
        entityId: serviceId,
        details: `Pedido Mix & Master "${parsed.data.projectTitle}" (${pkg.namePt}, ${parsed.data.currency} ${amount}).`,
        ip: getClientIp(req),
      });

      return { serviceRequest: serviceReq, order };
    });

    return NextResponse.json(
      {
        ok: true,
        serviceRequest: created.serviceRequest,
        order: created.order,
        checkoutUrl: `/checkout?order=${created.order.id}`,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Erro ao registrar pedido de Mix & Master." }, { status: 500 });
  }
}

