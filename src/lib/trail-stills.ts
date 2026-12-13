import { existsSync } from "node:fs";
import { join } from "node:path";

/**
 * The still of a book's trail, made from our own map by
 * scripts/trail-stills.ts: the path without "-parchment.webp" / "-ink.webp",
 * or undefined until it has been made (Rob, 2026-12-13).
 */
export function trailStill(book: string): string | undefined {
  const base = `/maps/trails/${book}`;
  return existsSync(join(process.cwd(), "public", `${base}-parchment.webp`))
    ? base
    : undefined;
}
