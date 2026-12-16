import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** The trail stills' folder, under public/. */
const TRAILS = "/maps/trails";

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

/**
 * A short fingerprint of what an era or book map still draws: each place, its
 * spot, its pin size and its weight (which names get a label). A still made
 * for other places or sizes is out of date.
 */
export function placesKey(
  places: Array<{
    name: string;
    lat: number;
    lon: number;
    size: number;
    weight: number;
  }>,
): string {
  const drawn = places
    .map(
      (p) =>
        `${p.name}@${p.lat.toFixed(3)},${p.lon.toFixed(3)}:${p.size}/${p.weight}`,
    )
    .join("|");
  return createHash("sha1").update(drawn).digest("hex").slice(0, 12);
}

const cache = new Map<string, Record<string, string>>();
/** A stills folder's keys.json (under public/maps), read once in production. */
function keysIn(folder: string): Record<string, string> {
  const hit = cache.get(folder);
  if (hit && process.env.NODE_ENV === "production") return hit;
  const file = join(process.cwd(), "public", "maps", folder, "keys.json");
  const read = existsSync(file)
    ? (JSON.parse(readFileSync(file, "utf8")) as Record<string, string>)
    : {};
  cache.set(folder, read);
  return read;
}
const stillKeys = () => keysIn("trails");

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
 * Like a trail still, one made for other places or pin sizes is left out
 * (era-book-still-keys): the page shows the live map and the dev server says
 * which to remake.
 */
export function atlasStill(
  kind: "eras" | "books",
  id: string,
  places: Parameters<typeof placesKey>[0],
): string | undefined {
  const base = `/maps/${kind}/${id}`;
  if (!existsSync(join(process.cwd(), "public", `${base}-parchment.webp`)))
    return undefined;
  if (keysIn(kind)[id] === placesKey(places)) return base;
  if (process.env.NODE_ENV !== "production")
    console.warn(
      `Map still for ${kind}/${id} is out of date: npm run art:atlas-stills -- ${kind} ${id}`,
    );
  return undefined;
}
