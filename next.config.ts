import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

const config = (phase: string): NextConfig => ({
  // /tfl/* (status, design system, mocks, ideas) is for the team, never the
  // live site (Rob, 2026-12-13): its pages are named page.dev.tsx and
  // route.dev.ts, which only the dev server treats as routes.
  pageExtensions:
    phase === PHASE_DEVELOPMENT_SERVER
      ? ["dev.tsx", "dev.ts", "tsx", "ts", "jsx", "js"]
      : ["tsx", "ts", "jsx", "js"],
  /* config options here */
  cacheComponents: true,
  // Leave out of the server functions what no server code reads: art and
  // audio are served from the CDN (2026-12-10). The reads that traced the
  // whole project are scoped now (2026-12-14: a glossary function went from
  // about 98 MB to 48 MB), but without this list the build still copies
  // docs/art and public/art (about 490 MB) into every function.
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
    // The checked content, read once per server start (lib/content/load.ts).
    "*": [".snapshot/content.json"],
    "/generated-art": ["public/art/covers/sketch/**"],
  },
  // Rob opens the dev server at 127.0.0.1 too; without this its client
  // scripts are refused there and nothing hydrates (menus, theme, maps).
  allowedDevOrigins: ["127.0.0.1"],
  // Threads became Paths (Rob, 2026-12-06): one theme, person or place
  // through the Bible, walked step by step.
  redirects() {
    return [
      { source: "/threads", destination: "/paths", permanent: true },
      // One sources page (Rob, 2026-12-08).
      { source: "/about/sources", destination: "/sources", permanent: true },
    ];
  },
  // Standard safety headers on every response (2026-12-10). HSTS comes
  // from Vercel already; a full Content Security Policy can come later.
  headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
  partialPrefetching: true,
  images: {
    // Resized again since the move to Vercel Pro (2026-12-10). On the free
    // plan it was off (unoptimized: true): 5,000 resizes a month, then broken
    // images. Pro bills about $0.05 per 1,000 resizes, from the $20 credit.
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
});

export default config;
