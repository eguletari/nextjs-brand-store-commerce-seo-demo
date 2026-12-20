"use client";

import { useEffect } from "react";

// Route-level error boundary: a failing API shows a recoverable message
// inside the layout instead of a blank page.
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error); // in production: report to Sentry with error.digest
  }, [error]);

  return (
    <div className="py-20 text-center">
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="mt-2 text-neutral-600">We could not load this page. Please try again.</p>
      <button type="button" onClick={reset} className="mt-6 rounded-md bg-neutral-900 px-4 py-2 text-white">
        Try again
      </button>
    </div>
  );
}
