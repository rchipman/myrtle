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
 * Mock (Rob, 2026-12-12): an era's "Elsewhere in the world" on a small
 * world map, a dot per event, its card on hover, focus or tap (the leader-line
 * infographic was too busy). A small world map, the Bible's lands marked, a dot for each
 * event, and a leader line from each dot to its card above or below the map.
 * Phones get the map with numbered dots and a numbered list. Dev only;
 * nothing here is wired in.
 */

/** The window of the world shown: the Americas to Japan, Peru to Scotland. */
const WIN = { west: -130, east: 155, north: 60, south: -40 };
const W = 1200;
const S = W / (WIN.east - WIN.west);
const MAP_H = (WIN.north - WIN.south) * S;
const GAP = 0;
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
  const land = landPath();
  const [hx, hy] = at(...HOLY_LAND);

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

  // laptops: a dot per place the reader can hover, tab to or tap; events
  // too close to point at apart (Rome, five times) share one dot, with a count
  const spots: { evs: Ev[]; x: number; y: number }[] = [];
  for (const e of events) {
    const g = spots.find((g) => Math.hypot(g.x - e.x, g.y - e.y) < 22);
    if (g) {
      g.evs.push(e);
      g.x = g.evs.reduce((t, v) => t + v.x, 0) / g.evs.length;
      g.y = g.evs.reduce((t, v) => t + v.y, 0) / g.evs.length;
    } else spots.push({ evs: [e], x: e.x, y: e.y });
  }

  const map = (numbered: boolean) => (
    <svg
      viewBox={numbered ? `${cx0} ${cy0} ${cw} ${ch}` : `0 0 ${W} ${H}`}
      aria-hidden={!numbered || undefined}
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
      {numbered &&
        events.map((e) => (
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
        ))}
    </svg>
  );

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="type-headline-l">Elsewhere in the world, on a map</h1>
      <div className="mt-2 max-w-prose space-y-2 font-ui text-ink-muted">
        <p>
          The era&rsquo;s world events as dots on a small world map, the
          Bible&rsquo;s lands ringed. Point at a dot, tab to it or tap it, and
          its card opens beside it. Dots at one spot fan out so each can be
          reached. A link opens the same events on the Atlas&rsquo;s live map.
        </p>
        <p>
          On phones the dots carry numbers and the cards are a numbered list
          under the map. Same events as the era pages show today (up to 12, each
          with a picture). Server-drawn: no map library, no tiles.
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

        {/* laptops and up: the map, a dot per event, its card on hover, focus or tap */}
        <div className="mt-4 hidden lg:block">
          <div className="relative rounded-md border border-rule bg-surface-raised">
            {map(false)}
            <ul>
              {spots.map(({ evs, x, y }) => {
                const left = (x / W) * 100;
                const top = (y / H) * 100;
                const [e] = evs;
                const many = evs.length > 1;
                return (
                  <li
                    key={e.id}
                    className="group absolute focus-within:z-20 hover:z-20"
                    style={{ left: `${left}%`, top: `${top}%` }}
                  >
                    <button
                      type="button"
                      aria-label={evs
                        .map((v) => `${v.when}, ${v.place}: ${v.title}`)
                        .join(". ")}
                      className="-mt-3 -ml-3 grid size-6 cursor-pointer place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-ink"
                    >
                      {many ? (
                        <span className="grid size-5 place-items-center rounded-full bg-ink font-ui text-[0.6875rem] font-bold text-page tabular-nums ring-2 ring-page transition-transform group-focus-within:scale-125 group-hover:scale-125">
                          {evs.length}
                        </span>
                      ) : (
                        <span className="block size-2.5 rounded-full bg-ink ring-2 ring-page transition-transform group-focus-within:scale-150 group-hover:scale-150" />
                      )}
                    </button>
                    <div
                      className={cn(
                        "pointer-events-none invisible absolute w-80 rounded-md border border-rule bg-surface-raised p-3 opacity-0 shadow-raised transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100",
                        top < 45 ? "top-4" : "bottom-4",
                        left < 20
                          ? "-left-4"
                          : left > 80
                            ? "-right-4"
                            : "left-0 -translate-x-1/2",
                      )}
                    >
                      {many ? (
                        <>
                          <p className="type-kicker text-ink">
                            {evs.length} events near{" "}
                            {
                              evs
                                .map((v) => v.place.split(",").at(-1)!.trim())
                                .sort((a, b) => a.length - b.length)[0]
                            }
                          </p>
                          <ul className="mt-2 space-y-2">
                            {evs.map((v) => (
                              <li
                                key={v.id}
                                className="flex items-center gap-3"
                              >
                                <Thumb e={v} small />
                                <div className="min-w-0">
                                  <p className="type-kicker text-ink-muted tabular-nums">
                                    {v.when}
                                  </p>
                                  <p className="font-read text-read--1 leading-snug font-medium text-ink">
                                    {v.title}
                                  </p>
                                </div>
                              </li>
                            ))}
                          </ul>
                        </>
                      ) : (
                        <>
                          <div className="flex items-start gap-3">
                            <Thumb e={e} />
                            <div className="min-w-0">
                              <p className="type-kicker text-ink tabular-nums">
                                {e.when}
                              </p>
                              <p className="mt-0.5 font-read text-read--1 leading-snug font-medium text-balance text-ink">
                                {e.title}
                              </p>
                              <p className="mt-0.5 type-ui-caption text-ink-muted">
                                {e.place}
                              </p>
                            </div>
                          </div>
                          <p className="mt-2 line-clamp-4 font-read text-read--1 leading-snug text-pretty text-ink-muted">
                            {e.text}
                          </p>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
          <p className="mt-2 flex justify-between type-ui-caption text-ink-muted">
            <span>
              {events.length} events from the same years. Point at a dot, tab to
              it or tap it to read it.
            </span>
            <Link
              href={`/atlas?era=${era}&world=1`}
              className="text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
            >
              See them in the Atlas
            </Link>
          </p>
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

function Thumb({ e, small }: { e: Ev; small?: boolean }) {
  return (
    <span
      className={cn(
        "relative block shrink-0",
        small ? "size-10" : "size-14",
        "overflow-hidden rounded-full border border-rule bg-surface-sunken",
      )}
    >
      {e.image && (
        <Image
          src={e.image.src}
          alt={e.image.alt}
          fill
          sizes={small ? "40px" : "56px"}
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
