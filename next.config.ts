import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Threads became Paths (Rob, 2026-12-06): one theme, person or place
  // through the Bible, walked step by step.
  redirects() {
    return [
      { source: "/threads", destination: "/paths", permanent: true },
      // One sources page (Rob, 2026-12-08).
      { source: "/about/sources", destination: "/sources", permanent: true },
    ];
  },
  partialPrefetching: true,
  images: {
    // AVIF first, WebP fallback (the hero scenes keep their transparent edges in both).
    formats: ["image/avif", "image/webp"],
    qualities: [75],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
