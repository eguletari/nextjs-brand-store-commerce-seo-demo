import type { MetadataRoute } from "next";
import { getProductSitemapEntries } from "@/lib/catalog";
import { absoluteUrl, sitemapChunkCount } from "@/lib/seo";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const chunks = sitemapChunkCount((await getProductSitemapEntries()).length);
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/cart", "/api/"] }],
    sitemap: [
      absoluteUrl("/sitemap.xml"),
      ...Array.from({ length: chunks }, (_, i) => absoluteUrl(`/p/sitemap/${i}.xml`)),
    ],
  };
}
