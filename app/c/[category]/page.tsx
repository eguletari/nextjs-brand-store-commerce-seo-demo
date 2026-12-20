import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getCategories, getCategory, getCategoryBrands, listProducts } from "@/lib/catalog";
import { parseFilters } from "@/lib/filters";
import { breadcrumbJsonLd, categoryIndexing } from "@/lib/seo";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonLd } from "@/components/json-ld";
import { Filters } from "@/features/catalog/filters";
import { Pagination } from "@/features/catalog/pagination";
import { ProductGrid, ProductGridSkeleton } from "@/features/catalog/product-card";

export async function generateStaticParams() {
  const categories = await getCategories();
  return categories.map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params, searchParams }: PageProps<"/c/[category]">): Promise<Metadata> {
  const { category: slug } = await params;
  const category = await getCategory(slug);
  if (!category) return {};

  const query = parseFilters(slug, await searchParams);
  const { canonicalPath, index } = categoryIndexing(query);
  const brand = index && query.brands.length === 1 ? `${query.brands[0]} ` : "";
  const page = query.page > 1 ? ` – Page ${query.page}` : "";

  return {
    title: `${brand}${category.name}${page}`,
    description: `Shop ${brand}${category.name.toLowerCase()}. ${category.description}`,
    alternates: { canonical: canonicalPath },
    robots: index ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { url: canonicalPath },
  };
}

export default async function CategoryPage({ params, searchParams }: PageProps<"/c/[category]">) {
  // Resolved before anything streams, so an unknown category returns a real
  // 404 status instead of a "soft 404" (200 + error message).
  const { category: slug } = await params;
  const category = await getCategory(slug);
  if (!category) notFound();

  const crumbs = [
    { name: "Home", path: "/" },
    { name: category.name, path: `/c/${category.slug}` },
  ];

  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <Breadcrumbs items={crumbs} />
      <h1 className="text-3xl font-bold">{category.name}</h1>
      <p className="mt-2 text-neutral-600">{category.description}</p>

      {/* Static shell above; the filtered results depend on searchParams
          (request-time), so they stream in behind a same-size skeleton. */}
      <Suspense fallback={<div className="mt-8"><ProductGridSkeleton /></div>}>
        <Results slug={category.slug} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Results({ slug, searchParams }: { slug: string; searchParams: PageProps<"/c/[category]">["searchParams"] }) {
  const query = parseFilters(slug, await searchParams);
  const [result, brands] = await Promise.all([listProducts(query), getCategoryBrands(slug)]);
  const shown = { ...query, page: result.page };

  return (
    <div className="mt-8 grid gap-8 md:grid-cols-[200px_1fr]">
      <Filters query={shown} brands={brands} />
      <section aria-label="Products">
        <p className="mb-4 text-sm text-neutral-600" aria-live="polite">
          {result.total} {result.total === 1 ? "product" : "products"}
        </p>
        {result.items.length > 0 ? (
          <ProductGrid products={result.items} priorityCount={4} />
        ) : (
          <p className="py-10 text-neutral-600">No products match these filters.</p>
        )}
        <Pagination query={shown} pageCount={result.pageCount} />
      </section>
    </div>
  );
}
