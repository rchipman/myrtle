/**
 * What a place lies within, from the place out to the power that ruled it
 * (Rob, 2026-12-07: "if they're at Golgotha, it would be in Jerusalem in the
 * kingdom of Judah type of thing ... grounding all of the stories in real
 * places on earth"). The regions are written by hand in
 * data/places/within.json, by the story's era; the power comes from the
 * era's borders (Cliopatria, simplified), so it is roughly who ruled there.
 */
import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { rulersAt, type BorderFeature } from "@/lib/borders";
import { nameEntry } from "@/lib/bible/names";
import type { EraId } from "@/lib/story";

type Parent = string | null | Record<string, string | null>;
type Within = {
  within: Record<string, Parent>;
  /** era → power → places (or regions) where the outline is wrong. */
  realm: Record<string, Record<string, string[]>>;
};

let table: Within | undefined;
const load = () =>
  (table ??= JSON.parse(
    readFileSync(join(process.cwd(), "data/places/within.json"), "utf8"),
  ) as Within);

const borders = new Map<string, BorderFeature[]>();
function bordersOf(era: string): BorderFeature[] {
  let b = borders.get(era);
  if (!b) {
    try {
      b = (
        JSON.parse(
          readFileSync(
            join(process.cwd(), "public/atlas/borders", `${era}.json`),
            "utf8",
          ),
        ) as { features: BorderFeature[] }
      ).features;
    } catch {
      b = [];
    }
    borders.set(era, b);
  }
  return b;
}

/** The place this one lies in, in this era. */
export function parentOf(id: string, era?: EraId): string | undefined {
  const p = load().within[id];
  if (p === undefined || p === null) return undefined;
  if (typeof p === "string") return p;
  const at = era && era in p ? p[era] : p["*"];
  return at ?? undefined;
}

/**
 * The names from the place outward, the place itself left out: regions, then
 * the power over it. "Golgotha" in the Gospels → ["Jerusalem", "Judea",
 * "Roman Empire"].
 */
export function placeWithin(id: string, era?: EraId): string[] {
  const chain: string[] = [];
  const ids = [id];
  for (let p = parentOf(id, era); p && chain.length < 3; p = parentOf(p, era)) {
    if (ids.includes(p)) break;
    ids.push(p);
    const e = nameEntry(p);
    if (e) chain.push(e.name);
  }
  if (!era) return chain;
  // the power: where the nearest of them with a place on the map lies
  const at = ids
    .map((x) => nameEntry(x))
    .find((e) => e?.kind === "place" && e.location)?.location;
  if (!at) return chain;
  const skip = load().realm[era] ?? {};
  const name = nameEntry(id)?.name;
  const realm = rulersAt(bordersOf(era), [at.lon, at.lat]).find(
    (r) =>
      r !== name &&
      !chain.includes(r) &&
      !(skip[r] ?? []).some((x) => ids.includes(x)),
  );
  if (!realm) return chain;
  // "Judah, Kingdom of Judah" says it twice
  const said = (n: string) => new RegExp(`\\b${n}\\b`).test(realm);
  return [...chain.filter((n) => !said(n)), realm];
}
