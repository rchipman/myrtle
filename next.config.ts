import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import { accountsOrigin } from "./src/lib/account/flag";
import { MEDIA_BASE, MEDIA_DIRS, READINGS_MIRROR } from "./src/lib/media";

/**
 * What a page may load. Scripts and styles allow inline because Next.js
 * writes its start-up data inline and nonces would make every page dynamic;
 * the policy still stops outside scripts, plugins, framing and form posts.
 * Map tiles come from OpenFreeMap and the elevation tiles from AWS. While
 * accounts are on (account-signin), the browser also talks to Myrtle's
 * Supabase project; off, its host is not in the policy at all.
 */
const SUPABASE = accountsOrigin();
// Art and Myrtle's own audio from the media host when one is set (media-to-r2).
const MEDIA = MEDIA_BASE ? ` ${MEDIA_BASE}` : "";
// The Bible readings: from the media host's copies while the mirror is on
// (readings-mirror-r2), else Bob Souer's BSB from openbible.com and the KJV
// from archive.org.
const READINGS = READINGS_MIRROR
  ? ""
  : " https://openbible.com https://archive.org https://*.archive.org";
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob:${MEDIA}`,
  "font-src 'self' data:",
  `media-src 'self' blob:${READINGS}${MEDIA}`,
  `connect-src 'self' https://tiles.openfreemap.org https://elevation-tiles-prod.s3.amazonaws.com${SUPABASE ? ` ${SUPABASE}` : ""}`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

