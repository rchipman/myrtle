import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { eraDoor, type EraDoor } from "@/lib/content/era-door";
import { cn } from "@/lib/cn";
import { ERAS, type EraId } from "@/lib/story";

// a dev mock reading ?era=: render on request
export const instant = false;

export const metadata: Metadata = {
  title: "Elsewhere in the world · Design system",
  robots: { index: false },
};

/**
 * Mock (Rob, 2026-12-12): an era's "Elsewhere in the world" as an
 * infographic. A small world map, the Bible's lands marked, a dot for each
 * event, and a leader line from each dot to its card above or below the map.
 * Phones get the map with numbered dots and a numbered list. Dev only;
 * nothing here is wired in.
 */

/** The window of the world shown: the Americas to Japan, Peru to Scotland. */
const WIN = { west: -130, east: 155, north: 60, south: -40 };
const W = 1200;
const S = W / (WIN.east - WIN.west);
const MAP_H = (WIN.north - WIN.south) * S;
/** Room above and below the map for the lines to leave their cards. */
const GAP = 64;
const H = MAP_H + GAP * 2;
const at = (lon: number, lat: number): [number, number] => [
  (lon - WIN.west) * S,
  GAP + (WIN.north - lat) * S,
];
/** Where the Bible's story happens, marked on every era's map. */
const HOLY_LAND: [number, number] = [35.2, 31.8];

const SAMPLE: EraId[] = ["exodus", "kingdom", "jesus", "early-church"];

function landPath() {
  const { land } = JSON.parse(
    readFileSync(
      join(process.cwd(), "data/third-party/natural-earth/world-land.json"),
      "utf8",
    ),
  ) as { land: [number, number][][] };
  return land
    .map(
      (ring) =>
        "M" +
        ring
          .map(([lon, lat]) =>
            at(lon, lat)
              .map((v) => v.toFixed(1))
              .join(" "),
          )
          .join("L") +
        "Z",
    )
    .join("");
}

