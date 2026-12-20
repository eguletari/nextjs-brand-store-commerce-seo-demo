import Link from "next/link";
import type { ProductQuery } from "@/lib/catalog-core";
import { toSearch } from "@/lib/filters";

/** Crawlable pagination: real <a href> links, one URL per page. */
export function Pagination({ query, pageCount }: { query: ProductQuery; pageCount: number }) {
  if (pageCount <= 1) return null;
  const href = (page: number) => `/c/${query.category}${toSearch({ ...query, page })}`;
  return (
    <nav aria-label="Pagination" className="mt-10 flex flex-wrap justify-center gap-2">
      {Array.from({ length: pageCount }, (_, i) => i + 1).map((page) => (
        <Link
          key={page}
          href={href(page)}
          aria-current={page === query.page ? "page" : undefined}
          className={`min-w-9 rounded-md border px-3 py-1.5 text-center ${page === query.page ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-300 hover:border-neutral-900"}`}
        >
          {page}
        </Link>
      ))}
    </nav>
  );
}
