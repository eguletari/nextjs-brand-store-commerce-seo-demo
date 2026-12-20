import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/catalog-core";
import { formatNaira } from "@/lib/cart-core";

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  return (
    <Link href={`/p/${product.slug}`} className="group block">
      {/* Fixed aspect ratio + sizes: no layout shift, and the browser downloads
          the smallest image that fills the grid column. */}
      <div className="relative aspect-square overflow-hidden rounded-lg bg-neutral-100">
        <Image
          src={product.image}
          alt={product.name}
          fill
          priority={priority}
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
          className="object-cover transition group-hover:scale-105"
        />
      </div>
      <p className="mt-2 text-xs uppercase tracking-wide text-neutral-500">{product.brand}</p>
      <h3 className="font-medium leading-snug group-hover:underline">{product.name}</h3>
      <p className="mt-1 tabular-nums">{formatNaira(product.price)}</p>
    </Link>
  );
}

export function ProductGrid({ products, priorityCount = 0 }: { products: Product[]; priorityCount?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
      {products.map((p, i) => (
        <ProductCard key={p.slug} product={p} priority={i < priorityCount} />
      ))}
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <div key={i}>
          <div className="aspect-square animate-pulse rounded-lg bg-neutral-100" />
          <div className="mt-2 h-3 w-16 animate-pulse rounded bg-neutral-100" />
          <div className="mt-2 h-4 w-3/4 animate-pulse rounded bg-neutral-100" />
          <div className="mt-2 h-4 w-20 animate-pulse rounded bg-neutral-100" />
        </div>
      ))}
    </div>
  );
}
