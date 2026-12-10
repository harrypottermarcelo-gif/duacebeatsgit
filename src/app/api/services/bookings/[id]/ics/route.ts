import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/server/db";
import { buildBookingIcs } from "@/server/google-calendar";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = await readDb();
  const booking = db.bookings.find((b) => b.id === id);

  if (!booking) {
    return NextResponse.json({ error: "Agendamento não encontrado." }, { status: 404 });
  }

  const ics = buildBookingIcs(booking);
  return new NextResponse(ics, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="DUACE-${booking.date}-${booking.startHour}h.ics"`,
      "Cache-Control": "no-store",
    },
  });
}

