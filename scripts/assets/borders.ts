/**
 * Empire borders for the Atlas, one file per era, from Cliopatria (Seshat
 * Global History Databank, CC BY 4.0,
 * https://github.com/Seshat-Global-History-Databank/cliopatria).
 *
 *   npm run art:borders -- <path to cliopatria.geojson>
 *
 * For each era's year (BORDER_YEARS) it keeps the polities alive that year
 * whose outline reaches the Bible's lands (the Mediterranean to Persia),
 * simplifies their outlines (Douglas-Peucker), rounds them, and adds a label
 * point inside each. Writes public/atlas/borders/<era>.json. The changes from
 * the source (simplified, cut to the region and the year) are said in the
 * credit.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { BORDER_YEARS, type BorderFeature } from "../../src/lib/borders";

type Pt = [number, number];
type Ring = Pt[];
type Poly = Ring[];

/** The Bible's lands and their neighbours: lon, lat. */
const REGION = { w: -10, s: 5, e: 70, n: 50 };
/** About 4 km: fine enough at the zooms the Atlas shows a whole era. */
const TOLERANCE = 0.04;
/** Islands and slivers smaller than this (square degrees) are dropped. */
const MIN_AREA = 0.03;

const src = process.argv[2];
if (!src) throw new Error("usage: borders.ts <cliopatria.geojson>");
const data = JSON.parse(readFileSync(src, "utf8")) as {
  features: {
    properties: {
      Name: string;
      FromYear: number;
      ToYear: number;
      Type: string;
      Wikipedia?: string;
    };
    geometry: { type: string; coordinates: unknown } | null;
  }[];
};

const area = (r: Ring) => {
  let a = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++)
    a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]);
  return Math.abs(a / 2);
};

function segDist(p: Pt, a: Pt, b: Pt) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  const len = dx * dx + dy * dy;
  const t = len
    ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len))
    : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}

function simplify(pts: Ring, tol = TOLERANCE): Ring {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [i, j] = stack.pop()!;
    let far = -1,
      at = -1;
    for (let k = i + 1; k < j; k++) {
      const d = segDist(pts[k], pts[i], pts[j]);
      if (d > far) [far, at] = [d, k];
    }
    if (far > tol) {
      keep[at] = 1;
      stack.push([i, at], [at, j]);
    }
  }
  return pts.filter((_, k) => keep[k]);
}

const round = (p: Pt): Pt => [
  Math.round(p[0] * 1000) / 1000,
  Math.round(p[1] * 1000) / 1000,
];

function cleanRing(r: Ring, tol = TOLERANCE, min = MIN_AREA): Ring | null {
  // split the closed ring in two so its ends are kept
  const half = Math.floor(r.length / 2);
  const out = [
    ...simplify(r.slice(0, half + 1), tol),
    ...simplify(r.slice(half), tol).slice(1),
  ].map(round);
  return out.length >= 4 && area(out) >= min ? out : null;
}

function polysOf(g: { type: string; coordinates: unknown }): Poly[] {
  if (g.type === "Polygon") return [g.coordinates as Poly];
  if (g.type === "MultiPolygon") return g.coordinates as Poly[];
  return [];
}

const reaches = (polys: Poly[]) =>
  polys.some((p) =>
    p[0].some(
      ([x, y]) =>
        x >= REGION.w && x <= REGION.e && y >= REGION.s && y <= REGION.n,
    ),
  );

function inRing([x, y]: Pt, ring: Ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
      inside = !inside;
  }
  return inside;
}

/** A point well inside the biggest piece, for the name: the grid point farthest from its edge. */
function labelPoint(polys: Poly[]): Pt {
  const [outer, ...holes] = polys.reduce((a, b) =>
    area(b[0]) > area(a[0]) ? b : a,
  );
  const xs = outer.map((p) => p[0]),
    ys = outer.map((p) => p[1]);
  const [x0, x1, y0, y1] = [
    Math.min(...xs),
    Math.max(...xs),
    Math.min(...ys),
    Math.max(...ys),
  ];
  let best: Pt = outer[0],
    bestD = -1;
  const N = 40;
  for (let i = 1; i < N; i++)
    for (let j = 1; j < N; j++) {
      const p: Pt = [x0 + ((x1 - x0) * i) / N, y0 + ((y1 - y0) * j) / N];
      if (!inRing(p, outer) || holes.some((h) => inRing(p, h))) continue;
      let d = Infinity;
      for (const r of [outer, ...holes])
        for (let k = 0, m = r.length - 1; k < r.length; m = k++)
          d = Math.min(d, segDist(p, r[m], r[k]));
      if (d > bestD) [best, bestD] = [p, d];
    }
  return round(best);
}

/** A polity's outline, simplified, or nothing if all of it is too small. */
function shapeOf(
  polys: Poly[],
  tol = TOLERANCE,
  min = MIN_AREA,
): BorderFeature["geometry"] | null {
  const kept = polys
    .map((poly) => {
      const [outer, ...holes] = poly.map((r) => cleanRing(r, tol, min));
      return outer ? [outer, ...holes.filter((h): h is Ring => !!h)] : null;
    })
    .filter((x): x is Poly => !!x);
  if (!kept.length) return null;
  return kept.length === 1
    ? { type: "Polygon", coordinates: kept[0] }
    : { type: "MultiPolygon", coordinates: kept };
}

