import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getCategory, getLiveOffer, getProduct, getTopProductSlugs } from "@/lib/catalog";
import { formatNaira } from "@/lib/cart-core";
import { breadcrumbJsonLd, productJsonLd } from "@/lib/seo";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonLd } from "@/components/json-ld";
import { AddToCartButton } from "@/features/cart/add-to-cart-button";

// Prerender the best sellers at build time. Every other product renders on
// its first visit and is then served from the cache like a static page.
export async function generateStaticParams() {
  const slugs = await getTopProductSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/p/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return {};
  const path = `/p/${product.slug}`;
  return {
    title: `${product.name} by ${product.brand}`,
    description: product.description.slice(0, 155),
    alternates: { canonical: path },
    openGraph: { type: "website", url: path, images: [{ url: product.image, width: 800, height: 800, alt: product.name }] },
  };
}

export default async function ProductPage({ params }: PageProps<"/p/[slug]">) {
  // Looked up before streaming starts, so a missing product is a true 404.
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();
  const category = await getCategory(product.category);
  if (!category) notFound();

  const crumbs = [
    { name: "Home", path: "/" },
    { name: category.name, path: `/c/${category.slug}` },
    { name: product.name, path: `/p/${product.slug}` },
  ];

  return (
    <>
      <JsonLd data={[productJsonLd(product, category), breadcrumbJsonLd(crumbs)]} />
      <Breadcrumbs items={crumbs} />
      <div className="grid gap-8 md:grid-cols-2">
        {/* The LCP element: priority preloads it, sizes picks the right width. */}
        <div className="relative aspect-square overflow-hidden rounded-xl bg-neutral-100">
          <Image src={product.image} alt={product.name} fill priority sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
        </div>
        <div>
          <p className="text-sm uppercase tracking-wide text-neutral-500">{product.brand}</p>
          <h1 className="mt-1 text-3xl font-bold">{product.name}</h1>
          <p className="mt-2 text-sm text-neutral-600">
            <span aria-hidden>★</span> {product.rating.toFixed(1)} · {product.reviewCount} reviews
          </p>

          {/* Price and stock are live data: they stream in per request while
              everything else on this page is prerendered and cached. */}
          <Suspense fallback={<OfferSkeleton />}>
            <LiveOffer slug={product.slug} />
          </Suspense>

          <h2 className="mt-8 font-semibold">Description</h2>
          <p className="mt-2 leading-relaxed text-neutral-700">{product.description}</p>
        </div>
      </div>
    </>
  );
}

async function LiveOffer({ slug }: { slug: string }) {
  await connection(); // opt this component into request-time rendering
  const offer = await getLiveOffer(slug);
  if (!offer) return null;
  const inStock = offer.stock > 0;
  return (
    <div className="mt-6 min-h-32">
      <p className="text-2xl font-semibold tabular-nums">{formatNaira(offer.price)}</p>
      <p className={`mt-1 text-sm ${inStock ? "text-green-700" : "text-red-600"}`}>
        {inStock ? (offer.stock <= 3 ? `Only ${offer.stock} left` : "In stock") : "Out of stock"}
      </p>
      <div className="mt-4">
        <AddToCartButton slug={slug} disabled={!inStock} />
      </div>
    </div>
  );
}

// Same height as LiveOffer (min-h-32) so nothing below it jumps.
function OfferSkeleton() {
  return (
    <div className="mt-6 min-h-32" aria-hidden>
      <div className="h-8 w-32 animate-pulse rounded bg-neutral-100" />
      <div className="mt-2 h-4 w-20 animate-pulse rounded bg-neutral-100" />
      <div className="mt-4 h-12 w-40 animate-pulse rounded-md bg-neutral-100" />
    </div>
  );
}
