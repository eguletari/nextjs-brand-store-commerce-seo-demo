"use client";

import Image from "next/image";
import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { MAX_QTY_PER_LINE, formatNaira, type CartAction } from "@/lib/cart-core";
import { updateCart } from "./actions";

export type CartLineView = {
  slug: string;
  name: string;
  image: string;
  unit: number;
  qty: number;
};

function reduce(lines: CartLineView[], action: CartAction): CartLineView[] {
  if (action.type === "remove") return lines.filter((l) => l.slug !== action.slug);
  if (action.type === "set") {
    return action.qty <= 0
      ? lines.filter((l) => l.slug !== action.slug)
      : lines.map((l) => (l.slug === action.slug ? { ...l, qty: action.qty } : l));
  }
  return lines;
}

/**
 * Optimistic cart: quantities update instantly. If the server rejects the
 * change (e.g. not enough stock) the optimistic state is discarded when the
 * transition ends, so the UI rolls back to the server's truth automatically
 * and the error is shown next to the line.
 */
export function CartLines({ lines }: { lines: CartLineView[] }) {
  const [optimistic, apply] = useOptimistic(lines, reduce);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<{ slug: string; text: string } | null>(null);

  function change(action: CartAction) {
    setError(null);
    startTransition(async () => {
      apply(action);
      try {
        const res = await updateCart(action);
        if (!res.ok) setError({ slug: action.slug, text: res.error });
      } catch {
        setError({ slug: action.slug, text: "Network problem. Please try again." });
      }
    });
  }

  if (optimistic.length === 0) {
    return (
      <p className="py-10 text-neutral-600">
        Your cart is empty. <Link href="/" className="underline">Continue shopping</Link>
      </p>
    );
  }

  const subtotal = optimistic.reduce((s, l) => s + l.unit * l.qty, 0);

  return (
    <div aria-busy={pending}>
      <ul className="divide-y divide-neutral-200">
        {optimistic.map((l) => (
          <li key={l.slug} className="flex gap-4 py-4">
            <Image src={l.image} alt="" width={96} height={96} className="aspect-square rounded-md bg-neutral-100 object-cover" />
            <div className="flex flex-1 flex-col gap-2">
              <Link href={`/p/${l.slug}`} className="font-medium hover:underline">{l.name}</Link>
              <span className="text-sm text-neutral-600">{formatNaira(l.unit)} each</span>
              <div className="flex items-center gap-3">
                <label className="sr-only" htmlFor={`qty-${l.slug}`}>Quantity for {l.name}</label>
                <select
                  id={`qty-${l.slug}`}
                  value={l.qty}
                  onChange={(e) => change({ type: "set", slug: l.slug, qty: Number(e.target.value) })}
                  className="rounded-md border border-neutral-300 px-2 py-1"
                >
                  {Array.from({ length: MAX_QTY_PER_LINE }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
                <button type="button" onClick={() => change({ type: "remove", slug: l.slug })} className="text-sm text-neutral-600 underline">
                  Remove
                </button>
              </div>
              {error?.slug === l.slug && <p role="alert" className="text-sm text-red-600">{error.text}</p>}
            </div>
            <span className="font-medium tabular-nums">{formatNaira(l.unit * l.qty)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex items-center justify-between border-t border-neutral-200 pt-4 text-lg">
        <span>Subtotal</span>
        <span className="font-semibold tabular-nums">{formatNaira(subtotal)}</span>
      </div>
      <p className="mt-1 text-sm text-neutral-500">Final prices are recalculated on the server at checkout.</p>
    </div>
  );
}
