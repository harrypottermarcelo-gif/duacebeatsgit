import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/server/db";
import { getIntegrationsStatus } from "@/server/payments";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = await readDb();
  const order = db.orders.find((o) => o.id === id);

  if (!order) {
    return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
  }

  const booking = order.relatedBookingId
    ? db.bookings.find((b) => b.id === order.relatedBookingId) || null
    : null;
  const serviceRequest = order.relatedServiceId
    ? db.serviceRequests.find((s) => s.id === order.relatedServiceId) || null
    : null;

  return NextResponse.json({
    order: {
      id: order.id,
      orderNumber: order.orderNumber,
      buyerName: order.buyerName,
      buyerEmail: order.buyerEmail,
      currency: order.currency,
      subtotalAmount: order.subtotalAmount ?? order.totalAmount,
      discountAmount: order.discountAmount ?? 0,
      couponCode: order.couponCode ?? null,
      totalAmount: order.totalAmount,
      status: order.status,
      paymentMethod: order.paymentMethod,
      provider: order.provider,
      items: order.items,
      createdAt: order.createdAt,
      paidAt: order.paidAt,
    },
    booking: booking
      ? {
          id: booking.id,
          optionName: booking.optionName,
          date: booking.date,
          startHour: booking.startHour,
          endHour: booking.endHour,
          modality: booking.modality,
          status: booking.status,
          icsUrl: `/api/services/bookings/${booking.id}/ics`,
        }
      : null,
    serviceRequest: serviceRequest
      ? {
          id: serviceRequest.id,
          packageName: serviceRequest.packageName,
          projectTitle: serviceRequest.projectTitle,
          status: serviceRequest.status,
          uploadedFileName: serviceRequest.uploadedFileName,
        }
      : null,
    integrations: getIntegrationsStatus(),
  });
}

