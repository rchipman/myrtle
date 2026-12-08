/**
 * The powers of an era (public/atlas/borders/<era>.json, the Atlas's own
 * Cliopatria outlines) drawn onto a chart window: each realm's outline cut to
 * the window, its tint, and where its name goes. For the small still maps in
 * a place's card (Rob, 2026-12-08: "put them on a map with their powers in
 * the card"). Read from disk once per era.
 */
import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import { BORDER_YEARS, rulersAt, type BorderFeature } from "@/lib/borders";
import type { EraId } from "@/lib/story";
import type { Chart, ChartWindow } from "./chart";

const cache = new Map<EraId, BorderFeature[] | null>();

function features(era: EraId): BorderFeature[] | null {
  if (cache.has(era)) return cache.get(era)!;
  let out: BorderFeature[] | null = null;
  if (BORDER_YEARS[era] !== undefined) {
    try {
      const file = path.join(
        process.cwd(),
        "public/atlas/borders",
        `${era}.json`,
      );
      out = (
        JSON.parse(readFileSync(file, "utf8")) as { features: BorderFeature[] }
      ).features;
    } catch {
      out = null;
    }
  }
  cache.set(era, out);
  return out;
}

export type ChartPower = {
  name: string;
  /** 0 to 3, so neighbours differ (POWER_TINTS). */
  tone: number;
  /** The outline in chart units. */
  d: string;
  /** Where its name sits, in chart units, if inside the window. */
  label?: [number, number];
  /** How much of the window it covers (its largest ring's area), to rank names. */
  size: number;
};

/**
 * Lands the Cliopatria outlines leave out but the prophets name again and
 * again: drawn as a name only, never a border (no outline we could stand
 * behind). Points are the index's own (data/names, OpenBible); the eras are
 * when each was a kingdom of its own.
 */
const LANDS: Array<{
  name: string;
  lon: number;
  lat: number;
  eras: EraId[];
}> = [
  {
    name: "Edom",
    lon: 35.61,
    lat: 30.73,
    eras: ["exodus", "conquest-judges", "kingdom", "divided-kingdom", "exile"],
  },
  {
    name: "Moab",
    lon: 35.7,
    lat: 31.18,
    eras: ["exodus", "conquest-judges", "kingdom", "divided-kingdom", "exile"],
  },
  {
    name: "Ammon",
    lon: 35.93,
    lat: 31.95,
    eras: ["conquest-judges", "kingdom", "divided-kingdom", "exile"],
  },
  { name: "Aram", lon: 36.5, lat: 33.6, eras: ["kingdom", "divided-kingdom"] },
];

export type ChartLand = { name: string; at: [number, number] };

export type ChartPowers = {
  /** The year the borders are drawn for (BC negative). */
  year: number;
  powers: ChartPower[];
  /** Who ruled at the point, roughly: the realms whose outline holds it. */
  rulers: string[];
  /** Named lands with no outline (LANDS), in chart units. */
  lands: ChartLand[];
  /** The unoutlined land the point sits in, if it is close to one. */
  land?: string;
};

/** The middle of a path's largest ring, in chart units: where a name can sit. */
function middle(d: string): { at: [number, number]; size: number } | undefined {
  let best: number[][] = [];
  for (const ring of d.split("Z")) {
    const n = ring.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
    const pts: number[][] = [];
    for (let i = 0; i + 1 < n.length; i += 2) pts.push([n[i], n[i + 1]]);
    if (pts.length > best.length) best = pts;
  }
  if (best.length < 3) return undefined;
  const xs = best.map((p) => p[0]);
  const ys = best.map((p) => p[1]);
  const [x0, x1, y0, y1] = [
    Math.min(...xs),
    Math.max(...xs),
    Math.min(...ys),
    Math.max(...ys),
  ];
  let area = 0;
  for (let i = 0; i < best.length; i++) {
    const [ax, ay] = best[i];
    const [bx, by] = best[(i + 1) % best.length];
    area += ax * by - bx * ay;
  }
  return { at: [(x0 + x1) / 2, (y0 + y1) / 2], size: Math.abs(area) / 2 };
}

const within = (w: ChartWindow, [lon, lat]: [number, number], inset: number) =>
  lon > w.west + inset &&
  lon < w.east - inset &&
  lat > w.south + inset &&
  lat < w.north - inset;

/** The era's powers in the window, and who ruled at `at` (lon, lat). */
export function powersOn(
  era: EraId | undefined,
  win: ChartWindow,
  chart: Chart,
  at: [number, number],
): ChartPowers | null {
  const year = era && BORDER_YEARS[era];
  const all = era && features(era);
  if (year === undefined || !all) return null;
  const inset = (win.east - win.west) * 0.08;
  const powers: ChartPower[] = [];
  for (const f of all) {
    const g = f.geometry;
    if (g.type === "Point") continue;
    const polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
    const d = polys
      .flatMap((p) => p.map((r) => chart.ring(r)))
      .filter(Boolean)
      .join("");
    if (!d) continue;
    const point = all.find(
      (l) =>
        l.properties.label &&
        l.properties.name === f.properties.name &&
        l.geometry.type === "Point",
    )?.geometry.coordinates as [number, number] | undefined;
    const mid = middle(d);
    const label =
      point && within(win, point, inset)
        ? chart.at(point[0], point[1])
        : mid?.at;
    powers.push({
      name: f.properties.name,
      tone: f.properties.tone ?? 0,
      d,
      size: mid?.size ?? 0,
      ...(label && { label }),
    });
  }
  const rulers = rulersAt(all, at);
  const lands = LANDS.filter(
    (l) =>
      era &&
      l.eras.includes(era) &&
      within(win, [l.lon, l.lat], inset / 2) &&
      !rulersAt(all, [l.lon, l.lat]).length,
  );
  const near = lands
    .map((l) => ({ l, k: Math.hypot(l.lon - at[0], l.lat - at[1]) }))
    .sort((a, b) => a.k - b.k)[0];
  return {
    year,
    powers,
    rulers,
    lands: lands.map((l) => ({ name: l.name, at: chart.at(l.lon, l.lat) })),
    ...(!rulers.length && near && near.k < 0.45 && { land: near.l.name }),
  };
}
