import Link from "next/link";
import type { ProductQuery } from "@/lib/catalog-core";
import { toSearch } from "@/lib/filters";
import { categoryIndexing } from "@/lib/seo";

/**
 * Filters with zero client JavaScript: brand toggles are plain links and
 * price/sort is a GET form. Every state is a real URL, so it works before
 * hydration, is shareable, and is cached like any other page.
 */
export function Filters({ query, brands }: { query: ProductQuery; brands: string[] }) {
  const base = `/c/${query.category}`;
  const toggle = (brand: string) => {
    const brands = query.brands.includes(brand) ? query.brands.filter((b) => b !== brand) : [...query.brands, brand];
    const next = { ...query, brands, page: 1 };
    return { href: base + toSearch(next), indexable: categoryIndexing(next).index };
  };

  return (
    <aside className="space-y-6 text-sm">
      <div>
        <h2 className="mb-2 font-semibold">Brand</h2>
        <ul className="space-y-1">
          {brands.map((b) => {
            const active = query.brands.includes(b);
            const target = toggle(b);
            return (
              <li key={b}>
                {/* Links to noindex combinations get rel=nofollow so crawl budget
                    goes to indexable pages (policy in lib/seo.ts). */}
                <Link href={target.href} rel={target.indexable ? undefined : "nofollow"} className={active ? "font-semibold underline" : "hover:underline"}>
                  {active && <span aria-hidden>✓ </span>}
                  {b}
                  {active && <span className="sr-only"> (selected)</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      <form action={base} method="get" className="space-y-3">
        {query.brands.length > 0 && <input type="hidden" name="brand" value={query.brands.join(",")} />}
        <fieldset className="flex items-end gap-2">
          <legend className="mb-2 font-semibold">Price (₦)</legend>
          <label className="flex-1">
            <span className="sr-only">Minimum price</span>
            <input name="min" type="number" min={0} step={500} defaultValue={query.minPrice} placeholder="Min" className="w-full rounded-md border border-neutral-300 px-2 py-1" />
          </label>
          <label className="flex-1">
            <span className="sr-only">Maximum price</span>
            <input name="max" type="number" min={0} step={500} defaultValue={query.maxPrice} placeholder="Max" className="w-full rounded-md border border-neutral-300 px-2 py-1" />
          </label>
        </fieldset>
        <label className="block">
          <span className="mb-1 block font-semibold">Sort by</span>
          <select name="sort" defaultValue={query.sort} className="w-full rounded-md border border-neutral-300 px-2 py-1">
            <option value="relevance">Relevance</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="rating">Top rated</option>
          </select>
        </label>
        <div className="flex gap-3">
          <button type="submit" className="rounded-md bg-neutral-900 px-3 py-1.5 text-white">Apply</button>
          <Link href={base} className="py-1.5 underline">Clear all</Link>
        </div>
      </form>
    </aside>
  );
}
