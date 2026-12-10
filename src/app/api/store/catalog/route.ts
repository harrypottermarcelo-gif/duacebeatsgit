import { NextResponse } from "next/server";
import {
  STORE_BEATS_CATALOG,
  STORE_LICENSE_TIERS,
  STORE_PLUGINS_CATALOG,
} from "@/data/store";
import { readDb } from "@/server/db";

export async function GET() {
  const db = await readDb();
  const publishedMarketplaceProducts = db.products.filter((p) => p.published);
  const activeBanners = db.banners.filter((b) => b.active);

  return NextResponse.json({
    beats: STORE_BEATS_CATALOG,
    licenseTiers: db.licenseTiers?.length ? db.licenseTiers : STORE_LICENSE_TIERS,
    plugins: STORE_PLUGINS_CATALOG,
    marketplaceProducts: publishedMarketplaceProducts.map((p) => ({
      ...p,
      // NEVER expose internal privateFileKey on public catalog endpoint!
      privateFileKey: undefined,
    })),
    activeBanners,
    currencySupport: ["BRL", "USD"],
  });
}

