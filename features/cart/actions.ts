"use server";

import { cookies } from "next/headers";
import { getLiveOffer } from "@/lib/catalog";
import { applyCartAction, type CartAction } from "@/lib/cart-core";
import { CART_COOKIE, readCart } from "./read-cart";

export type CartResult = { ok: true } | { ok: false; error: string };

/**
 * The only way the cart changes. Runs on the server, re-checks the product and
 * live stock, and stores just slug + qty in an httpOnly cookie (a real store
 * would keep the cart server-side, keyed by this cookie, and merge it into the
 * customer's cart at login).
 */
export async function updateCart(action: CartAction): Promise<CartResult> {
  if (!action || typeof action.slug !== "string") return { ok: false, error: "Invalid request." };

  const lines = await readCart();
  const next = applyCartAction(lines, action);
  const line = next.find((l) => l.slug === action.slug);

  if (line) {
    const offer = await getLiveOffer(action.slug);
    if (!offer) return { ok: false, error: "This product is no longer available." };
    if (line.qty > offer.stock) {
      return {
        ok: false,
        error: offer.stock === 0 ? "Sorry, this item just sold out." : `Only ${offer.stock} left in stock.`,
      };
    }
  }

  const store = await cookies();
  store.set(CART_COOKIE, JSON.stringify(next), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return { ok: true };
}
