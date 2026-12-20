import { describe, expect, it } from "vitest";
import { MAX_QTY_PER_LINE, applyCartAction, cartCount, parseCartCookie, priceCart } from "@/lib/cart-core";

describe("applyCartAction", () => {
  it("adds a new line, then increments it", () => {
    const one = applyCartAction([], { type: "add", slug: "a" });
    expect(one).toEqual([{ slug: "a", qty: 1 }]);
    expect(applyCartAction(one, { type: "add", slug: "a", qty: 2 })).toEqual([{ slug: "a", qty: 3 }]);
  });

  it("caps quantity per line", () => {
    expect(applyCartAction([], { type: "set", slug: "a", qty: 999 })).toEqual([{ slug: "a", qty: MAX_QTY_PER_LINE }]);
  });

  it("removes a line when set to 0 or removed", () => {
    const lines = [{ slug: "a", qty: 2 }, { slug: "b", qty: 1 }];
    expect(applyCartAction(lines, { type: "set", slug: "a", qty: 0 })).toEqual([{ slug: "b", qty: 1 }]);
    expect(applyCartAction(lines, { type: "remove", slug: "b" })).toEqual([{ slug: "a", qty: 2 }]);
  });
});

describe("parseCartCookie", () => {
  it.each([undefined, "", "not json", "{}", '[{"slug":1,"qty":"x"}]'])("treats %o as an empty cart", (raw) => {
    expect(parseCartCookie(raw)).toEqual([]);
  });

  it("clamps tampered quantities and drops empty lines", () => {
    expect(parseCartCookie('[{"slug":"a","qty":500},{"slug":"b","qty":0}]')).toEqual([{ slug: "a", qty: MAX_QTY_PER_LINE }]);
  });
});

describe("priceCart", () => {
  it("prices from the server catalog and drops unknown products", () => {
    const prices: Record<string, number> = { a: 1000, b: 2500 };
    const result = priceCart([{ slug: "a", qty: 2 }, { slug: "b", qty: 1 }, { slug: "gone", qty: 3 }], (s) => prices[s]);
    expect(result.subtotal).toBe(4500);
    expect(result.lines.map((l) => l.slug)).toEqual(["a", "b"]);
    expect(cartCount(result.lines)).toBe(3);
  });
});
