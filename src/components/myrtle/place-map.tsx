/*
 * A place's small still map for its card in the reader (Rob, 2026-12-08:
 * "for places could we put them on a map with their powers in the card"):
 * Myrtle's engraved chart around the place, the powers of the chapter's era
 * tinted as on the Atlas, their names, and a pin. Under it, who ruled there
 * and the year the borders are drawn for. Server-rendered SVG: no tiles.
 */
import { CONFIDENCE_LABEL } from "@/components/atlas/types";
import type { LocationConfidence } from "@/lib/content/schema";
import { chartFor, windowAround } from "@/lib/chart/chart";
import { powersOn } from "@/lib/chart/powers";
import { cn } from "@/lib/cn";
import type { EraId } from "@/lib/story";
import { AntiqueChart } from "./antique-chart";

export type PlaceMapSpot = {
  lat: number;
  lon: number;
  confidence: LocationConfidence;
  /** The chapter's era, whose powers are drawn; none, the land only. */
  era?: EraId;
};

/** Height over width (aspect-[2/1]). */
const RATIO = 1 / 2;
/** Degrees of longitude in view: the place and its neighbours. */
const SPAN = 7;

/**
 * The Atlas's power tints (POWER_TINTS in src/components/atlas/map-style.ts),
 * Paper's and Ink's, written out so the theme picks without script.
 */
const TINT = [
  "fill-[#b8863b] stroke-[#b8863b] ink:fill-[#d9b26a] ink:stroke-[#d9b26a]",
  "fill-[#6f8a5a] stroke-[#6f8a5a] ink:fill-[#9dba86] ink:stroke-[#9dba86]",
  "fill-[#a0524a] stroke-[#a0524a] ink:fill-[#d08a80] ink:stroke-[#d08a80]",
  "fill-[#4f6a86] stroke-[#4f6a86] ink:fill-[#8eaacb] ink:stroke-[#8eaacb]",
];

/** Short names for a small map (the caption keeps the full one). */
const short = (name: string) =>
  /Dynasty of Egypt$|Kingdom of Egypt$/.test(name)
    ? "Egypt"
    : name === "Neo-Assyrian Empire"
      ? "Assyria"
      : name === "Neo-Babylonian Empire"
        ? "Babylon"
        : name === "Achaemenid Empire"
          ? "Persia"
          : name.replace(/^(Kingdom|Empire) of /, "");

const yearLabel = (y: number) => (y < 0 ? `${-y} BC` : `AD ${y}`);

export function PlaceMap({
  id,
  name,
  spot,
  className,
}: {
  /** Unique on the page (the card's popover id). */
  id: string;
  name: string;
  spot: PlaceMapSpot;
  className?: string;
}) {
  const win = windowAround(spot.lon, spot.lat, SPAN, RATIO);
  const chart = chartFor(win);
  const [x, y] = chart.at(spot.lon, spot.lat);
  const on = powersOn(spot.era, win, chart, [spot.lon, spot.lat]);
  const pct = ([px, py]: [number, number]) => ({
    left: `${(px / chart.width) * 100}%`,
    top: `${(py / chart.height) * 100}%`,
  });
  // Names that would sit on the pin drop below it; names that would sit on
  // an earlier name are left out (the caption still says who ruled).
  const W = chart.width;
  const placed: Array<[number, number]> = [];
  const spotFor = (at: [number, number], wide: number) => {
    const lx = at[0];
    const ly =
      Math.abs(lx - x) < W * 0.09 && Math.abs(at[1] - y) < W * 0.035
        ? y + W * 0.045
        : at[1];
    const hit = placed.some(
      ([px, py]) =>
        Math.abs(px - lx) < W * wide && Math.abs(py - ly) < W * 0.04,
    );
    if (
      hit ||
      lx < W * 0.1 ||
      lx > W * 0.9 ||
      ly < W * 0.015 ||
      ly > chart.height - W * 0.02
    )
      return null;
    placed.push([lx, ly]);
    return [lx, ly] as [number, number];
  };
  // the realm holding the place first, then the biggest in view
  const realmNames = (on?.powers ?? [])
    .filter((p) => p.label)
    .sort(
      (a, b) =>
        Number(on!.rulers.includes(b.name)) -
          Number(on!.rulers.includes(a.name)) || b.size - a.size,
    )
    .map((p) => {
      const name = short(p.name);
      return {
        key: p.name,
        name,
        at: spotFor(p.label!, 0.03 + name.length * 0.012),
      };
    })
    .filter(
      (p, i, all) =>
        all.findIndex((o) => o.name === p.name && o.at) === i || !p.at,
    );
  const landNames = (on?.lands ?? []).map((l) => ({
    name: l.name,
    at: spotFor(l.at, 0.03 + l.name.length * 0.012),
  }));
  const ruled = on?.rulers.length
    ? on.rulers.join(" and ")
    : (on?.land ?? null);
  return (
    <span className={cn("block", className)}>
      <span
        role="img"
        aria-label={`Map showing where ${name} is${ruled ? `, in ${ruled}` : ""}. ${CONFIDENCE_LABEL[spot.confidence]}.`}
        className="relative block aspect-[2/1] overflow-hidden rounded-md border border-rule bg-surface-sunken"
      >
        {on && (
          <svg
            aria-hidden
            viewBox={`0 0 ${chart.width} ${chart.height}`}
            className="absolute inset-0 block size-full"
          >
            {on.powers.map((p) => {
              return (
                <path
                  key={p.name}
                  d={p.d}
                  className={TINT[p.tone % 4]}
                  fillOpacity={on.rulers.includes(p.name) ? 0.42 : 0.24}
                  strokeOpacity={0.7}
                  strokeWidth={2}
                  fillRule="evenodd"
                />
              );
            })}
          </svg>
        )}
        <AntiqueChart
          chart={chart}
          id={`place-map-${id}`}
          seas={false}
          className="relative text-ink-muted opacity-55"
        />
        {realmNames.map(
          (p) =>
            p.at && (
              <span
                key={p.key}
                aria-hidden
                className="absolute max-w-[40%] -translate-x-1/2 -translate-y-1/2 truncate text-center font-reading text-[0.625rem] leading-none tracking-wide text-ink-muted uppercase"
                style={pct(p.at)}
              >
                {p.name}
              </span>
            ),
        )}
        {landNames.map(
          (l) =>
            l.at && (
              <span
                key={l.name}
                aria-hidden
                className="absolute -translate-x-1/2 -translate-y-1/2 font-reading text-[0.625rem] leading-none tracking-[0.14em] text-ink-muted uppercase italic"
                style={pct(l.at!)}
              >
                {l.name}
              </span>
            ),
        )}
        <span
          aria-hidden
          className="atlas-pin absolute -translate-x-1/2 -translate-y-1/2"
          data-confidence={spot.confidence}
          style={pct([x, y])}
        >
          <span className="atlas-dot block size-3 rounded-full border-2 border-surface-raised bg-ink" />
        </span>
      </span>
      {on && (
        <span className="mt-1 block text-[0.6875rem] leading-snug text-ink-muted">
          {ruled ? `${ruled}, ` : "Realms "}about {yearLabel(on.year)}
        </span>
      )}
    </span>
  );
}
