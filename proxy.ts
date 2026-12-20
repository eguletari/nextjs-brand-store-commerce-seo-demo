import { NextResponse, type NextRequest } from "next/server";
import { CATEGORIES, generateCatalog } from "@/lib/catalog-core";

/**
 * Real 404 status for unknown products and categories.
 *
 * With Cache Components, Next.js sends the prerendered shell (status 200)
 * before the page can call notFound(). The page then shows "not found" with a
 * noindex tag, but crawlers and analytics still see a 200 ("soft 404").
 * Checking the slug here, before rendering starts, returns a true 404.
 *
 * Keep this check cheap: in production it would read a slug set from an
 * edge key-value store or a Bloom filter, never the full product record.
 */
const PRODUCT_SLUGS = new Set(generateCatalog().map((p) => p.slug));
const CATEGORY_SLUGS = new Set(CATEGORIES.map((c) => c.slug));

export function proxy(request: NextRequest) {
  const [, section, slug, extra] = request.nextUrl.pathname.split("/");
  if (!slug || extra) return NextResponse.next();

  const exists = section === "p" ? PRODUCT_SLUGS.has(slug) : CATEGORY_SLUGS.has(slug);
  if (exists) return NextResponse.next();

  // Rewrite to a path no route matches: Next.js renders app/not-found.tsx
  // inside the layout and responds with a 404 status.
  return NextResponse.rewrite(new URL("/__not-found", request.url));
}

export const config = {
  matcher: ["/p/:slug", "/c/:category"],
};
