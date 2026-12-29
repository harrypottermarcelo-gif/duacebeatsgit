// Public Demo / Showcase Mode Configuration
// The Dashboard / Panel area is disabled by default in public repositories & demos
// while we finish building it locally. Set NEXT_PUBLIC_ENABLE_DASHBOARD=true in
// `.env.local` to keep the full panel active in your local environment.

export const IS_PANEL_ENABLED =
  process.env.NEXT_PUBLIC_ENABLE_DASHBOARD === "true";

export const IS_STATIC_EXPORT =
  process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";

export const SITE_BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

export function getPressKitPdfUrl(locale: "pt" | "en"): string {
  if (IS_STATIC_EXPORT) {
    return `${SITE_BASE_PATH}/media/duace/pdf/duace-presskit-${locale}.pdf`;
  }
  return `/api/press-kit/pdf?lang=${locale}`;
}
