import "server-only";
import { cookies } from "next/headers";
import { parseCartCookie } from "@/lib/cart-core";

export const CART_COOKIE = "cart";

/** Reads the cart cookie. Kept out of actions.ts so it is not exposed as a
 *  callable Server Action. Calling it makes the caller request-time. */
export async function readCart() {
  const store = await cookies();
  return parseCartCookie(store.get(CART_COOKIE)?.value);
}
