import crypto from "node:crypto";
import { BOOKING_END_HOUR, BOOKING_START_HOUR, BOOKING_TIMEZONE } from "@/data/services";
import type { DbBooking } from "@/server/db";

export interface CalendarSyncResult {
  configured: boolean;
  status: "SYNCED" | "LOCAL_ONLY_NO_GOOGLE_CREDS" | "SYNC_ERROR";
  eventId: string | null;
  htmlLink: string | null;
  note: string;
}

export function isGoogleCalendarConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CALENDAR_ID &&
      process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL &&
      process.env.GOOGLE_PRIVATE_KEY
  );
}

function base64Url(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input, "utf8") : input;
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function getGoogleAccessToken(): Promise<string> {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL!;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY!.replace(/\\n/g, "\n");
  const now = Math.floor(Date.now() / 1000);

  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = base64Url(
    JSON.stringify({
      iss: email,
      scope: "https://www.googleapis.com/auth/calendar",
      aud: "https://oauth2.googleapis.com/token",
      exp: now + 3600,
      iat: now,
    })
  );

  const unsigned = `${header}.${claim}`;
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(unsigned);
  const signature = base64Url(signer.sign(privateKey));
  const assertion = `${unsigned}.${signature}`;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });

  if (!tokenRes.ok) {
    throw new Error(`Google OAuth token error: HTTP ${tokenRes.status}`);
  }
  const data = (await tokenRes.json()) as { access_token?: string };
  if (!data.access_token) throw new Error("Google OAuth token missing access_token");
  return data.access_token;
}

/**
 * Checks whether [startHour, startHour + durationHours) overlaps any active booking on `date`.
 */
export function hasBookingConflict(
  bookings: DbBooking[],
  date: string,
  startHour: number,
  durationHours: number
): boolean {
  const endHour = startHour + durationHours;
  if (startHour < BOOKING_START_HOUR || endHour > BOOKING_END_HOUR) return true;

  return bookings.some((b) => {
    if (b.status === "CANCELLED") return false;
    if (b.date !== date) return false;
    // Standard half-open interval overlap check: [a, b) intersects [c, d) iff a < d && c < b
    return startHour < b.endHour && b.startHour < endHour;
  });
}

/**
 * Lists all possible start hours on `date` for a given duration, flagging availability.
 */
export function computeDailySlots(
  bookings: DbBooking[],
  date: string,
  durationHours: number
): { startHour: number; endHour: number; label: string; available: boolean }[] {
  const slots: { startHour: number; endHour: number; label: string; available: boolean }[] = [];
  for (let h = BOOKING_START_HOUR; h + durationHours <= BOOKING_END_HOUR; h += 1) {
    const end = h + durationHours;
    slots.push({
      startHour: h,
      endHour: end,
      label: `${String(h).padStart(2, "0")}:00 – ${String(end).padStart(2, "0")}:00`,
      available: !hasBookingConflict(bookings, date, h, durationHours),
    });
  }
  return slots;
}

/**
 * Creates a real Google Calendar event when credentials are configured.
 * Never simulates a Google Calendar sync when credentials are missing.
 */
export async function syncBookingToGoogleCalendar(booking: DbBooking): Promise<CalendarSyncResult> {
  if (!isGoogleCalendarConfigured()) {
    return {
      configured: false,
      status: "LOCAL_ONLY_NO_GOOGLE_CREDS",
      eventId: null,
      htmlLink: null,
      note:
        "Agenda local protegida contra conflitos. Configure GOOGLE_CALENDAR_ID, GOOGLE_SERVICE_ACCOUNT_EMAIL e GOOGLE_PRIVATE_KEY no .env.local para sincronização automática no Google Calendar.",
    };
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const calendarId = encodeURIComponent(process.env.GOOGLE_CALENDAR_ID!);
    const startIso = `${booking.date}T${String(booking.startHour).padStart(2, "0")}:00:00-03:00`;
    const endIso = `${booking.date}T${String(booking.endHour).padStart(2, "0")}:00:00-03:00`;

    const res = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          summary: `DUACE • ${booking.optionName} (${booking.clientName})`,
          description: [
            `Modalidade: ${booking.modality === "ONLINE" ? "Online" : "Presencial"}`,
            `Cliente: ${booking.clientName} (${booking.clientEmail} / ${booking.clientWhatsapp})`,
            `Status: ${booking.status}`,
            booking.notes ? `Observações: ${booking.notes}` : "",
            `Reserva ID: ${booking.id}`,
          ]
            .filter(Boolean)
            .join("\n"),
          start: { dateTime: startIso, timeZone: BOOKING_TIMEZONE },
          end: { dateTime: endIso, timeZone: BOOKING_TIMEZONE },
        }),
      }
    );

    if (!res.ok) {
      return {
        configured: true,
        status: "SYNC_ERROR",
        eventId: null,
        htmlLink: null,
        note: `Google Calendar retornou HTTP ${res.status}. Verifique permissões da Service Account no calendário.`,
      };
    }

    const ev = (await res.json()) as { id?: string; htmlLink?: string };
    return {
      configured: true,
      status: "SYNCED",
      eventId: ev.id || null,
      htmlLink: ev.htmlLink || null,
      note: "Evento sincronizado automaticamente no Google Calendar oficial.",
    };
  } catch (err) {
    return {
      configured: true,
      status: "SYNC_ERROR",
      eventId: null,
      htmlLink: null,
      note: err instanceof Error ? err.message : "Erro ao sincronizar com Google Calendar.",
    };
  }
}

/**
 * Generates an RFC 5545 .ics calendar file so clients can import their session into
 * Google Calendar, Apple Calendar, or Outlook even before Service Account automation.
 */
export function buildBookingIcs(booking: DbBooking): string {
  const dateCompact = booking.date.replace(/-/g, "");
  const dtStart = `${dateCompact}T${String(booking.startHour).padStart(2, "0")}0000`;
  const dtEnd = `${dateCompact}T${String(booking.endHour).padStart(2, "0")}0000`;
  const stamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

  const escapeIcs = (s: string) =>
    s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//DUACE OS//Studio Booking//PT",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${booking.id}@duace.com.br`,
    `DTSTAMP:${stamp}`,
    `DTSTART;TZID=${booking.timezone}:${dtStart}`,
    `DTEND;TZID=${booking.timezone}:${dtEnd}`,
    `SUMMARY:${escapeIcs(`DUACE — ${booking.optionName}`)}`,
    `DESCRIPTION:${escapeIcs(`Cliente: ${booking.clientName}\\nModalidade: ${booking.modality}\\nStatus: ${booking.status}\\n${booking.notes || ""}`)}`,
    `LOCATION:${escapeIcs(booking.modality === "ONLINE" ? "Online (Link enviado após confirmação)" : "DUACE Studio — Brasil")}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

