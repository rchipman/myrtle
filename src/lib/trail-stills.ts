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

/**
 * The still of an era's map or a book's era map (for books with no trail),
 * made by scripts/assets/atlas-stills.ts: "/maps/eras/{era}" or
 * "/maps/books/{book}", or undefined until it has been made (Rob, 2026-12-13).
 */
export function atlasStill(
  kind: "eras" | "books",
  id: string,
): string | undefined {
  const base = `/maps/${kind}/${id}`;
  return existsSync(join(process.cwd(), "public", `${base}-parchment.webp`))
    ? base
    : undefined;
}
