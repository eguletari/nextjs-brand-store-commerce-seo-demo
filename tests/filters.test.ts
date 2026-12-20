import { describe, expect, it } from "vitest";
import { parseFilters, toSearch } from "@/lib/filters";

describe("parseFilters", () => {
  it("applies safe defaults for missing or invalid values", () => {
    expect(parseFilters("mugs", { sort: "hacked", page: "-4", min: "abc" })).toEqual({
      category: "mugs",
      brands: [],
      minPrice: undefined,
      maxPrice: undefined,
      sort: "relevance",
      page: 1,
    });
  });

  it("normalises brands (split, trim, dedupe, sort) so equal filters share a cache entry", () => {
    expect(parseFilters("mugs", { brand: ["Lumen, Kora", "Kora"] }).brands).toEqual(["Kora", "Lumen"]);
  });
});

describe("toSearch", () => {
  it("omits defaults and produces a stable, sorted query string", () => {
    expect(toSearch({ sort: "relevance", page: 1, brands: [] })).toBe("");
    expect(toSearch({ brands: ["Lumen", "Kora"], sort: "rating", page: 2 })).toBe("?brand=Kora%2CLumen&page=2&sort=rating");
  });

  it("round-trips through parseFilters", () => {
    const query = parseFilters("caps", { brand: "Kora", max: "20000", sort: "price-desc", page: "2" });
    const sp = Object.fromEntries(new URLSearchParams(toSearch(query)));
    expect(parseFilters("caps", sp)).toEqual(query);
  });
});
