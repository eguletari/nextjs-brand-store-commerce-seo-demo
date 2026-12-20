import Link from "next/link";
import { cartCount } from "@/lib/cart-core";
import { readCart } from "./read-cart";

export async function CartLink() {
  const count = cartCount(await readCart());
  return (
    <Link href="/cart" className="ml-auto inline-block w-16 text-sm font-medium hover:underline md:ml-0">
      Cart <span className="tabular-nums">({count})</span>
    </Link>
  );
}
