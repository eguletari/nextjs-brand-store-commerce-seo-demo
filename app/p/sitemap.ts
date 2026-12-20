import type { MetadataRoute } from "next";
import { getProductSitemapEntries } from "@/lib/catalog";
import { SITEMAP_CHUNK, absoluteUrl, sitemapChunkCount } from "@/lib/seo";

// Served as /p/sitemap/0.xml, /p/sitemap/1.xml, ...
export async function generateSitemaps() {
  const entries = await getProductSitemapEntries();
  return Array.from({ length: sitemapChunkCount(entries.length) }, (_, id) => ({ id }));
}

export default async function sitemap(props: { id: Promise<string> }): Promise<MetadataRoute.Sitemap> {
  const id = Number(await props.id);
  const entries = await getProductSitemapEntries();
  return entries.slice(id * SITEMAP_CHUNK, (id + 1) * SITEMAP_CHUNK).map((p) => ({
    url: absoluteUrl(`/p/${p.slug}`),
    lastModified: p.updatedAt, // real last change, not "now", so crawlers trust it
  }));
}
