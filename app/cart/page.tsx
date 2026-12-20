import type { Metadata } from "next";
import { Suspense } from "react";
import { getProduct, priceOf } from "@/lib/catalog";
import { priceCart } from "@/lib/cart-core";
import { CartLines, type CartLineView } from "@/features/cart/cart-lines";
import { readCart } from "@/features/cart/read-cart";

export const metadata: Metadata = {
  title: "Your cart",
  robots: { index: false, follow: false }, // private, per-user page
};

export default function CartPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-bold">Your cart</h1>
      <Suspense fallback={<p className="py-10 text-neutral-500">Loading your cart…</p>}>
        <CartContents />
      </Suspense>
    </div>
  );
}

async function CartContents() {
  // Priced on the server from the catalog, never from client-sent prices.
  const { lines } = priceCart(await readCart(), priceOf);
  const views: CartLineView[] = (
    await Promise.all(
      lines.map(async (l) => {
        const product = await getProduct(l.slug);
        return product ? { slug: l.slug, name: product.name, image: product.image, unit: l.unit, qty: l.qty } : null;
      }),
    )
  ).filter((v) => v !== null);
  return <CartLines lines={views} />;
}
