// URL <-> filter state. Filters live in the URL (not React state) so results
// are shareable, cacheable and crawlable, and the back button just works.
import { SORTS, type ProductQuery, type Sort } from "./catalog-core";

export type SearchParams = Record<string, string | string[] | undefined>;

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

function toInt(v: string | undefined): number | undefined {
  if (v === undefined || v === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : undefined;
}

export function parseFilters(category: string, sp: SearchParams): ProductQuery {
  const rawBrands = sp.brand;
  const brands = (Array.isArray(rawBrands) ? rawBrands : rawBrands ? [rawBrands] : [])
    .flatMap((b) => b.split(","))
    .map((b) => b.trim())
    .filter(Boolean);
  const sort = first(sp.sort);
  return {
    category,
    brands: [...new Set(brands)].sort(),
    minPrice: toInt(first(sp.min)),
    maxPrice: toInt(first(sp.max)),
    sort: SORTS.includes(sort as Sort) ? (sort as Sort) : "relevance",
    page: toInt(first(sp.page)) || 1,
  };
}

/** Builds a stable query string (sorted keys, defaults omitted) so the same
 *  filters always produce the same URL and the same cache entry. */
export function toSearch(q: Partial<ProductQuery>): string {
  const params = new URLSearchParams();
  if (q.brands?.length) params.set("brand", [...q.brands].sort().join(","));
  if (q.maxPrice !== undefined) params.set("max", String(q.maxPrice));
  if (q.minPrice !== undefined) params.set("min", String(q.minPrice));
  if (q.page && q.page > 1) params.set("page", String(q.page));
  if (q.sort && q.sort !== "relevance") params.set("sort", q.sort);
  const s = params.toString();
  return s ? `?${s}` : "";
}
