import { MAP_BAND } from "./map-band.generated";

/*
 * A faint line-art map of the Mediterranean, from Rome to Jerusalem, behind the
 * top of the page. It fades into the page downward and toward the sides.
 * Lines are currentColor (ink), so they are dark on Parchment and light on Ink.
 * Decorative: aria-hidden. Coastlines, rivers and lakes are Natural Earth 1:50m
 * (public domain), projected by scripts/assets/map-band.ts; keep BOX in step.
 */

const BOX = { west: 8, north: 43.5 };
const K = Math.cos((36 * Math.PI) / 180);
const P = (lon: number, lat: number): [number, number] => [
  (lon - BOX.west) * K * 40,
  (BOX.north - lat) * 40,
];

/** A smooth path through points (Catmull–Rom as cubic Béziers). */
function smooth(pts: Array<[number, number]>) {
  const p = pts.map(([lon, lat]) => P(lon, lat));
  let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, e] = [
      p[i - 1] ?? p[i],
      p[i],
      p[i + 1],
      p[i + 2] ?? p[i + 1],
    ];
    const c1 = [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6];
    const c2 = [c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6];
    d += `C${c1.map((n) => n.toFixed(1)).join(" ")} ${c2.map((n) => n.toFixed(1)).join(" ")} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`;
  }
  return d;
}

// Acts 27–28: Caesarea → Sidon → Myra → Cnidus → Fair Havens → Malta → Syracuse → Rhegium → Puteoli → Rome
const ROAD_TO_ROME: Array<[number, number]> = [
  [34.89, 32.5],
  [35.37, 33.56],
  [33.2, 35.0],
  [29.98, 36.1],
  [27.37, 36.6],
  [24.75, 34.85],
  [19.0, 34.6],
  [14.45, 35.88],
  [15.29, 37.06],
  [15.65, 38.1],
  [14.12, 40.8],
  [12.48, 41.89],
];
// Bethlehem → Nazareth → Capernaum → Jericho → Jerusalem
const JESUS: Array<[number, number]> = [
  [35.2, 31.7],
  [35.3, 32.7],
  [35.57, 32.88],
  [35.44, 31.86],
  [35.21, 31.78],
];

const PLACES: Array<[string, number, number, "start" | "end"]> = [
  ["Rome", 12.48, 41.89, "start"],
  ["Athens", 23.73, 37.98, "start"],
  ["Ephesus", 27.34, 37.94, "start"],
  ["Antioch", 36.16, 36.2, "end"],
  ["Alexandria", 29.92, 31.2, "start"],
  ["Jerusalem", 35.21, 31.78, "end"],
  ["Nazareth", 35.3, 32.7, "end"],
];

const GRATICULE = (() => {
  let d = "";
  for (let lon = 10; lon <= 38; lon += 5) {
    const [x] = P(lon, 0);
    d += `M${x.toFixed(1)} 0V${MAP_BAND.height}`;
  }
  for (let lat = 35; lat <= 43; lat += 5) {
    const [, y] = P(0, lat);
    d += `M0 ${y.toFixed(1)}H${MAP_BAND.width}`;
  }
  return d;
})();

export function MapBand() {
  const sea = P(20.5, 33.4);
  return (
    <div
      aria-hidden
      className="map-band pointer-events-none absolute inset-x-0 top-0 -z-10 h-[30rem] overflow-hidden text-ink opacity-[0.16] md:h-[42rem] ink:opacity-[0.13]"
    >
      <svg
        viewBox={`0 0 ${MAP_BAND.width} ${MAP_BAND.height}`}
        className="absolute top-0 left-1/2 h-full w-auto max-w-none -translate-x-[58%] md:-translate-x-1/2"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={GRATICULE} strokeWidth={0.6} strokeDasharray="2 6" />
        <path d={MAP_BAND.coast} strokeWidth={1.1} />
        <path d={MAP_BAND.lakes} strokeWidth={0.8} />
        <path d={MAP_BAND.rivers} strokeWidth={0.7} />
        <path
          d={smooth(ROAD_TO_ROME)}
          strokeWidth={1.4}
          strokeDasharray="7 6"
        />
        <path d={smooth(JESUS)} strokeWidth={2.2} />
        <g fill="currentColor" stroke="none">
          {PLACES.map(([name, lon, lat, anchor]) => {
            const [x, y] = P(lon, lat);
            return (
              <g key={name}>
                <circle cx={x} cy={y} r={3} />
                <text
                  x={x + (anchor === "start" ? 8 : -8)}
                  y={y + 4}
                  textAnchor={anchor}
                  className="font-reading"
                  fontSize={15}
                  fontStyle="italic"
                >
                  {name}
                </text>
              </g>
            );
          })}
          <text
            x={sea[0]}
            y={sea[1]}
            textAnchor="middle"
            className="font-reading"
            fontSize={18}
            fontStyle="italic"
            letterSpacing="0.35em"
          >
            THE GREAT SEA
          </text>
        </g>
      </svg>
    </div>
  );
}
