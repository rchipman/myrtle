/**
 * Builds the antique-chart flourish behind the home hero image: the eastern
 * Mediterranean from Natural Earth 1:50m (public domain), so every coastline
 * is real.
 *
 *   npm run art:chart -- --from <dir>  crop ne_50m_coastline.geojson and
 *                                      ne_50m_land.geojson in <dir> into
 *                                      data/third-party/natural-earth/
 *   npm run art:chart                  regenerate the component data from the crop
 *
 * Output: src/components/home/chart-flourish.generated.ts — projected,
 * simplified SVG paths (coastline strokes and land fills; the land is used as
 * a mask so the engraved hatching falls on the sea side only).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "../..");
const CROP = join(
  ROOT,
  "data/third-party/natural-earth/eastern-mediterranean.json",
);
const OUT = join(ROOT, "src/components/home/chart-flourish.generated.ts");

/** lon/lat window, Greece to the Levant. Keep in step with chart-flourish.tsx. */
export const BOX = { west: 27.5, east: 37.5, south: 30.5, north: 36.6 };
export const SCALE = 56;
/** Equirectangular, scaled by cos(34.5°) so shapes read true at this latitude. */
export const K = Math.cos((34.5 * Math.PI) / 180);
export const project = (lon: number, lat: number): [number, number] => [
  (lon - BOX.west) * K * SCALE,
  (BOX.north - lat) * SCALE,
];

type Pt = [number, number];
type Line = Pt[];
type Crop = { coast: Line[]; land: Line[] };
type Geo = {
  features: Array<{ geometry: { type: string; coordinates: unknown } | null }>;
};

const PAD = 0.5;
const W = BOX.west - PAD;
const E = BOX.east + PAD;
const S = BOX.south - PAD;
const N = BOX.north + PAD;
const inside = ([lon, lat]: Pt) => lon >= W && lon <= E && lat >= S && lat <= N;
const round = ([lon, lat]: Pt): Pt => [+lon.toFixed(3), +lat.toFixed(3)];

/** Split a line into the runs that stay inside the padded box. */
function clipLine(line: Line): Line[] {
  const runs: Line[] = [];
  let cur: Line = [];
  for (const p of line) {
    if (inside(p)) cur.push(round(p));
    else if (cur.length) {
      runs.push(cur);
      cur = [];
    }
  }
  runs.push(cur);
  return runs.filter((r) => r.length > 1);
}

/** Sutherland–Hodgman: clip a polygon ring to the padded box. */
function clipRing(ring: Line): Line {
  const edges: Array<[(p: Pt) => boolean, (a: Pt, b: Pt) => Pt]> = [
    [(p) => p[0] >= W, (a, b) => at(a, b, 0, W)],
    [(p) => p[0] <= E, (a, b) => at(a, b, 0, E)],
    [(p) => p[1] >= S, (a, b) => at(a, b, 1, S)],
    [(p) => p[1] <= N, (a, b) => at(a, b, 1, N)],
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
  return out.map(round);
}
function at(a: Pt, b: Pt, axis: 0 | 1, v: number): Pt {
  const t = (v - a[axis]) / (b[axis] - a[axis]);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

function parts(geo: Geo, kind: "line" | "ring"): Line[] {
  const out: Line[] = [];
  for (const f of geo.features) {
    const g = f.geometry;
    if (!g) continue;
    if (kind === "line" && g.type === "LineString")
      out.push(g.coordinates as Line);
    if (kind === "line" && g.type === "MultiLineString")
      out.push(...(g.coordinates as Line[]));
    if (kind === "ring" && g.type === "Polygon")
      out.push(...(g.coordinates as Line[]));
    if (kind === "ring" && g.type === "MultiPolygon")
      out.push(...(g.coordinates as Line[][]).flat());
  }
  return out;
}

function cropFrom(dir: string) {
  const read = (n: string): Geo =>
    JSON.parse(readFileSync(join(dir, `${n}.geojson`), "utf8"));
  const crop: Crop = {
    coast: parts(read("ne_50m_coastline"), "line").flatMap(clipLine),
    land: parts(read("ne_50m_land"), "ring")
      .map(clipRing)
      .filter((r) => r.length > 2),
  };
  mkdirSync(join(CROP, ".."), { recursive: true });
  writeFileSync(CROP, JSON.stringify(crop) + "\n");
  console.log(
    `cropped: ${crop.coast.length} coast lines, ${crop.land.length} land rings`,
  );
}

/** Douglas–Peucker in projected units. */
function simplify(pts: Line, tol: number): Line {
  if (pts.length < 3) return pts;
  const a = pts[0];
  const b = pts[pts.length - 1];
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  let max = 0;
  let idx = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d =
      Math.abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) /
      len;
    if (d > max) {
      max = d;
      idx = i;
    }
  }
  if (max <= tol) return [a, b];
  return [
    ...simplify(pts.slice(0, idx + 1), tol).slice(0, -1),
    ...simplify(pts.slice(idx), tol),
  ];
}

function toPath(ls: Line[], tol: number, close = false) {
  return ls
    .map((l) =>
      simplify(
        l.map(([lon, lat]) => project(lon, lat)),
        tol,
      ),
    )
    .filter((l) => l.length > (close ? 2 : 1))
    .map(
      (l) =>
        "M" +
        l.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") +
        (close ? "Z" : ""),
    )
    .join("");
}

function generate() {
  const crop: Crop = JSON.parse(readFileSync(CROP, "utf8"));
  const [w, h] = project(BOX.east, BOX.south);
  const ts = `// GENERATED by scripts/assets/chart-flourish.ts from Natural Earth 1:50m
// (public domain). Do not edit: run \`npm run art:chart\`.
export const CHART = {
  width: ${Math.round(w)},
  height: ${Math.round(h)},
  coast: ${JSON.stringify(toPath(crop.coast, 0.5))},
  land: ${JSON.stringify(toPath(crop.land, 0.5, true))},
} as const;
`;
  writeFileSync(OUT, ts);
  console.log(
    `wrote ${OUT.replace(ROOT + "/", "")} (${(ts.length / 1024).toFixed(1)} KB)`,
  );
}

const from = process.argv.indexOf("--from");
if (from > 0) cropFrom(process.argv[from + 1]);
generate();
