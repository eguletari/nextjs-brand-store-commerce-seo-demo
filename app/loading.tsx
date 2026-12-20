import { ProductGridSkeleton } from "@/features/catalog/product-card";

// Shown instantly while a route segment streams in.
export default function Loading() {
  return (
    <div>
      <div className="h-9 w-64 animate-pulse rounded bg-neutral-100" />
      <div className="mt-8"><ProductGridSkeleton /></div>
    </div>
  );
}
