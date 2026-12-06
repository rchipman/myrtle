import { cn } from "@/lib/cn";
import { CHART } from "./chart-flourish.generated";

/*
 * An antique-chart flourish behind the home hero image: the eastern
 * Mediterranean, engraved style. Thin coastline with hatching on the sea side,
 * a small compass rose, four faint rhumb lines and one italic label. Decorative
 * and aria-hidden. Coastlines and land are Natural Earth 1:50m (public domain),
 * projected by scripts/assets/chart-flourish.ts; keep BOX and K in step with it.
 * Drawn in the theme's rule colour: sepia on Parchment, grey on Ink. No routes
 * and no place markers, so nothing implies a location it doesn't show truly.
 */

const BOX = { west: 27.5, north: 36.6 };
const SCALE = 56;
const K = Math.cos((34.5 * Math.PI) / 180);
const P = (lon: number, lat: number): [number, number] => [
  (lon - BOX.west) * K * SCALE,
  (BOX.north - lat) * SCALE,
];

// Both sit in open sea: the rose east of Cyprus, the label south of the
// Lycian coast (between Rhodes and Cape Gelidonya).
const ROSE = P(35.0, 35.0);
const LABEL = P(30.2, 35.85);

/** A small eight-point compass rose, engraved: each point half filled. */
function Rose({ r = 30 }: { r?: number }) {
  const point = (deg: number, len: number, w: number) => {
    const rad = (deg * Math.PI) / 180;
    const tip = [Math.sin(rad) * len, -Math.cos(rad) * len];
    const side = (s: number) => [
      Math.sin(rad + (s * Math.PI) / 2) * w,
      -Math.cos(rad + (s * Math.PI) / 2) * w,
    ];
    const [l, rr] = [side(-1), side(1)];
    return (
      <g key={deg}>
        <path d={`M0 0L${l}L${tip}Z`} fill="currentColor" />
        <path d={`M0 0L${rr}L${tip}Z`} fill="none" />
      </g>
    );
  };
  return (
    <g strokeWidth={0.7}>
      <circle r={r * 0.78} />
      <circle r={r * 0.7} strokeWidth={0.4} />
      {[45, 135, 225, 315].map((d) => point(d, r * 0.62, r * 0.12))}
      {[0, 90, 180, 270].map((d) => point(d, r, r * 0.16))}
      <circle r={1.6} fill="currentColor" />
      <path
        d={`M0 ${-r - 4}l-3 -6l3 -5l3 5z`}
        fill="currentColor"
        stroke="none"
      />
    </g>
  );
}

/**
 * `cover` fills its box instead (preserveAspectRatio slice), for a chart used
 * as a background; give each chart on a page its own `id` (the sea mask's).
 */
export function ChartFlourish({
  className,
  cover = false,
  id = "chart-sea",
}: {
  className?: string;
  cover?: boolean;
  id?: string;
}) {
  const [rx, ry] = ROSE;
  const span = CHART.width + CHART.height;
  return (
    <div
      aria-hidden
      className={cn("chart-flourish text-rule-strong", className)}
    >
      <svg
        viewBox={`0 0 ${CHART.width} ${CHART.height}`}
        preserveAspectRatio={cover ? "xMidYMid slice" : undefined}
        className={cover ? "block size-full" : "block h-auto w-full"}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <defs>
          <mask
            id={id}
            maskUnits="userSpaceOnUse"
            x={0}
            y={0}
            width={CHART.width}
            height={CHART.height}
          >
            <rect width={CHART.width} height={CHART.height} fill="#fff" />
            <path d={CHART.land} fill="#000" stroke="none" />
          </mask>
        </defs>
        <g strokeWidth={0.5} opacity={0.7}>
          {[0, 45, 90, 135].map((d) => {
            const a = (d * Math.PI) / 180;
            const [dx, dy] = [Math.sin(a) * span, -Math.cos(a) * span];
            return (
              <path
                key={d}
                d={`M${rx - dx} ${ry - dy}L${rx + dx} ${ry + dy}`}
              />
            );
          })}
        </g>
        <path
          d={CHART.coast}
          mask={`url(#${id})`}
          strokeWidth={9}
          strokeDasharray="0.55 2.6"
          strokeLinecap="butt"
          opacity={0.85}
        />
        <path d={CHART.coast} strokeWidth={0.9} />
        <g transform={`translate(${rx} ${ry})`}>
          <Rose />
        </g>
        <text
          x={LABEL[0]}
          y={LABEL[1]}
          textAnchor="middle"
          fill="currentColor"
          stroke="none"
          fontSize={18}
          letterSpacing="0.06em"
          className="font-display italic"
        >
          Mare Internum
        </text>
      </svg>
    </div>
  );
}
