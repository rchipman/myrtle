/**
 * Which URLs name a page that isn't there, decided before a response starts
 * (soft-404-keys). With Cache Components a page's own `notFound()` runs after
 * the shell has gone out with a 200 (next/dist/docs, loading.md, Status
 * codes), so an unknown /glossary/xyz answered 200 on its first visit. The
 * Proxy (src/proxy.ts) asks this first and answers 404.
 *
 * Pure and data-only, so the Proxy stays small: the keys come from
 * .snapshot/route-keys.json, written at prebuild by
 * scripts/content/route-keys.ts from the same lookups the pages use
 * (src/lib/route-keys.ts). It only ever says "missing" when a path matches
 * one of the patterns below and its key is not in the list; anything else is
 * left to the page.
 */
/** Relative to the server's working directory, as .snapshot/content.json is. */
export const ROUTE_KEYS_FILE = ".snapshot/route-keys.json";

export type RouteKeys = {
  /** /glossary/[key]: entity sheets and event sheets. */
  glossary: string[];
  /** /reference/[id] */
  reference: string[];
  /** /deep-dives/[id] and /deep-dives/[id]/[sitting]: dive id → its sittings. */
  dives: Record<string, string[]>;
  /** /eras/[era] */
  eras: string[];
  /** /read/[book]/[idea] and /read/[book]/open/[idea]: visible book → its ideas. */
  ideas: Record<string, string[]>;
  /** /read/[book]/echoes/[other]: every book's slug. */
  bookSlugs: string[];
  /** /paths/[path] */
  paths: string[];
  /** /path/[session]: stops and side stops. */
  sessions: string[];
  /** /bible/[book]/[chapter]: book slug → its chapter count. */
  chapters: Record<string, number>;
};

/** The Proxy's matcher, kept beside the rule it guards. */
export const ROUTE_CHECK_MATCHER = [
  "/glossary/:key",
  "/reference/:id",
  "/deep-dives/:path+",
  "/eras/:era",
  "/read/:path+",
  "/paths/:path",
  "/path/:session",
  "/bible/:book/:chapter",
];

const has = (list: string[] | undefined, key: string) =>
  !!list && list.includes(key);

function decode(part: string): string | undefined {
  try {
    return decodeURIComponent(part);
  } catch {
    return undefined;
  }
}

/** True when `pathname` names a page of a checked route whose key isn't there. */
export function pageMissing(pathname: string, keys: RouteKeys): boolean {
  const raw = pathname.replace(/\/+$/, "").split("/").slice(1);
  const parts = raw.map(decode);
  if (parts.some((p) => p === undefined)) return true;
  const [root, a, b, c] = parts as string[];
  const n = parts.length;
  switch (root) {
    case "glossary":
      return n === 2 && !has(keys.glossary, a);
    case "reference":
      return n === 2 && !has(keys.reference, a);
    case "deep-dives":
      if (n === 2) return !(a in keys.dives);
      if (n === 3) return !has(keys.dives[a], b);
      return false;
    case "eras":
      return n === 2 && !has(keys.eras, a);
    case "paths":
      return n === 2 && !has(keys.paths, a);
    case "path":
      // /path/test is a page of its own beside /path/[session]
      return n === 2 && a !== "test" && !has(keys.sessions, a);
    case "read": {
      if (n < 2) return false;
      const ideas = keys.ideas[a];
      if (!ideas) return true;
      if (n === 3 && !["echoes", "open", "test"].includes(b))
        return !ideas.includes(b);
      if (n === 4 && b === "open") return !ideas.includes(c);
      // a book's echoes with itself is left to the page
      if (n === 4 && b === "echoes") return !has(keys.bookSlugs, c);
      return false;
    }
    case "bible": {
      if (n !== 3) return false;
      const count = keys.chapters[a.toLowerCase()];
      const ch = Number(b);
      return !count || !Number.isInteger(ch) || ch < 1 || ch > count;
    }
    default:
      return false;
  }
}
