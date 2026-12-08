/**
 * Myrtle's antique chart of the Bible's world: Natural Earth coastlines, land,
 * rivers and lakes (src/lib/chart/world.generated.ts), cut to any window and
 * projected for drawing. One dataset for every engraved map on the site (the
 * Path's front door, the "where it is" maps); the Atlas keeps its own tiles.
 *
 * Equirectangular, with longitude scaled by the cosine of the window's middle
 * latitude so shapes read true there. Every chart is 1000 units wide, so line
 * weights look alike whatever the window.
 */
import "server-only";
import { WORLD_DATA } from "./world.generated";

export type ChartWindow = {
  west: number;
  east: number;
  south: number;
  north: number;
};

/** What the data covers. Keep in step with scripts/assets/chart-world.ts. */
export const WORLD: ChartWindow = { west: 8, east: 56, south: 20, north: 44 };

export const CHART_WIDTH = 1000;

type Pt = [number, number];

export type Chart = {
  width: number;
  height: number;
  coast: string;
  land: string;
  rivers: string;
  lakes: string;
  /** lon/lat to chart units. */
  at: (lon: number, lat: number) => Pt;
  /** Any lon/lat ring (a realm's outline), cut to the window: a closed path, or "". */
  ring: (ring: Pt[]) => string;
};

const unpack = (flat: number[]) => {
  const out: Pt[] = [];
  for (let i = 0; i < flat.length; i += 2) out.push([flat[i], flat[i + 1]]);
  return out;
};

/** Runs of a line near the window, each with one point either side so it reaches the edge. */
function clipLine(line: Pt[], inside: (p: Pt) => boolean): Pt[][] {
  const runs: Pt[][] = [];
  let cur: Pt[] = [];
  line.forEach((p, i) => {
    const near =
      inside(p) ||
      (i > 0 && inside(line[i - 1])) ||
      (i < line.length - 1 && inside(line[i + 1]));
    if (near) cur.push(p);
    else if (cur.length) {
      runs.push(cur);
      cur = [];
    }
  });
  runs.push(cur);
  return runs.filter((r) => r.length > 1);
}

/** Sutherland–Hodgman: a ring cut to the window. */
function clipRing(ring: Pt[], w: ChartWindow): Pt[] {
  const at = (a: Pt, b: Pt, axis: 0 | 1, v: number): Pt => {
    const t = (v - a[axis]) / (b[axis] - a[axis]);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  };
  const edges: Array<[(p: Pt) => boolean, (a: Pt, b: Pt) => Pt]> = [
    [(p) => p[0] >= w.west, (a, b) => at(a, b, 0, w.west)],
    [(p) => p[0] <= w.east, (a, b) => at(a, b, 0, w.east)],
    [(p) => p[1] >= w.south, (a, b) => at(a, b, 1, w.south)],
    [(p) => p[1] <= w.north, (a, b) => at(a, b, 1, w.north)],
  ];
  let out = ring;
  for (const [keep, cross] of edges) {
    const src = out;
    out = [];
    for (let i = 0; i < src.length; i++) {
      const cur = src[i];
      const prev = src[(i + src.length - 1) % src.length];
      if (keep(cur)) {
        if (!keep(prev)) out.push(cross(prev, cur));
        out.push(cur);
      } else if (keep(prev)) out.push(cross(prev, cur));
    }
    if (!out.length) return [];
  }
  return out;
}

/** A window centred on a point, `span` degrees of longitude wide, at the given height/width ratio, kept inside the data. */
export function windowAround(
  lon: number,
  lat: number,
  span: number,
  ratio: number,
): ChartWindow {
  const k = Math.cos((lat * Math.PI) / 180);
  const tall = span * k * ratio;
  const clamp = (v: number, half: number, lo: number, hi: number) =>
    Math.min(Math.max(v, lo + half), hi - half);
  const cx = clamp(lon, span / 2, WORLD.west, WORLD.east);
  const cy = clamp(lat, tall / 2, WORLD.south, WORLD.north);
  return {
    west: cx - span / 2,
    east: cx + span / 2,
    south: cy - tall / 2,
    north: cy + tall / 2,
  };
}

export function chartFor(w: ChartWindow): Chart {
  const k = Math.cos((((w.north + w.south) / 2) * Math.PI) / 180);
  const scale = CHART_WIDTH / ((w.east - w.west) * k);
  const at = (lon: number, lat: number): Pt => [
    (lon - w.west) * k * scale,
    (w.north - lat) * scale,
  ];
  // A margin, so strokes and hatching run cleanly off the edges.
  const m = (w.east - w.west) * 0.04;
  const pad = {
    west: w.west - m,
    east: w.east + m,
    south: w.south - m,
    north: w.north + m,
  };
  const inside = ([lon, lat]: Pt) =>
    lon >= pad.west && lon <= pad.east && lat >= pad.south && lat <= pad.north;
  const d = (pts: Pt[], close: boolean) =>
    "M" +
    pts
      .map(([lon, lat]) => {
        const [x, y] = at(lon, lat);
        return `${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join("L") +
    (close ? "Z" : "");
  const lines = (set: number[][]) =>
    set
      .flatMap((l) => clipLine(unpack(l), inside))
      .map((l) => d(l, false))
      .join("");
  const rings = (set: number[][]) =>
    set
      .map((r) => clipRing(unpack(r), pad))
      .filter((r) => r.length > 2)
      .map((r) => d(r, true))
      .join("");

  return {
    width: CHART_WIDTH,
    height: Math.round((w.north - w.south) * scale),
    coast: lines(WORLD_DATA.coast),
    land: rings(WORLD_DATA.land),
    rivers: lines(WORLD_DATA.rivers),
    lakes: rings(WORLD_DATA.lakes),
    at,
    ring: (r) => {
      const cut = clipRing(r, pad);
      return cut.length > 2 ? d(cut, true) : "";
    },
  };
}

/** The old seas' Latin names, each placed in open water. A chart shows each name once: the first in view. */
export const SEAS: Array<{ name: string; lon: number; lat: number }> = [
  { name: "Mare Internum", lon: 19.5, lat: 34.6 },
  { name: "Mare Internum", lon: 30.6, lat: 34.6 },
  { name: "Mare Internum", lon: 33.4, lat: 32.4 },
  { name: "Pontus Euxinus", lon: 34.5, lat: 43.2 },
  { name: "Mare Rubrum", lon: 37.6, lat: 22.4 },
  { name: "Sinus Persicus", lon: 51.6, lat: 27.0 },
  { name: "Mare Aegaeum", lon: 25.2, lat: 39.0 },
];
