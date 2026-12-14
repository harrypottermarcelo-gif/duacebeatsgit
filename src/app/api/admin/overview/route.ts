import { NextRequest, NextResponse } from "next/server";
import { requireUserPermission } from "@/server/auth";
import { readDb } from "@/server/db";

export async function GET(req: NextRequest) {
  const auth = await requireUserPermission(req, [
    "sales.view",
    "orders.view",
    "content.manage",
    "users.view",
  ]);
  if (!auth.ok) return auth.response;

  const db = await readDb();
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const fxRate = db.financeSettings?.usdToBrlRate || 5.8;

  const paidOrders = db.orders.filter((o) => o.status === "PAID");
  const pendingOrders = db.orders.filter((o) => o.status === "PENDING");
  const monthPaidOrders = paidOrders.filter(
    (o) => new Date(o.paidAt || o.createdAt).getTime() >= monthStart
  );
  const todayPaidOrders = paidOrders.filter(
    (o) => new Date(o.paidAt || o.createdAt).getTime() >= dayStart
  );

  const revenueBrl = paidOrders
    .filter((o) => o.currency === "BRL")
    .reduce((acc, o) => acc + o.totalAmount, 0);
  const revenueUsd = paidOrders
    .filter((o) => o.currency === "USD")
    .reduce((acc, o) => acc + o.totalAmount, 0);
  const monthRevenueBrl = monthPaidOrders
    .filter((o) => o.currency === "BRL")
    .reduce((acc, o) => acc + o.totalAmount, 0);
  const todayRevenueBrl = todayPaidOrders
    .filter((o) => o.currency === "BRL")
    .reduce((acc, o) => acc + o.totalAmount, 0);
  const todayRevenueUsd = todayPaidOrders
    .filter((o) => o.currency === "USD")
    .reduce((acc, o) => acc + o.totalAmount, 0);
  const todayConsolidatedBrl =
    Math.round((todayRevenueBrl + todayRevenueUsd * fxRate) * 100) / 100;

  const publishedProducts = db.products.filter((p) => p.published);
  const topProducts = [...db.products]
    .sort((a, b) => b.salesCount - a.salesCount)
    .slice(0, 5)
    .map((p) => ({
      id: p.id,
      title: p.title,
      type: p.type,
      category: p.category,
      priceBrl: p.priceBrl,
      salesCount: p.salesCount,
      published: p.published,
    }));

  const roleBreakdown = {
    SUPER_ADMIN: db.users.filter((u) => u.role === "SUPER_ADMIN").length,
    ADMIN: db.users.filter((u) => u.role === "ADMIN").length,
    SALES_MARKETING: db.users.filter((u) => u.role === "SALES_MARKETING").length,
    CLIENT: db.users.filter((u) => u.role === "CLIENT").length,
  };

  return NextResponse.json({
    metrics: {
      totalSalesCount: paidOrders.length,
      monthSalesCount: monthPaidOrders.length,
      revenueBrl,
      revenueUsd,
      monthRevenueBrl,
      todaySalesCount: todayPaidOrders.length,
      todayRevenueBrl,
      todayRevenueUsd,
      todayConsolidatedBrl,
      pendingOrdersCount: pendingOrders.length,
      completedOrdersCount: paidOrders.length,
      totalUsers: db.users.length,
      activeUsers: db.users.filter((u) => u.status === "ACTIVE").length,
      totalProducts: db.products.length,
      publishedProducts: publishedProducts.length,
      activeCoupons: db.coupons.filter((c) => c.active).length,
      activeBanners: db.banners.filter((b) => b.active).length,
    },
    roleBreakdown,
    topProducts,
    recentOrders: db.orders.slice(0, 10),
  });
}