type Ev = EraDoor["world"][number] & { n: number; x: number; y: number };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ era?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const { era: asked } = await searchParams;
  const era = (SAMPLE as string[]).includes(asked ?? "")
    ? (asked as EraId)
    : "kingdom";
  const door = eraDoor(era);
  if (!door) notFound();

  // numbered west to east, the order the eye reads the map
  const events: Ev[] = [...door.world]
    .sort((a, b) => a.lon - b.lon)
    .map((w, i) => {
      const [x, y] = at(w.lon, w.lat);
      return { ...w, n: i + 1, x, y };
    });
  // the northern half hangs above the map, the southern below, each west to east
  const byLat = [...events].sort((a, b) => b.lat - a.lat);
  const half = Math.ceil(events.length / 2);
  const top = byLat.slice(0, half).sort((a, b) => a.lon - b.lon);
  const bottom = byLat.slice(half).sort((a, b) => a.lon - b.lon);
  const land = landPath();
  const [hx, hy] = at(...HOLY_LAND);
  const colX = (i: number, n: number) => ((i + 0.5) / n) * W;

  // phones: the map cut to the events, numbers big enough to read, pushed
  // apart where they crowd, each with a tick back to its true spot
  const xs = [...events.map((e) => e.x), hx];
  const ys = [...events.map((e) => e.y), hy];
  const cx0 = Math.max(0, Math.min(...xs) - 50);
  const cx1 = Math.min(W, Math.max(...xs) + 50);
  const cw = cx1 - cx0;
  const ch = Math.max(cw / 1.5, Math.max(...ys) - Math.min(...ys) + 100);
  const cy0 = Math.max(0, (Math.min(...ys) + Math.max(...ys)) / 2 - ch / 2);
  const R = cw * 0.032;
  const badges = events.map((e) => ({ x: e.x, y: e.y }));
  for (let k = 0; k < 120; k++)
    for (let i = 0; i < badges.length; i++)
      for (let j = i + 1; j < badges.length; j++) {
        const a = badges[i];
        const b = badges[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let d = Math.hypot(dx, dy);
        if (d >= R * 2.15) continue;
        if (d < 0.01) [dx, dy, d] = [Math.cos(i + j), Math.sin(i + j), 1];
        const push = (R * 2.15 - d) / 2;
        a.x -= (dx / d) * push;
        a.y -= (dy / d) * push;
        b.x += (dx / d) * push;
        b.y += (dy / d) * push;
      }

  // hovering a card lights its line and dot
  const hover = events
    .map(
      (e) =>
        `.wb:has([data-ev="${e.id}"]:hover) [data-line="${e.id}"]{stroke:var(--color-ink);stroke-width:2;opacity:1}` +
        `.wb:has([data-ev="${e.id}"]:hover) [data-dot="${e.id}"]{r:7}`,
    )
    .join("");

  const card = (e: Ev, below: boolean) => (
    <li
      key={e.id}
      data-ev={e.id}
      className={cn(
        "flex flex-col items-center px-1.5 text-center",
        below ? "justify-start" : "justify-end",
      )}
    >
      {below && <Stub />}
      <Thumb e={e} />
      <p className="mt-1.5 type-kicker text-ink tabular-nums">{e.when}</p>
      <p className="mt-0.5 line-clamp-3 font-read text-read--1 leading-snug font-medium text-balance text-ink">
        {e.title}
      </p>
      <p className="mt-0.5 line-clamp-1 type-ui-caption text-ink-muted">
        {e.place}
      </p>
      {!below && <Stub />}
    </li>
  );

  /**
   * Right-angle leaders: down from the card to the line's own track in the
   * strip between cards and map, along it, then straight to the dot. Lines
   * heading right take tracks nearer the cards the further right their card
   * sits, lines heading left the reverse, so no two cross.
   */
  const lines = (band: Ev[], below: boolean) => {
    const cards = band.map((e, i) => ({ e, x: colX(i, band.length) }));
    const right = cards.filter((c) => c.e.x >= c.x).sort((a, b) => a.x - b.x);
    const left = cards.filter((c) => c.e.x < c.x).sort((a, b) => b.x - a.x);
    const lane = new Map<string, number>();
    // further from the cards = lower lane number; the first in each list is deepest
    right.forEach((c, i) => lane.set(c.e.id, right.length - i));
    left.forEach((c, i) => lane.set(c.e.id, left.length - i));
    const n = Math.max(right.length, left.length, 1);
    const step = (GAP - 14) / (n + 1);
    return cards.map(({ e, x }) => {
      const k = lane.get(e.id)!;
      // lane 1 sits nearest the map
      const off = 7 + step * (n + 1 - k);
      const yTrack = below ? H - off : off;
      const y0 = below ? H : 0;
      return (
        <path
          key={e.id}
          data-line={e.id}
          d={`M${x} ${y0}V${yTrack}H${e.x}V${e.y}`}
          className="stroke-ink-muted"
          strokeWidth={1}
          opacity={0.6}
          fill="none"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      );
    });
  };

  const map = (numbered: boolean) => (
    <svg
      viewBox={numbered ? `${cx0} ${cy0} ${cw} ${ch}` : `0 0 ${W} ${H}`}
      className="block h-auto w-full"
      role="img"
      aria-label={`World map with ${events.length} events from the same years as ${door.label}, and the Bible's lands marked.`}
    >
      {/* graticule, every 30 degrees, as on an old chart */}
      <g className="stroke-rule" strokeWidth={0.6} strokeDasharray="2 5">
        {[-120, -90, -60, -30, 0, 30, 60, 90, 120, 150].map((lon) => (
          <path
            key={lon}
            d={`M${at(lon, 0)[0]} ${GAP}V${GAP + MAP_H}`}
            vectorEffect="non-scaling-stroke"
          />
        ))}
        {[-30, 0, 30].map((lat) => (
          <path
            key={lat}
            d={`M0 ${at(0, lat)[1]}H${W}`}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </g>
      <path
        d={land}
        fill="var(--color-map-land)"
        className="stroke-rule-strong"
        strokeWidth={0.6}
        vectorEffect="non-scaling-stroke"
      />
      {/* the Bible's lands: the one mark that is not an event */}
      <circle
        cx={hx}
        cy={hy}
        r={numbered ? R * 1.3 : 20}
        fill="none"
        className="stroke-ink"
        strokeWidth={1}
        strokeDasharray="3 3"
      />
      <circle cx={hx} cy={hy} r={numbered ? R * 0.4 : 6} className="fill-ink" />
      {!numbered && (
        <text
          x={hx + 24}
          y={hy + 34}
          className="fill-ink font-ui"
          fontSize={15}
          fontWeight={600}
        >
          The Bible&rsquo;s story
        </text>
      )}
      {!numbered && lines(top, false)}
      {!numbered && lines(bottom, true)}
      {events.map((e) =>
        numbered ? (
          <g key={e.id}>
            <path
              d={`M${e.x} ${e.y}L${badges[e.n - 1].x} ${badges[e.n - 1].y}`}
              className="stroke-ink"
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
            />
            <circle cx={e.x} cy={e.y} r={R * 0.2} className="fill-ink" />
            <circle
              cx={badges[e.n - 1].x}
              cy={badges[e.n - 1].y}
              r={R}
              className="fill-ink stroke-page"
              strokeWidth={R * 0.15}
            />
            <text
              x={badges[e.n - 1].x}
              y={badges[e.n - 1].y + R * 0.38}
              textAnchor="middle"
              className="fill-page font-ui tabular-nums"
              fontSize={R * 1.1}
              fontWeight={700}
            >
              {e.n}
            </text>
          </g>
        ) : (
          <circle
            key={e.id}
            data-dot={e.id}
            cx={e.x}
            cy={e.y}
            r={5}
            className="fill-ink stroke-page transition-[r]"
            strokeWidth={2}
          />
        ),
      )}
    </svg>
  );

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="type-headline-l">Elsewhere in the world, on a map</h1>
      <div className="mt-2 max-w-prose space-y-2 font-ui text-ink-muted">
        <p>
          The era&rsquo;s world events on one small world map. The Bible&rsquo;s
          lands get the ringed mark; each event is a dot, and a thin line runs
          from it to its card. Northern events hang above the map, southern ones
          below, each row west to east so the lines never cross. Hover a card to
          light its line.
        </p>
        <p>
          Narrower than a laptop, the lines get too cramped, so the dots carry
          numbers and the cards become a numbered list under the map. Same
          events as the era pages show today (up to 12, each with a picture).
        </p>
      </div>
      <nav className="mt-4 flex flex-wrap gap-2 font-ui text-sm">
        {SAMPLE.map((id) => (
          <Link
            key={id}
            href={`/design/world?era=${id}`}
            className={cn(
              "rounded-full border px-3 py-1",
              id === era
                ? "border-ink bg-ink text-page"
                : "border-rule text-ink hover:border-ink",
            )}
          >
            {ERAS.find((e) => e.id === id)?.label}
          </Link>
        ))}
      </nav>

      <section className="mt-8">
        <h2 className="type-headline-s">Elsewhere in the world</h2>

        {/* laptops and up: the infographic */}
        <div className="wb mt-4 hidden rounded-md border border-rule bg-surface-raised p-4 shadow-raised lg:block">
          <style>{hover}</style>
          <ol
            className="grid"
            style={{ gridTemplateColumns: `repeat(${top.length}, 1fr)` }}
          >
            {top.map((e) => card(e, false))}
          </ol>
          {map(false)}
          <ol
            className="grid"
            style={{ gridTemplateColumns: `repeat(${bottom.length}, 1fr)` }}
          >
            {bottom.map((e) => card(e, true))}
          </ol>
        </div>

        {/* phones and tablets: numbered map and list */}
        <div className="mt-4 lg:hidden">
          <div className="overflow-hidden rounded-md border border-rule bg-surface-raised">
            {map(true)}
          </div>
          <ol className="mt-4 space-y-3">
            {events.map((e) => (
              <li key={e.id} className="flex items-center gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-ink font-ui text-sm font-bold text-page tabular-nums">
                  {e.n}
                </span>
                <Thumb e={e} />
                <div className="min-w-0">
                  <p className="type-kicker text-ink tabular-nums">
                    {e.when} · {e.place}
                  </p>
                  <p className="font-read text-read--1 leading-snug font-medium text-ink">
                    {e.title}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </main>
  );
}

function Stub() {
  return <span aria-hidden className="block h-2" />;
}

function Thumb({ e }: { e: Ev }) {
  return (
    <span className="relative block size-14 shrink-0 overflow-hidden rounded-full border border-rule bg-surface-sunken">
      {e.image && (
        <Image
          src={e.image.src}
          alt={e.image.alt}
          fill
          sizes="56px"
          className="object-cover"
          style={
            e.image.focus
              ? {
                  objectPosition: `${e.image.focus[0] * 100}% ${e.image.focus[1] * 100}%`,
                }
              : undefined
          }
        />
      )}
    </span>
  );
}