const config = (phase: string): NextConfig => ({
  // /tfl/* (status, design system, mocks, ideas) is for the team, never the
  // live site (Rob, 2026-12-13): its pages are named page.dev.tsx and
  // route.dev.ts, which only the dev server treats as routes. The studio
  // hub's review copy (a production build Rob reviews on, hub-review-builds)
  // keeps them too: it builds with TFL_REVIEW_BUILD=1, never on Vercel, and
  // a Vercel build leaves them out even if that flag were set there, since
  // /tfl/state would replace a visitor's progress.
  pageExtensions:
    phase === PHASE_DEVELOPMENT_SERVER ||
    (process.env.TFL_REVIEW_BUILD === "1" && !process.env.VERCEL)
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
    // The keys the Proxy checks before a page streams (src/proxy.ts).
    "*": [".snapshot/content.json", ".snapshot/route-keys.json"],
    "/generated-art": ["public/art/covers/sketch/**"],
  },
  // Rob opens the dev server at 127.0.0.1 too; without this its client
  // scripts are refused there and nothing hydrates (menus, theme, maps).
  // On his phone it comes over the tailnet through `tailscale serve`: the
  // studio hub passes the Mac's tailnet name in DEV_TAILNET_HOST when it
  // starts the dev server, so the name is never written into the repo.
  allowedDevOrigins: [
    "127.0.0.1",
    ...(process.env.DEV_TAILNET_HOST ? [process.env.DEV_TAILNET_HOST] : []),
  ],
  // A child sitemap may only list pages at or below its own folder
  // (sitemaps.org), so each kind's sitemap is served from the root as
  // /sitemap-books.xml; the files live at /sitemaps/[kind] (seo-sitemap-split).
  rewrites() {
    return [
      {
        source:
          "/sitemap-:kind(pages|books|ideas|chapters|sheets|reference|dives|paths|echoes).xml",
        destination: "/sitemaps/:kind.xml",
      },
    ];
  },
  // Threads became Paths (Rob, 2026-12-06): one theme, person or place
  // through the Bible, walked step by step.
  redirects() {
    return [
      // With a media host set (media-to-r2), a request for art or audio that
      // still reaches Vercel (an old cached page, a link from elsewhere, a
      // path no code wraps) is sent there, so Vercel serves none of it.
      // Temporary, so turning the host off later needs no browser to forget.
      ...(MEDIA_BASE
        ? MEDIA_DIRS.map((d) => ({
            source: `/${d}/:path*`,
            destination: `${MEDIA_BASE}/${d}/:path*`,
            permanent: false,
          }))
        : []),
      // A is the glossary's own page (seo-glossary-split).
      { source: "/glossary/a", destination: "/glossary", permanent: true },
      { source: "/threads", destination: "/paths", permanent: true },
      // One sources page (Rob, 2026-12-08).
      { source: "/about/sources", destination: "/sources", permanent: true },
      // How we built this is top level (Rob, 2026-12-14).
      {
        source: "/about/how-we-built-this",
        destination: "/how-we-built-this",
        permanent: true,
      },
      // Review now joined the review page (review-merge, Rob's mock A, 2026-12-15).
      {
        source: "/journey/due",
        destination: "/journey/review",
        permanent: true,
      },
    ];
  },
  // Standard safety headers on every response (2026-12-10). HSTS comes
  // from Vercel already. The Content Security Policy (2026-12-14) reports
  // only until a browser pass of every page kind shows nothing it would
  // block (npm run check:pages); then it is enforced.
  poweredByHeader: false,
  // A dev server for design reviews and browser tests can drop next dev's
  // corner badge (MYRTLE_DEV_BADGE=off): it sits over the corner sound
  // pill's close X, so a shot could not show it (sound-widget-lifetime).
  ...(process.env.MYRTLE_DEV_BADGE === "off" && { devIndicators: false }),
  headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Permissions-Policy",
            value:
              "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
          },
          // Not in dev: React's dev build needs eval.
          ...(phase === PHASE_DEVELOPMENT_SERVER
            ? []
            : [{ key: "Content-Security-Policy-Report-Only", value: CSP }]),
        ],
      },
    ];
  },
  partialPrefetching: true,
  // Dev only: Next's check of each page's static shell runs inside the dev
  // server, not in a worker thread that loads Myrtle a second time. Same
  // check; it took the server from 4.7 to 1.9 GB at rest and from 5.6 to
  // 2.8 GB in use, and a page opens about 0.2 s slower (dev-server-smaller,
  // measured with scripts/check/dev-memory.mjs).
  ...(phase === PHASE_DEVELOPMENT_SERVER && {
    experimental: { devValidationWorker: false },
  }),
  images: {
    // Resized again since the move to Vercel Pro (2026-12-10). On the free
    // plan it was off (unoptimized: true): 5,000 resizes a month, then broken
    // images. Pro bills about $0.05 per 1,000 resizes, from the $20 credit.
    // AVIF first, WebP fallback (the hero scenes keep their transparent edges in both).
    formats: ["image/avif", "image/webp"],
    qualities: [75],
    // A resized picture is kept 31 days, at Vercel and in the browser, not the
    // day the media host's own max-age gives it: each one asked for again
    // after that is resized, and billed, afresh (resizer-bots-and-cache). A
    // redrawn picture takes a new file name (scripts/check/art-redraw.mjs), so
    // it shows at once; one replaced in place is cleared by media:sync.
    minimumCacheTTL: 31 * 24 * 60 * 60,
    // With a media host (media-to-r2), MediaImage hands the resizer its art
    // there: the resizer fetches each original from R2 once and serves the
    // same sizes and formats as before, so page speed is unchanged.
    ...(MEDIA_BASE
      ? {
          remotePatterns: [new URL(`${MEDIA_BASE}/art/**`)],
          // a stand-in host on this Mac, for checking the switch locally
          dangerouslyAllowLocalIP: MEDIA_BASE.startsWith("http://"),
        }
      : {}),
  },
  turbopack: {
    // A builder's worktree links node_modules to the main checkout's, which
    // Turbopack won't follow past the worktree. TURBOPACK_ROOT=<main checkout>
    // widens the root for that dev server; unset everywhere else.
    ...(process.env.TURBOPACK_ROOT ? { root: process.env.TURBOPACK_ROOT } : {}),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
});

export default config;
