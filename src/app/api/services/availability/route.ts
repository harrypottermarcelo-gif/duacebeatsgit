import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/server/db";
import { computeDailySlots, isGoogleCalendarConfigured } from "@/server/google-calendar";
import { BOOKING_TIMEZONE } from "@/data/services";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const date = (sp.get("date") || "").trim();
  const durationHours = Number(sp.get("durationHours") || "2");

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json(
      { error: "Data inválida. Use o formato YYYY-MM-DD." },
      { status: 400 }
    );
  }
  if (![1, 2, 4, 8].includes(durationHours)) {
    return NextResponse.json(
      { error: "Duração inválida. Use 2, 4 ou 8 horas." },
      { status: 400 }
    );
  }

  // Reject Sundays (studio closed on Sundays)
  const [y, m, d] = date.split("-").map(Number);
  const utcDay = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  if (utcDay === 0) {
    return NextResponse.json({
      date,
      timezone: BOOKING_TIMEZONE,
      googleCalendarConfigured: isGoogleCalendarConfigured(),
      closedReason: "Estúdio fechado aos domingos. Escolha de segunda a sábado.",
      slots: [],
    });
  }

  const db = await readDb();
  const slots = computeDailySlots(db.bookings, date, durationHours);

  return NextResponse.json({
    date,
    durationHours,
    timezone: BOOKING_TIMEZONE,
    googleCalendarConfigured: isGoogleCalendarConfigured(),
    slots,
  });
}

