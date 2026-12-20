"use client";

import { useState, useTransition } from "react";
import { updateCart } from "./actions";

export function AddToCartButton({ slug, disabled }: { slug: string; disabled?: boolean }) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  function add() {
    setMessage(null);
    startTransition(async () => {
      try {
        const res = await updateCart({ type: "add", slug });
        setMessage(res.ok ? { tone: "ok", text: "Added to cart." } : { tone: "error", text: res.error });
      } catch {
        setMessage({ tone: "error", text: "Network problem. Please try again." });
      }
    });
  }

  return (
    <div>
      <button
        type="button"
        onClick={add}
        disabled={disabled || pending}
        className="w-full rounded-md bg-neutral-900 px-5 py-3 font-medium text-white transition hover:bg-neutral-700 disabled:cursor-not-allowed disabled:bg-neutral-300 sm:w-auto"
      >
        {disabled ? "Out of stock" : pending ? "Adding…" : "Add to cart"}
      </button>
      {/* Fixed-height slot: the message appears without shifting the layout. */}
      <p
        aria-live="polite"
        className={`mt-2 h-5 text-sm ${message?.tone === "error" ? "text-red-600" : "text-green-700"}`}
      >
        {message?.text}
      </p>
    </div>
  );
}
