import Link from "next/link";
import { getCategories, getProduct, getTopProductSlugs } from "@/lib/catalog";
import { siteJsonLd } from "@/lib/seo";
import { JsonLd } from "@/components/json-ld";
import { ProductGrid } from "@/features/catalog/product-card";

export default async function HomePage() {
  const [categories, topSlugs] = await Promise.all([getCategories(), getTopProductSlugs(8)]);
  const featured = (await Promise.all(topSlugs.map(getProduct))).filter((p) => p !== null);

  return (
    <>
      <JsonLd data={siteJsonLd()} />
      <h1 className="text-3xl font-bold">Branded merchandise for teams and events</h1>
      <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {categories.map((c) => (
          <li key={c.slug}>
            <Link href={`/c/${c.slug}`} className="block rounded-lg border border-neutral-200 p-4 hover:border-neutral-900">
              <span className="font-medium">{c.name}</span>
              <span className="mt-1 block text-sm text-neutral-600">{c.description}</span>
            </Link>
          </li>
        ))}
      </ul>
      <h2 className="mb-4 mt-12 text-xl font-semibold">Best sellers</h2>
      <ProductGrid products={featured} priorityCount={4} />
    </>
  );
}
