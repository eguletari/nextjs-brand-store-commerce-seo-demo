import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { getCategories } from "@/lib/catalog";
import { SITE_NAME, SITE_URL } from "@/lib/seo";
import { CartLink } from "@/features/cart/cart-link";
import "./globals.css";

// next/font self-hosts the font and sizes the fallback to match: no extra
// request to Google and no layout shift when the font loads.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} – Branded merchandise`, template: `%s | ${SITE_NAME}` },
  description: "Branded t-shirts, hoodies, caps, mugs and more, printed for teams and events.",
  openGraph: { siteName: SITE_NAME, type: "website", locale: "en_NG" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const categories = await getCategories();
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen font-sans">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:p-2">Skip to content</a>
        <header className="border-b border-neutral-200">
          <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-4">
            <Link href="/" className="text-lg font-bold">{SITE_NAME}</Link>
            <nav aria-label="Categories" className="hidden flex-1 gap-4 text-sm md:flex">
              {categories.map((c) => (
                <Link key={c.slug} href={`/c/${c.slug}`} className="hover:underline">{c.name}</Link>
              ))}
            </nav>
            {/* The cart count reads a cookie (request-time). Suspense keeps the
                rest of the header in the static, prerendered shell. */}
            <Suspense fallback={<span className="ml-auto inline-block w-16 text-sm text-neutral-400 md:ml-0">Cart</span>}>
              <CartLink />
            </Suspense>
          </div>
        </header>
        <main id="main" className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        <footer className="mt-16 border-t border-neutral-200 py-8 text-center text-sm text-neutral-500">
          Demo storefront · Next.js App Router · fictional products and brands
        </footer>
      </body>
    </html>
  );
}
