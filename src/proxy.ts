/**
 * Answers 404 before a page streams when its URL names nothing
 * (soft-404-keys). With Cache Components a page's own notFound() runs after
 * the shell has been sent with a 200, so search engines saw a 200 "This page
 * isn't here" on the first visit to an unknown /glossary/xyz. Here the key is
 * checked against .snapshot/route-keys.json (written at prebuild) and an
 * unknown one is rewritten to a path no route matches, which Next answers
 * with the site's not-found page and a real 404.
 *
 * In next dev, or without the file, every request passes through and the
 * page decides as before.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import { pageMissing, type RouteKeys } from "@/lib/route-check";

/**
 * A literal path (ROUTE_KEYS_FILE, kept equal by its test), so the build
 * traces this one file and not the whole project into the Proxy.
 */
const ROUTE_KEYS = join(process.cwd(), ".snapshot/route-keys.json");

let keys: RouteKeys | null | undefined;

function loadKeys(): RouteKeys | null {
  if (keys !== undefined) return keys;
  // next dev reads content live; a key file left by an earlier build would
  // turn away what was written since.
  if (process.env.NODE_ENV !== "production") return (keys = null);
  try {
    keys = JSON.parse(readFileSync(ROUTE_KEYS, "utf8")) as RouteKeys;
  } catch {
    keys = null;
  }
  return keys;
}

export function proxy(request: NextRequest) {
  const known = loadKeys();
  if (!known || !pageMissing(request.nextUrl.pathname, known))
    return NextResponse.next();
  return NextResponse.rewrite(new URL("/_missing", request.url));
}

/** Kept literal for Next's static analysis; ROUTE_CHECK_MATCHER mirrors it and a test keeps them equal. */
export const config = {
  matcher: [
    "/glossary/:key",
    "/reference/:id",
    "/deep-dives/:path+",
    "/eras/:era",
    "/four-gospels/:question",
    "/read/:path+",
    "/paths/:path",
    "/paths/:path/test",
    "/path/:session",
    "/bible/:book/:chapter",
  ],
};
