import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-20 text-center">
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="mt-2 text-neutral-600">This product or category does not exist or is no longer available.</p>
      <Link href="/" className="mt-6 inline-block underline">Back to the store</Link>
    </div>
  );
}
