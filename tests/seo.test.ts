import { describe, expect, it } from "vitest";
import { CATEGORIES, generateCatalog } from "@/lib/catalog-core";
import { parseFilters } from "@/lib/filters";
import { breadcrumbJsonLd, categoryIndexing, productJsonLd, serializeJsonLd, sitemapChunkCount } from "@/lib/seo";

const q = (sp: Record<string, string>) => parseFilters("hoodies", sp);

describe("categoryIndexing (faceted navigation policy)", () => {
  it("indexes the clean category with a self canonical", () => {
    expect(categoryIndexing(q({}))).toEqual({ canonicalPath: "/c/hoodies", index: true });
  });

  it("keeps paginated pages indexable and self-canonical", () => {
    expect(categoryIndexing(q({ page: "3" }))).toEqual({ canonicalPath: "/c/hoodies?page=3", index: true });
  });

  it("indexes a single-brand landing page", () => {
    expect(categoryIndexing(q({ brand: "Kora" }))).toEqual({ canonicalPath: "/c/hoodies?brand=Kora", index: true });
  });

  it.each([
    [{ sort: "price-asc" }],
    [{ min: "5000" }],
    [{ brand: "Kora,Lumen" }],
    [{ brand: "Kora", sort: "rating" }],
  ])("noindexes noisy combinations and canonicalises to the category: %o", (sp) => {
    expect(categoryIndexing(q(sp))).toEqual({ canonicalPath: "/c/hoodies", index: false });
  });
});

describe("structured data", () => {
  const product = generateCatalog(1)[0]!;
  const category = CATEGORIES.find((c) => c.slug === product.category)!;

  it("builds a Product with an Offer in NGN", () => {
    const ld = productJsonLd(product, category);
    expect(ld["@type"]).toBe("Product");
    expect(ld.offers).toMatchObject({ "@type": "Offer", priceCurrency: "NGN", price: product.price.toFixed(2) });
    expect(ld.brand).toEqual({ "@type": "Brand", name: product.brand });
  });

  it("numbers breadcrumb positions from 1 with absolute URLs", () => {
    type Crumb = { position: number; item: string };
    const ld = breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Hoodies", path: "/c/hoodies" }]);
    const items = ld.itemListElement as Crumb[];
    expect(items.map((i) => i.position)).toEqual([1, 2]);
    expect(items[1]?.item).toMatch(/^https?:\/\/.+\/c\/hoodies$/);
  });

  it("escapes < so product text cannot close the script tag", () => {
    expect(serializeJsonLd({ name: "</script><script>alert(1)" })).not.toContain("</script>");
  });
});

describe("sitemap chunking", () => {
  it("splits URLs into chunks and always returns at least one", () => {
    expect(sitemapChunkCount(0)).toBe(1);
    expect(sitemapChunkCount(250)).toBe(1);
    expect(sitemapChunkCount(251)).toBe(2);
  });
});
