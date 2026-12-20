import type { MetadataRoute } from "next";
import { getCategories } from "@/lib/catalog";
import { absoluteUrl } from "@/lib/seo";

// Home and category pages. Products live in their own chunked sitemaps
// (app/p/sitemap.ts) because that list grows with the catalog.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const categories = await getCategories();
  return [
    { url: absoluteUrl("/"), changeFrequency: "daily", priority: 1 },
    ...categories.map((c) => ({ url: absoluteUrl(`/c/${c.slug}`), changeFrequency: "daily" as const, priority: 0.8 })),
  ];
}
