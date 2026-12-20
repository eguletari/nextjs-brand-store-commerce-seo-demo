import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components: data is dynamic by default and cached explicitly with
  // `"use cache"` + `cacheTag`, so a product update can refresh exactly the
  // pages that show that product (see app/api/revalidate/route.ts).
  cacheComponents: true,
  partialPrefetching: true,
  // Don't let `next dev` write AGENTS.md (AI-agent notes) into the project.
  agentRules: false,
  experimental: { agentUpgrade: false },
  turbopack: { root: path.resolve(".") },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "picsum.photos" }],
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
