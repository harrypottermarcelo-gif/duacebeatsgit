import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  BOOKING_TIMEZONE,
  MENTORSHIP_PACKAGES,
  STUDIO_SESSION_OPTIONS,
} from "@/data/services";
import { getClientIp, getCurrentSessionFromRequest } from "@/server/auth";
import { generateId } from "@/server/crypto";
import { appendAudit, mutateDb } from "@/server/db";
import { hasBookingConflict, isGoogleCalendarConfigured } from "@/server/google-calendar";

const bookingSchema = z.object({
  category: z.enum(["STUDIO_SESSION", "MENTORSHIP"]),
  optionId: z.string().min(2),
  modality: z.enum(["IN_PERSON", "ONLINE"]),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida."),
  startHour: z.number().int().min(10).max(19),
  clientName: z.string().trim().min(2).max(120),
  clientEmail: z.string().trim().email().max(180),
  clientWhatsapp: z.string().trim().min(6).max(40),
  notes: z.string().trim().max(1500).optional().default(""),
  currency: z.enum(["BRL", "USD"]).default("BRL"),
  payDepositOnly: z.boolean().optional().default(true),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSessionFromRequest(req);
    const body = await req.json();
    const parsed = bookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Verifique os dados do agendamento.", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    // Reject Sundays
    const [y, m, d] = parsed.data.date.split("-").map(Number);
    if (new Date(Date.UTC(y, m - 1, d)).getUTCDay() === 0) {
      return NextResponse.json(
        { error: "O estúdio não realiza agendamentos aos domingos. Escolha de segunda a sábado." },
        { status: 400 }
      );
    }

    let optionName = "";
    let durationHours = 2;
    let totalAmount = 0;
    let depositAmount = 0;
    let payDepositOnly = parsed.data.payDepositOnly;

    if (parsed.data.category === "STUDIO_SESSION") {
      const opt = STUDIO_SESSION_OPTIONS.find((o) => o.id === parsed.data.optionId);
      if (!opt) {
        return NextResponse.json({ error: "Tipo de sessão inválido." }, { status: 400 });
      }
      optionName = opt.namePt;
      durationHours = opt.durationHours;
      totalAmount = parsed.data.currency === "BRL" ? opt.priceBrl : opt.priceUsd;
      depositAmount = Math.round((totalAmount * opt.depositPercent) / 100);
    } else {
      const mnt = MENTORSHIP_PACKAGES.find((o) => o.id === parsed.data.optionId);
      if (!mnt) {
        return NextResponse.json({ error: "Pacote de mentoria inválido." }, { status: 400 });
      }
      optionName = mnt.namePt;
      durationHours = mnt.durationHoursPerSession;
      totalAmount = parsed.data.currency === "BRL" ? mnt.priceBrl : mnt.priceUsd;
      depositAmount = totalAmount;
      payDepositOnly = false;
    }

    const amountToCharge = payDepositOnly ? depositAmount : totalAmount;
    const now = new Date().toISOString();

    // Atomic conflict prevention inside serialized writeQueue
    const result = await mutateDb((db) => {
      if (hasBookingConflict(db.bookings, parsed.data.date, parsed.data.startHour, durationHours)) {
        return {
          conflict: true as const,
          error: "Este horário já está reservado ou ultrapassa o expediente (10h–20h). Escolha outro horário livre.",
        };
      }

      const bookingId = generateId("bkg");
      const orderId = generateId("ord");
      const orderNumber = `DUACE-${new Date().getFullYear()}-${String(db.orders.length + 1).padStart(4, "0")}`;

      const booking = {
        id: bookingId,
        userId: session?.user.id ?? null,
        orderId,
        category: parsed.data.category,
        optionId: parsed.data.optionId,
        optionName,
        modality: parsed.data.category === "STUDIO_SESSION" ? ("IN_PERSON" as const) : parsed.data.modality,
        date: parsed.data.date,
        startHour: parsed.data.startHour,
        endHour: parsed.data.startHour + durationHours,
        durationHours,
        timezone: BOOKING_TIMEZONE,
        clientName: parsed.data.clientName,
        clientEmail: parsed.data.clientEmail.toLowerCase(),
        clientWhatsapp: parsed.data.clientWhatsapp,
        notes: parsed.data.notes,
        currency: parsed.data.currency,
        totalAmount,
        depositAmount,
        payDepositOnly,
        status: "PENDING_PAYMENT" as const,
        googleCalendarEventId: null,
        googleCalendarHtmlLink: null,
        calendarSyncStatus: isGoogleCalendarConfigured()
          ? ("LOCAL_ONLY_NO_GOOGLE_CREDS" as const) // synced upon confirmed payment webhook
          : ("LOCAL_ONLY_NO_GOOGLE_CREDS" as const),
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
        subtotalAmount: amountToCharge,
        discountAmount: 0,
        couponCode: null,
        totalAmount: amountToCharge,
        status: "PENDING" as const,
        paymentMethod: parsed.data.currency === "BRL" ? "PIX / Cartão (BRL)" : "Card (USD)",
        provider: "DIRECT_PENDING" as const,
        providerPaymentId: null,
        providerCheckoutUrl: null,
        relatedServiceId: null,
        relatedBookingId: bookingId,
        items: [
          {
            productId: parsed.data.optionId,
            title: `${optionName} (${parsed.data.date} ${String(parsed.data.startHour).padStart(2, "0")}:00)`,
            type: "BOOKING" as const,
            license: payDepositOnly
              ? `Sinal 30% (${booking.modality === "ONLINE" ? "Online" : "Presencial"})`
              : `Integral (${booking.modality === "ONLINE" ? "Online" : "Presencial"})`,
            price: amountToCharge,
          },
        ],
        createdAt: now,
        paidAt: null,
      };

      db.bookings.unshift(booking);
      db.orders.unshift(order);

      appendAudit(db, {
        actorId: session?.user.id ?? null,
        actorEmail: parsed.data.clientEmail.toLowerCase(),
        actorRole: session?.user.role ?? "GUEST",
        action: "BOOKING_CREATED",
        entityType: "BOOKING",
        entityId: bookingId,
        details: `Agendamento ${optionName} em ${parsed.data.date} ${parsed.data.startHour}h–${parsed.data.startHour + durationHours}h (${parsed.data.currency} ${amountToCharge}).`,
        ip: getClientIp(req),
      });

      return { conflict: false as const, booking, order };
    });

    if (result.conflict) {
      return NextResponse.json({ error: result.error }, { status: 409 });
    }

    return NextResponse.json(
      {
        ok: true,
        booking: result.booking,
        order: result.order,
        icsUrl: `/api/services/bookings/${result.booking.id}/ics`,
        checkoutUrl: `/checkout?order=${result.order.id}`,
        googleCalendarConfigured: isGoogleCalendarConfigured(),
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Erro ao criar reserva." }, { status: 500 });
  }
}

