import { revalidateTag } from "next/cache";
import { timingSafeEqual } from "node:crypto";

/**
 * Webhook for the CMS / inventory system. When a product changes, only the
 * cache entries tagged with it are refreshed: its product page, the category
 * listings it appears in, and sitemaps. No full rebuild, no blanket purge.
 *
 *   curl -X POST /api/revalidate -H "x-revalidate-secret: $SECRET" \
 *        -d '{"type":"product","slug":"kora-classic-black-hoodie","category":"hoodies"}'
 */
function authorised(given: string | null): boolean {
  const expected = process.env.REVALIDATE_SECRET;
  if (!expected || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  if (!authorised(request.headers.get("x-revalidate-secret"))) {
    return Response.json({ ok: false, error: "Unauthorised" }, { status: 401 });
  }

  let body: { type?: string; slug?: string; category?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const tags: string[] = [];
  if (body.type === "product" && body.slug) {
    tags.push(`product:${body.slug}`);
    if (body.category) tags.push(`category:${body.category}`);
  } else if (body.type === "category" && body.slug) {
    tags.push(`category:${body.slug}`);
  } else {
    return Response.json({ ok: false, error: "Expected {type: 'product'|'category', slug}" }, { status: 400 });
  }

  // "max": visitors keep getting the cached page while it refreshes in the
  // background (stale-while-revalidate), so nobody waits on a cold render.
  for (const tag of tags) revalidateTag(tag, "max");
  return Response.json({ ok: true, revalidated: tags });
}
