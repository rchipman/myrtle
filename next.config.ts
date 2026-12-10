import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Vercel's free build has one worker, and our pages are heavy to make,
  // so give each one longer than the 60-second default (2026-12-10).
  staticPageGenerationTimeout: 600,
  // The server reads content/ and data/ with paths built at run time, so the
  // build traces the whole project into every function. Leave out what no
  // server code needs: art and audio are served from the CDN (2026-12-10).
  outputFileTracingExcludes: {
    "*": [
      "public/art/**",
      "public/audio/**",
      "docs/**",
      "scripts/**",
      ".github/**",
      ".claude/**",
    ],
  },
  // The art page lists the sketch covers by reading their folder.
  outputFileTracingIncludes: {
    "/generated-art": ["public/art/covers/sketch/**"],
  },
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
    // Served as is, not resized (Rob, 2026-12-09): Vercel's free plan allows
    // 5,000 image transformations a month, then shows broken images. Turn
    // this back off if we move to Vercel Pro, to get resized AVIF/WebP again.
    unoptimized: true,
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
