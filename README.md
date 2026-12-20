# Next.js Commerce SEO Demo

A small storefront built with **Next.js 16 (App Router, Cache Components)**, React 19, TypeScript and Tailwind CSS. It shows how I structure an eCommerce front end for speed, SEO and safe cart behaviour. The products and brands are made up (600 generated products), and the photos are random placeholders.

**Live demo:** [add Vercel link] · **Author:** Tarimobowei Egule

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # 29 unit tests
npm run build      # production build: 78 pages prerendered
```

Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SITE_URL` and `REVALIDATE_SECRET`.

---

## Start with these 4 files

| File | What it shows |
|---|---|
| [`app/p/[slug]/page.tsx`](app/p/%5Bslug%5D/page.tsx) | Product page. A static, cached page with live price and stock streamed into one small slot. Also has per-product metadata, Product + Breadcrumb JSON-LD and a priority LCP image. |
| [`lib/seo.ts`](lib/seo.ts) | All SEO rules in one tested place: which filter pages get indexed, canonical URLs, structured data and sitemap chunking. |
| [`app/c/[category]/page.tsx`](app/c/%5Bcategory%5D/page.tsx) + [`features/catalog/filters.tsx`](features/catalog/filters.tsx) | Category page. Filters live in the URL and need no client JavaScript. Results stream in behind a skeleton of the same size. |
| [`features/cart/`](features/cart) | Cart. Server Actions are the source of truth, the UI updates optimistically, and it rolls back on failure. |

---

## Decisions

### 1. Rendering and structure
- **Server Components by default.** Only three components are Client Components: the add-to-cart button, the cart quantity controls and the error boundary. The filters are plain links plus a GET form, so they work before hydration.
- **Caching with Cache Components.** The data layer ([`lib/catalog.ts`](lib/catalog.ts)) uses `"use cache"` and tags every result (`product:<slug>`, `category:<slug>`).
  - The 60 best sellers are prerendered at build time (`generateStaticParams`).
  - Every other product renders on its first visit, then is served from the cache.
  - With 50,000 products the approach stays the same: prerender the top sellers, cache the rest on demand.
- **Static shell, live details.** Price and stock change often, so they are not cached. They stream into one `<Suspense>` slot while the rest of the product page stays static. The build output marks product and category pages as Partial Prerender (◐).
- **Targeted refresh.** [`app/api/revalidate/route.ts`](app/api/revalidate/route.ts) is a webhook for the CMS or inventory system. It checks a shared secret (in constant time) and calls `revalidateTag(tag, "max")` for only the affected product and category. Visitors keep getting the cached page while it refreshes. There are no full rebuilds and no blanket cache purges.
- **Folders by feature.** `app/` holds routes only; `features/catalog` and `features/cart` hold UI and actions; `lib/` holds pure logic that is unit-tested without Next.js.

### 2. SEO and indexation
- **`generateMetadata` per page.** Each product and category page gets a unique title, description, absolute canonical URL and Open Graph image.
- **Faceted navigation policy** ([`categoryIndexing`](lib/seo.ts)):
  - The clean category page, its `?page=n` pages and single-brand pages (for example "Kora hoodies") are indexable and canonical to themselves.
  - Any sort, price range or multi-brand combination gets `noindex, follow` and a canonical to the clean category.
  - Links to those combinations are `rel="nofollow"`, so crawl budget goes to pages that can rank.
- **JSON-LD:** Product + Offer (NGN) + AggregateRating and BreadcrumbList on product pages; BreadcrumbList on category pages; Organization and WebSite on the home page. Output is escaped so product text cannot break out of the script tag.
  - `availability` is left out on purpose. Stock is live, and structured data must never disagree with what the page shows.
- **Sitemaps:** `/sitemap.xml` covers the home and category pages. Products are split across `/p/sitemap/0.xml`, `/1.xml`, and so on, using each product's real `lastModified` date. Chunks are 250 URLs here so the splitting is visible; Google's limit is 50,000. `robots.txt` lists every sitemap and blocks `/cart` and `/api/`.
- **Real 404s, not soft 404s.** With Cache Components, Next.js sends the prerendered shell with status 200 before the page can call `notFound()`. That means an unknown product URL returned **200** with a "not found" message. I caught this while testing and fixed it in [`proxy.ts`](proxy.ts), which checks the slug before rendering, so unknown products and categories now return a true **404**. In production the check would read a slug set from an edge KV store or a Bloom filter.

### 3. Performance (Core Web Vitals)
- **LCP:** the main product image uses `priority` and accurate `sizes`. Images are served as AVIF/WebP through `next/image`.
- **CLS:** every image has a fixed aspect ratio, and every skeleton matches the size of the real content (`OfferSkeleton` uses the same `min-h-32` as the live offer). Messages appear in fixed-height slots. `next/font` self-hosts the font and sizes the fallback to match.
- **Fewer requests:** data is fetched on the server in parallel. Filters are normalised (brands sorted and deduplicated, defaults dropped), so equal filters share one URL and one cache entry.

### 4. Cart and failure handling
- **Server is the source of truth.** The cookie holds only `slug` and `qty` (httpOnly, SameSite=Lax). Prices always come from the server catalog, never from the client.
  - A tampered or corrupt cookie becomes an empty cart, quantities are capped, and unknown products are dropped.
- **Optimistic updates with rollback.** Cart quantities change instantly with `useOptimistic`. If the server rejects a change (for example "Only 3 left in stock"), the optimistic state is discarded, the UI returns to the server's value, and the error appears next to that line.
- **Error and loading states:** `error.tsx` is a route-level boundary with retry, `not-found.tsx` renders inside the layout, and `loading.tsx` plus `<Suspense>` skeletons cover streaming content.
- **Not built here (out of scope for a code sample):**
  - **Checkout:** a step-by-step flow (address → shipping → payment) using Server Actions validated with Zod. Orders would be created with idempotency keys, and payment (Paystack or Flutterwave) confirmed by a server-side webhook and verify call, never by the redirect alone.
  - **Accounts:** auth would use httpOnly session cookies with a single refresh lock (this prevents parallel requests from each refreshing the token and causing a burst of 401 errors), and protected routes would be checked in `proxy.ts` and again on the server.

### 5. Quality
- **29 unit tests** (Vitest) cover the SEO policy, structured data, filter parsing and round-tripping, cart logic, cookie tampering and catalog queries.
- **CI** ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs ESLint with zero warnings allowed, a TypeScript strict type check (with `noUncheckedIndexedAccess`), the tests, and a production build on every push and pull request.
- **Next steps for a real team:** Playwright end-to-end tests for browse → product → cart, Lighthouse CI with performance budgets, a preview deployment per pull request, and Sentry using the `error.digest` already logged in `error.tsx`.
