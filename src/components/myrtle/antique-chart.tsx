/*
 * An engraved chart of any window of the Bible's world, in the home
 * flourish's style: thin coastlines with hatching on the sea side, rivers and
 * lakes, faint rhumb lines through a compass rose, and the old seas' Latin
 * names. Geography is Natural Earth (public domain) via src/lib/chart; the
 * rose, rhumb lines and labels are decoration. Drawn in the theme's rule
 * colour, so it sits behind content in every theme. Server-rendered: only the
 * window's lines reach the page.
 */
import { cn } from "@/lib/cn";
import { SEAS, type Chart } from "@/lib/chart/chart";
import { Rose } from "./chart-rose";

export function AntiqueChart({
  chart,
  id,
  cover = false,
  rose,
  seas = true,
  className,
}: {
  chart: Chart;
  /** The sea mask's id: unique on the page. */
  id: string;
  /** Fill the box (cropping), for a chart used as a background. */
  cover?: boolean;
  /** Where the compass rose sits (open sea), if anywhere. */
  rose?: [lon: number, lat: number];
  /** Label the seas in view. */
  seas?: boolean;
  className?: string;
}) {
  const { width: w, height: h } = chart;
  const span = w + h;
  const [rx, ry] = rose ? chart.at(...rose) : [w * 0.78, h * 0.3];
  const font = Math.max(14, w / 46);
  const labels = seas
    ? SEAS.map((s) => ({ name: s.name, xy: chart.at(s.lon, s.lat) })).filter(
        ({ name, xy: [x, y] }, i, all) =>
          x > w * 0.12 &&
          x < w * 0.88 &&
          y > font * 2 &&
          y < h - font &&
          !all
            .slice(0, i)
            .some(
              (o) =>
                o.name === name &&
                o.xy[0] > w * 0.12 &&
                o.xy[0] < w * 0.88 &&
                o.xy[1] > font * 2 &&
                o.xy[1] < h - font,
            ),
      )
    : [];
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio={cover ? "xMidYMid slice" : undefined}
      className={cn(
        "text-rule-strong",
        cover ? "block size-full" : "block h-auto w-full",
        className,
      )}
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
          width={w}
          height={h}
        >
          <rect width={w} height={h} fill="#fff" />
          <path d={chart.land} fill="#000" stroke="none" />
          <path d={chart.lakes} fill="#fff" stroke="none" />
        </mask>
      </defs>
      <g strokeWidth={0.5} opacity={0.6}>
        {[0, 45, 90, 135].map((d) => {
          const a = (d * Math.PI) / 180;
          const [dx, dy] = [Math.sin(a) * span, -Math.cos(a) * span];
          return (
            <path key={d} d={`M${rx - dx} ${ry - dy}L${rx + dx} ${ry + dy}`} />
          );
        })}
      </g>
      <path
        d={chart.coast + chart.lakes}
        mask={`url(#${id})`}
        strokeWidth={9}
        strokeDasharray="0.55 2.6"
        strokeLinecap="butt"
        opacity={0.8}
      />
      <path d={chart.coast} strokeWidth={1.1} />
      <path d={chart.lakes} strokeWidth={0.8} />
      <path d={chart.rivers} strokeWidth={0.7} opacity={0.7} />
      {rose && (
        <g transform={`translate(${rx} ${ry})`}>
          <Rose r={Math.max(24, w / 34)} />
        </g>
      )}
      {labels.map(({ name, xy: [x, y] }) => (
        <text
          key={`${name}-${x}`}
          x={x}
          y={y}
          textAnchor="middle"
          fill="currentColor"
          stroke="none"
          fontSize={font}
          letterSpacing="0.06em"
          className="font-display italic"
        >
          {name}
        </text>
      ))}
    </svg>
  );
}
