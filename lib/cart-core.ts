// Pure cart logic shared by the server action (source of truth) and the
// client (optimistic preview). Prices are never trusted from the client:
// lines only hold slug + quantity, and totals are priced on the server.

export type CartLine = { slug: string; qty: number };
export type CartAction =
  | { type: "add"; slug: string; qty?: number }
  | { type: "set"; slug: string; qty: number }
  | { type: "remove"; slug: string };

export const MAX_QTY_PER_LINE = 10;
const clamp = (n: number) => Math.min(MAX_QTY_PER_LINE, Math.max(0, Math.floor(n)));

export function applyCartAction(lines: CartLine[], action: CartAction): CartLine[] {
  const existing = lines.find((l) => l.slug === action.slug);
  switch (action.type) {
    case "add": {
      const qty = clamp((existing?.qty ?? 0) + (action.qty ?? 1));
      return existing
        ? lines.map((l) => (l.slug === action.slug ? { ...l, qty } : l))
        : [...lines, { slug: action.slug, qty }];
    }
    case "set": {
      const qty = clamp(action.qty);
      if (qty === 0) return lines.filter((l) => l.slug !== action.slug);
      return existing
        ? lines.map((l) => (l.slug === action.slug ? { ...l, qty } : l))
        : [...lines, { slug: action.slug, qty }];
    }
    case "remove":
      return lines.filter((l) => l.slug !== action.slug);
  }
}

export function cartCount(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.qty, 0);
}

/** Parses the cart cookie defensively: a tampered or corrupt cookie becomes
 *  an empty cart instead of a crash. */
export function parseCartCookie(raw: string | undefined): CartLine[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data
      .filter(
        (l): l is CartLine =>
          typeof l === "object" && l !== null && typeof l.slug === "string" && typeof l.qty === "number",
      )
      .map((l) => ({ slug: l.slug, qty: clamp(l.qty) }))
      .filter((l) => l.qty > 0)
      .slice(0, 50);
  } catch {
    return [];
  }
}

export function priceCart(lines: CartLine[], priceOf: (slug: string) => number | undefined) {
  const priced = lines.flatMap((l) => {
    const unit = priceOf(l.slug);
    return unit === undefined ? [] : [{ ...l, unit, total: unit * l.qty }];
  });
  return { lines: priced, subtotal: priced.reduce((s, l) => s + l.total, 0) };
}

export const formatNaira = (n: number) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(n);
