// Server-side data layer. Everything here is cached with "use cache" and
// tagged, so the build can prerender pages and a webhook can refresh exactly
// the data that changed (revalidateTag("product:<slug>", "max")).
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import {
  CATEGORIES,
  brandsIn,
  generateCatalog,
  queryProducts,
  type ProductQuery,
} from "./catalog-core";

// Stand-in for a commerce API. Generated once per server process.
const PRODUCTS = generateCatalog();

export async function getCategories() {
  "use cache";
  cacheTag("categories");
  cacheLife("days");
  return CATEGORIES;
}

export async function getCategory(slug: string) {
  "use cache";
  cacheTag("categories", `category:${slug}`);
  cacheLife("days");
  return CATEGORIES.find((c) => c.slug === slug) ?? null;
}

export async function getProduct(slug: string) {
  "use cache";
  cacheTag("products", `product:${slug}`);
  cacheLife("hours");
  return PRODUCTS.find((p) => p.slug === slug) ?? null;
}

export async function getCategoryBrands(category: string) {
  "use cache";
  cacheTag(`category:${category}`);
  cacheLife("hours");
  return brandsIn(PRODUCTS, category);
}

/** Filtered listing. Cached per normalised query (filters are sorted and
 *  defaulted in parseFilters, so equal filters share one cache entry). */
export async function listProducts(query: ProductQuery) {
  "use cache";
  cacheTag("products", `category:${query.category}`);
  cacheLife("minutes");
  return queryProducts(PRODUCTS, query);
}

/** Pages prerendered at build time. With 50k products you prerender the
 *  best sellers and let the rest render on first visit and stay cached. */
export async function getTopProductSlugs(limit = 60) {
  "use cache";
  cacheTag("products");
  return [...PRODUCTS]
    .sort((a, b) => b.reviewCount - a.reviewCount)
    .slice(0, limit)
    .map((p) => p.slug);
}

export async function getProductSitemapEntries() {
  "use cache";
  cacheTag("products");
  cacheLife("hours");
  return PRODUCTS.map((p) => ({ slug: p.slug, updatedAt: p.updatedAt }));
}

/** Price and stock change often, so they are NOT cached: the product page
 *  shell stays static and this small part streams in per request. */
export async function getLiveOffer(slug: string) {
  const product = PRODUCTS.find((p) => p.slug === slug);
  if (!product) return null;
  await new Promise((r) => setTimeout(r, 150)); // simulated inventory API latency
  const hash = [...slug].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  return { price: product.price, stock: hash % 13 }; // 0 = out of stock
}

/** Authoritative price lookup used when pricing the cart on the server. */
export function priceOf(slug: string): number | undefined {
  return PRODUCTS.find((p) => p.slug === slug)?.price;
}
