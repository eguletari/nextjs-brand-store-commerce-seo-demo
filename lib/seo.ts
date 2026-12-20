// SEO rules in one place, pure and unit-tested.
import type { Category, Product, ProductQuery } from "./catalog-core";
import { toSearch } from "./filters";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
export const SITE_NAME = "Brand Store Demo";

export const absoluteUrl = (path: string) => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;

/**
 * Faceted navigation policy for category pages.
 *
 * - Clean category and its paginated pages: indexable, self-canonical.
 * - Exactly one brand (a real search intent, e.g. "Kora hoodies"): indexable,
 *   self-canonical, so it can rank as a landing page.
 * - Anything else (sort, price ranges, several brands): `noindex, follow` and a
 *   canonical to the clean category. Crawlers still follow product links, but
 *   crawl budget is not spent on thousands of near-duplicate combinations.
 */
export function categoryIndexing(q: ProductQuery): { canonicalPath: string; index: boolean } {
  const base = `/c/${q.category}`;
  const hasNoise = q.sort !== "relevance" || q.minPrice !== undefined || q.maxPrice !== undefined;

  if (!hasNoise && q.brands.length === 0) {
    return { canonicalPath: base + toSearch({ page: q.page }), index: true };
  }
  if (!hasNoise && q.brands.length === 1) {
    return { canonicalPath: base + toSearch({ brands: q.brands, page: q.page }), index: true };
  }
  return { canonicalPath: base, index: false };
}

type JsonLd = Record<string, unknown>;

export function productJsonLd(p: Product, category: Category): JsonLd {
  const url = absoluteUrl(`/p/${p.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": url,
    name: p.name,
    description: p.description,
    image: [p.image],
    sku: p.slug,
    brand: { "@type": "Brand", name: p.brand },
    category: category.name,
    url,
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "NGN",
      price: p.price.toFixed(2),
      // availability is deliberately omitted: stock is live (streamed per
      // request) and must never disagree with what the page shows. In
      // production, stock changes call the revalidate webhook and the cached
      // availability is added here.
      itemCondition: "https://schema.org/NewCondition",
    },
    ...(p.reviewCount > 0 && {
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: p.rating,
        reviewCount: p.reviewCount,
      },
    }),
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function siteJsonLd(): JsonLd[] {
  return [
    { "@context": "https://schema.org", "@type": "Organization", name: SITE_NAME, url: SITE_URL },
    { "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: SITE_URL },
  ];
}

/** Serialises JSON-LD safely for a <script> tag (escapes `<` so product text
 *  can never close the script element). */
export function serializeJsonLd(data: JsonLd | JsonLd[]): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/** URLs per product sitemap. Google allows 50,000; it is small here so the
 *  demo's 600 products produce several files and the chunking is visible. */
export const SITEMAP_CHUNK = 250;

export const sitemapChunkCount = (urlCount: number) => Math.max(1, Math.ceil(urlCount / SITEMAP_CHUNK));
