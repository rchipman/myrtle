/**
 * Builds the antique chart of the Bible's world, Rome to Persia and the Black
 * Sea to Upper Egypt, from Natural Earth (public domain), so every coastline,
 * river and lake on Myrtle's engraved maps is real. Used by the Path's front
 * door and the small "where it is" maps; the Atlas keeps its own tiles.
 *
 *   npm run art:world -- --from <dir>  crop ne_50m_coastline, ne_50m_land,
 *                                      ne_10m_rivers_lake_centerlines and
 *                                      ne_10m_lakes (.geojson in <dir>) into
 *                                      data/third-party/natural-earth/
 *   npm run art:world                  regenerate the data module from the crop
 *
 * Output: src/lib/chart/world.generated.ts, lon/lat lines simplified to about
 * a kilometre. Projection and clipping to a window happen when a chart is
 * drawn (src/lib/chart/chart.ts), so one dataset serves every window.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "../..");
const CROP = join(ROOT, "data/third-party/natural-earth/bible-world.json");
const OUT = join(ROOT, "src/lib/chart/world.generated.ts");

/** lon/lat window of the data. Keep in step with WORLD in src/lib/chart/chart.ts. */
const BOX = { west: 8, east: 56, south: 20, north: 44 };

/** Rivers and lakes of the ancient world only: no canals or reservoirs. */
const RIVERS = new Set([
  "Nile",
  "Damietta Branch",
  "Rosetta Branch",
  "Jordan",
  "Euphrates",
  "Al Furat",
  "Firat",
  "Tigris",
  "Dicle",
  "Shatt al Arab",
  "Tevere",
  "Karkheh",
]);
const LAKES = new Set(["Dead Sea", "Sea of Galilee", "Lake Van", "Lake Urmia"]);

type Pt = [number, number];
type Line = Pt[];
type Crop = { coast: Line[]; land: Line[]; rivers: Line[]; lakes: Line[] };
type Geo = {
  features: Array<{
    properties: Record<string, unknown>;
    geometry: { type: string; coordinates: unknown } | null;
  }>;
};

const W = BOX.west;
const E = BOX.east;
const S = BOX.south;
const N = BOX.north;
const inside = ([lon, lat]: Pt) => lon >= W && lon <= E && lat >= S && lat <= N;
const round = ([lon, lat]: Pt): Pt => [+lon.toFixed(3), +lat.toFixed(3)];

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

/** Sutherland–Hodgman: clip a polygon ring to the box. */
function clipRing(ring: Line): Line {
  const at = (a: Pt, b: Pt, axis: 0 | 1, v: number): Pt => {
    const t = (v - a[axis]) / (b[axis] - a[axis]);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  };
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

function parts(
  geo: Geo,
  kind: "line" | "ring",
  keep: (p: Record<string, unknown>) => boolean = () => true,
): Line[] {
  const out: Line[] = [];
  for (const f of geo.features) {
    const g = f.geometry;
    if (!g || !keep(f.properties)) continue;
    if (kind === "line" && g.type === "LineString")
      out.push(g.coordinates as Line);
    if (kind === "line" && g.type === "MultiLineString")
      out.push(...(g.coordinates as Line[]));
    if (kind === "ring" && g.type === "Polygon")
      out.push((g.coordinates as Line[])[0]);
    if (kind === "ring" && g.type === "MultiPolygon")
      out.push(...(g.coordinates as Line[][]).map((p) => p[0]));
  }
  return out;
}

function cropFrom(dir: string) {
  const read = (n: string): Geo =>
    JSON.parse(readFileSync(join(dir, `${n}.geojson`), "utf8"));
  const named = (set: Set<string>) => (p: Record<string, unknown>) =>
    set.has(String(p.name));
  const crop: Crop = {
    coast: parts(read("ne_50m_coastline"), "line").flatMap(clipLine),
    land: parts(read("ne_50m_land"), "ring")
      .map(clipRing)
      .filter((r) => r.length > 2),
    rivers: parts(
      read("ne_10m_rivers_lake_centerlines"),
      "line",
      named(RIVERS),
    ).flatMap(clipLine),
    lakes: parts(read("ne_10m_lakes"), "ring", named(LAKES))
      .map(clipRing)
      .filter((r) => r.length > 2),
  };
  mkdirSync(join(CROP, ".."), { recursive: true });
  writeFileSync(CROP, JSON.stringify(crop) + "\n");
  console.log(
    `cropped: ${crop.coast.length} coast lines, ${crop.land.length} land rings, ${crop.rivers.length} river lines, ${crop.lakes.length} lakes`,
  );
}

/** Douglas–Peucker, in degrees. */
function simplify(pts: Line, tol: number): Line {
  if (pts.length < 3) return pts;
  const a = pts[0];
  const b = pts[pts.length - 1];
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  let max = 0;
  let idx = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = len
      ? Math.abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) /
        len
      : Math.hypot(pts[i][0] - a[0], pts[i][1] - a[1]);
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

/** Lines as flat [lon, lat, lon, lat, …] arrays at 0.01°, the most compact form. */
const pack = (ls: Line[], tol: number, min: number) =>
  ls
    .map((l) => simplify(l, tol))
    .filter((l) => l.length >= min)
    .map((l) => l.flatMap(([x, y]) => [+x.toFixed(2), +y.toFixed(2)]));

function generate() {
  const crop: Crop = JSON.parse(readFileSync(CROP, "utf8"));
  const data = {
    coast: pack(crop.coast, 0.012, 2),
    land: pack(crop.land, 0.012, 3),
    rivers: pack(crop.rivers, 0.012, 2),
    lakes: pack(crop.lakes, 0.006, 3),
  };
  const ts = `// GENERATED by scripts/assets/chart-world.ts from Natural Earth
// (public domain). Do not edit: run \`npm run art:world\`.
// Each line is a flat [lon, lat, lon, lat, …] array.
export const WORLD_DATA: {
  coast: number[][];
  land: number[][];
  rivers: number[][];
  lakes: number[][];
} = ${JSON.stringify(data)};
`;
  mkdirSync(join(OUT, ".."), { recursive: true });
  writeFileSync(OUT, ts);
  console.log(
    `wrote ${OUT.replace(ROOT + "/", "")} (${(ts.length / 1024).toFixed(1)} KB)`,
  );
}

const from = process.argv.indexOf("--from");
if (from > 0) cropFrom(process.argv[from + 1]);
generate();
