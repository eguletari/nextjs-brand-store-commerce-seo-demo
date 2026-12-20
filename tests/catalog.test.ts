import { describe, expect, it } from "vitest";
import { PAGE_SIZE, generateCatalog, queryProducts } from "@/lib/catalog-core";

const catalog = generateCatalog();

describe("generateCatalog", () => {
  it("is deterministic and has unique slugs", () => {
    expect(generateCatalog()).toEqual(catalog);
    expect(new Set(catalog.map((p) => p.slug)).size).toBe(catalog.length);
  });
});

describe("queryProducts", () => {
  const base = { category: "hoodies", brands: [], sort: "relevance" as const, page: 1 };

  it("filters by brand and price range", () => {
    const { items } = queryProducts(catalog, { ...base, brands: ["Kora"], minPrice: 10000, maxPrice: 30000 });
    expect(items.length).toBeGreaterThan(0);
    for (const p of items) {
      expect(p).toMatchObject({ category: "hoodies", brand: "Kora" });
      expect(p.price).toBeGreaterThanOrEqual(10000);
      expect(p.price).toBeLessThanOrEqual(30000);
    }
  });

  it("sorts by price ascending", () => {
    const prices = queryProducts(catalog, { ...base, sort: "price-asc" }).items.map((p) => p.price);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  it("paginates and clamps out-of-range pages to the last page", () => {
    const first = queryProducts(catalog, base);
    expect(first.items).toHaveLength(PAGE_SIZE);
    const beyond = queryProducts(catalog, { ...base, page: 999 });
    expect(beyond.page).toBe(first.pageCount);
  });
});