const out = join(process.cwd(), "public/atlas/borders");
mkdirSync(out, { recursive: true });

for (const [era, year] of Object.entries(BORDER_YEARS)) {
  const features: BorderFeature[] = [];
  const labels: BorderFeature[] = [];
  for (const f of data.features) {
    const p = f.properties;
    // groupings and alliances are named in brackets: their members are drawn instead
    if (p.Type !== "POLITY" || p.Name.startsWith("(") || !f.geometry) continue;
    if (!(p.FromYear <= year! && year! <= p.ToYear)) continue;
    const polys = polysOf(f.geometry);
    if (!reaches(polys)) continue;
    const geometry = shapeOf(polys);
    if (!geometry) continue;
    const kept =
      geometry.type === "Polygon"
        ? [geometry.coordinates as Poly]
        : (geometry.coordinates as Poly[]);
    const properties = {
      name: p.Name,
      ...(p.Wikipedia && { wikipedia: p.Wikipedia }),
    };
    features.push({ type: "Feature", properties, geometry });
    labels.push({
      type: "Feature",
      properties: { name: p.Name, label: true },
      geometry: { type: "Point", coordinates: labelPoint(kept) },
    });
  }
  // neighbours take different tones, so a shared border reads: each power
  // takes the lowest tone no overlapping power already has
  const boxes = features.map((f) => {
    const pts = (
      f.geometry.type === "Polygon"
        ? [f.geometry.coordinates]
        : (f.geometry.coordinates as Poly[])
    ).flatMap((poly) => poly[0]);
    const xs = pts.map((q) => q[0]),
      ys = pts.map((q) => q[1]);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  });
  const tones: number[] = [];
  boxes.forEach((b, i) => {
    const used = new Set(
      boxes
        .slice(0, i)
        .flatMap((c, j) =>
          b[0] <= c[2] && c[0] <= b[2] && b[1] <= c[3] && c[1] <= b[3]
            ? [tones[j]]
            : [],
        ),
    );
    let t = 0;
    while (used.has(t) && t < 3) t++;
    tones.push(t);
    features[i].properties.tone = t;
  });
  const file = join(out, `${era}.json`);
  const json = JSON.stringify({
    type: "FeatureCollection",
    year,
    features: [...features, ...labels],
  });
  writeFileSync(file, json + "\n");
  console.log(
    `${era} (${year}): ${features.length} powers, ${(json.length / 1024).toFixed(0)} KB:`,
    features.map((f) => f.properties.name).join(", "),
  );
}

/**
 * The powers each world event names (its `realms`), drawn while it is hovered:
 * each as Cliopatria has it in the event's years, or in the nearest year it
 * has within a century (its snapshots are decades apart). Written to
 * public/atlas/borders/events.json, keyed by event id.
 */
const NEAR = 100;
const events = (
  JSON.parse(
    readFileSync(join(process.cwd(), "content/world-events.json"), "utf8"),
  ) as {
    events: {
      id: string;
      year: { from: number; to: number };
      realms?: string[];
    }[];
  }
).events;
// each outline once: an event names its powers and points at their shapes
const shapes: Record<string, BorderFeature["geometry"]> = {};
const byEvent: Record<string, { name: string; year: number; shape: string }[]> =
  {};
for (const e of events) {
  for (const name of e.realms ?? []) {
    // how far each of this power's snapshots lies from the event's years
    const gap = (from: number, to: number) =>
      Math.max(0, from - e.year.to, e.year.from - to);
    const best = data.features
      .filter((f) => f.properties.Name === name && f.geometry)
      .map((f) => ({ f, d: gap(f.properties.FromYear, f.properties.ToYear) }))
      .sort(
        (a, b) => a.d - b.d || b.f.properties.ToYear - a.f.properties.ToYear,
      )[0];
    if (!best || best.d > NEAR) {
      console.warn(`  ${e.id}: no outline of ${name} near its years`);
      continue;
    }
    const p = best.f.properties;
    const key = `${name}@${p.FromYear}`;
    if (!(key in shapes)) {
      // coarser than the eras: they show only while an event is hovered
      const geometry = shapeOf(polysOf(best.f.geometry!), 0.12, 0.25);
      if (!geometry) continue;
      shapes[key] = geometry;
    }
    // the year the outline stands for: the event's, or the snapshot's edge
    const mid = Math.round((e.year.from + e.year.to) / 2);
    (byEvent[e.id] ??= []).push({
      // a grouping tagged on purpose ("(Holy Roman Empire)") shows bare
      name: name.replace(/^\((.*)\)$/, "$1"),
      year: Math.min(Math.max(mid, p.FromYear), p.ToYear),
      shape: key,
    });
  }
}
const json = JSON.stringify({ shapes, events: byEvent });
writeFileSync(join(out, "events.json"), json + "\n");
console.log(
  `events: ${Object.keys(byEvent).length} with outlines, ${Object.keys(shapes).length} shapes, ${(json.length / 1024).toFixed(0)} KB`,
);
