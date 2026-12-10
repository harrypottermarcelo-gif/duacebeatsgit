import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/server/auth";
import { readDb } from "@/server/db";

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const db = await readDb();
  const emailLower = auth.user.email.toLowerCase();
  // STRICT TENANT ISOLATION: Only records belonging to the authenticated user!
  const myOrders = db.orders.filter(
    (o) => o.userId === auth.user.id || o.buyerEmail.toLowerCase() === emailLower
  );
  const paidOrders = myOrders.filter((o) => o.status === "PAID");

  const acquiredProducts = paidOrders.flatMap((order) =>
    order.items
      .filter((item) => item.type !== "SERVICE" && item.type !== "BOOKING")
      .map((item) => ({
        orderId: order.id,
        orderNumber: order.orderNumber,
        paidAt: order.paidAt,
        productId: item.productId,
        title: item.title,
        type: item.type,
        license: item.license,
        downloadUrl: `/api/downloads/${item.productId}`,
        contractUrl: `/api/contracts/order/${order.id}`,
      }))
  );

  const myServiceRequests = db.serviceRequests.filter(
    (s) => s.userId === auth.user.id || s.clientEmail.toLowerCase() === emailLower
  );

  const myBookings = db.bookings
    .filter((b) => b.userId === auth.user.id || b.clientEmail.toLowerCase() === emailLower)
    .map((b) => ({
      ...b,
      icsUrl: `/api/services/bookings/${b.id}/ics`,
    }));

  const myPluginLicenses = db.pluginLicenses.filter(
    (l) => l.userId === auth.user.id || l.buyerEmail.toLowerCase() === emailLower
  );

  return NextResponse.json({
    summary: {
      totalOrders: myOrders.length,
      completedOrders: paidOrders.length,
      pendingOrders: myOrders.filter((o) => o.status === "PENDING").length,
      acquiredProductsCount: acquiredProducts.length,
      bookingsCount: myBookings.length,
      servicesCount: myServiceRequests.length,
    },
    orders: myOrders,
    acquiredProducts,
    serviceRequests: myServiceRequests,
    bookings: myBookings,
    pluginLicenses: myPluginLicenses,
  });
}

