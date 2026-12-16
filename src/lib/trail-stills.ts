import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** The trail stills' folder, under public/. */
const TRAILS = "/maps/trails";
/** Each still's trail key when it was made, by book (trail-stills.ts writes it). */
const KEYS = join(process.cwd(), "public", TRAILS, "keys.json");

/**
 * A short fingerprint of what a trail still draws: the placed stops, in
 * order. A still made for other stops is out of date.
 */
export function trailKey(
  stops: Array<{ key: string; at?: { lat: number; lon: number } }>,
): string {
  const drawn = stops
    .filter((s) => s.at)
    .map((s) => `${s.key}@${s.at!.lat.toFixed(3)},${s.at!.lon.toFixed(3)}`)
    .join("|");
  return createHash("sha1").update(drawn).digest("hex").slice(0, 12);
}

let keys: Record<string, string> | undefined;
function stillKeys(): Record<string, string> {
  if (keys && process.env.NODE_ENV === "production") return keys;
  return (keys = existsSync(KEYS)
    ? (JSON.parse(readFileSync(KEYS, "utf8")) as Record<string, string>)
    : {});
}

/**
 * The still of a book's trail, made from our own map by
 * scripts/trail-stills.ts: the path without "-parchment.webp" / "-ink.webp",
 * or undefined until it has been made (Rob, 2026-12-13). A still made for
 * other stops than these is left out, so the page shows the live map rather
 * than an old road, and the dev server says which book to remake.
 */
export function trailStill(
  book: string,
  stops: Parameters<typeof trailKey>[0],
): string | undefined {
  const base = `${TRAILS}/${book}`;
  if (!existsSync(join(process.cwd(), "public", `${base}-parchment.webp`)))
    return undefined;
  if (stillKeys()[book] === trailKey(stops)) return base;
  if (process.env.NODE_ENV !== "production")
    console.warn(
      `Trail still for ${book} is out of date: npm run art:trail-stills -- ${book}`,
    );
  return undefined;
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
