import type { MetadataRoute } from "next";
import { STORE_BEATS_CATALOG, STORE_PLUGINS_CATALOG } from "@/data/store";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://duace.com.br";
  const now = new Date();

  const beatUrls = STORE_BEATS_CATALOG.map((b) => ({
    url: `${baseUrl}/beats/${b.slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.85,
  }));

  const pluginUrls = STORE_PLUGINS_CATALOG.map((p) => ({
    url: `${baseUrl}/plugins/${p.slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.85,
  }));

  return [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: "weekly", priority: 1.0 },
    { url: `${baseUrl}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    { url: `${baseUrl}/portfolio`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/press-kit`, lastModified: now, changeFrequency: "weekly", priority: 0.95 },
    { url: `${baseUrl}/beats`, lastModified: now, changeFrequency: "daily", priority: 0.95 },
    { url: `${baseUrl}/plugins`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/services`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.85 },
    ...beatUrls,
    ...pluginUrls,
  ];
}
