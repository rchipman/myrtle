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
 * Mock (Rob, 2026-12-12): an era's "Elsewhere in the world" as numbered
 * dots on a small world map, the Bible's lands ringed, and the events listed
 * below by number, on every screen. Pointing at a number opens its card and
 * marks its row; pointing at a row marks its number. (Tried first: leader
 * lines to cards round the map, too busy; bare dots with hover cards, nothing
 * to scan.) Dev only; nothing here is wired in.
 */

/** The window of the world: the Americas to Japan, Peru to Scotland. */
const WIN = { west: -130, east: 155, north: 60, south: -40 };
const W = 1200;
const S = W / (WIN.east - WIN.west);
const at = (lon: number, lat: number): [number, number] => [
  (lon - WIN.west) * S,
  (WIN.north - lat) * S,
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

type Marker = { evs: Ev[]; x: number; y: number };

/**
 * One marker per event, except where badges of radius r (map units) would
 * overlap: those merge into one marker at the middle of their true spots,
 * repeated until nothing overlaps (Rome's six events become one dot).
 */
function cluster(events: Ev[], r: number): Marker[] {
  const m: Marker[] = events.map((e) => ({ evs: [e], x: e.x, y: e.y }));
  for (;;) {
    let pair: [number, number] | null = null;
    for (let i = 0; i < m.length && !pair; i++)
      for (let j = i + 1; j < m.length && !pair; j++)
        if (Math.hypot(m[i].x - m[j].x, m[i].y - m[j].y) < r * 2.2)
          pair = [i, j];
    if (!pair) return m;
    const [i, j] = pair;
    const evs = [...m[i].evs, ...m[j].evs].sort((a, b) => a.n - b.n);
    m[i] = {
      evs,
      x: evs.reduce((t, e) => t + e.x, 0) / evs.length,
      y: evs.reduce((t, e) => t + e.y, 0) / evs.length,
    };
    m.splice(j, 1);
  }
}

/** "3 to 8" for a run, "3, 5 and 9" otherwise. */
function numbers(evs: Ev[]) {
  const ns = evs.map((e) => e.n);
  if (ns.every((n, k) => k === 0 || n === ns[k - 1] + 1))
    return `${ns[0]} to ${ns.at(-1)}`;
  return `${ns.slice(0, -1).join(", ")} and ${ns.at(-1)}`;
}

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

  // numbered west to east, the order the eye reads the map;
  const events: Ev[] = [...door.world]
    // events within 3° share a slot so their numbers run together (Rome)
    .sort(
      (a, b) => Math.round(a.lon / 3) - Math.round(b.lon / 3) || b.lat - a.lat,
    )
    .map((w, i) => {
      const [x, y] = at(w.lon, w.lat);
      return { ...w, n: i + 1, x, y };
    });
  const land = landPath();
  const [hx, hy] = at(...HOLY_LAND);

  // the map cut to the events (and the Bible's lands), at least 2:1
  const xs = [...events.map((e) => e.x), hx];
  const ys = [...events.map((e) => e.y), hy];
  const x0 = Math.max(0, Math.min(...xs) - 60);
  const x1 = Math.min(W, Math.max(...xs) + 60);
  const cw = x1 - x0;
  const ch = Math.max(cw / 2, Math.max(...ys) - Math.min(...ys) + 120);
  const y0 = Math.max(0, (Math.min(...ys) + Math.max(...ys)) / 2 - ch / 2);
  // badges are 24px across on a ~1000px map, 22px on a ~340px phone map
  const wide = cluster(events, (12 / 1000) * cw);
  const narrow = cluster(events, (11 / 340) * cw);

  // pointing at a number marks its row; pointing at a row marks its number
  const link = events
    .map(
      (e) =>
        `.wm:has([data-ev~="${e.id}"]:is(:hover,:focus-within)) [data-row="${e.id}"]{background:var(--color-surface-sunken)}` +
        `.wm:has([data-row="${e.id}"]:hover) [data-ev~="${e.id}"] .badge{scale:1.25}`,
    )
    .join("");

  const badge = ({ evs, x, y }: Marker, withCard: boolean) => {
    const left = ((x - x0) / cw) * 100;
    const top = ((y - y0) / ch) * 100;
    const [e] = evs;
    const many = evs.length > 1;
    return (
      <li
        key={e.id}
        data-ev={evs.map((v) => v.id).join(" ")}
        className="group absolute focus-within:z-20 hover:z-20"
        style={{ left: `${left}%`, top: `${top}%` }}
      >
        <a
          href={`#ev-${e.id}`}
          aria-label={
            many
              ? `${numbers(evs)}, ${evs.length} events near ${e.place.split(",").at(-1)!.trim()}`
              : `${e.n}. ${e.when}, ${e.place}: ${e.title}`
          }
          className="badge -mt-3 -ml-3 grid size-6 place-items-center rounded-full bg-ink font-ui text-xs font-bold text-page tabular-nums ring-2 ring-page transition-[scale] group-hover:scale-125 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink max-lg:-mt-[11px] max-lg:-ml-[11px] max-lg:size-[22px] max-lg:text-[0.6875rem]"
        >
          {many ? <span className="block size-2 rounded-full bg-page" /> : e.n}
        </a>
        {withCard && (
          <div
            className={cn(
              "pointer-events-none invisible absolute w-80 rounded-md border border-rule bg-surface-raised p-3 opacity-0 shadow-raised transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100",
              top < 50 ? "top-5" : "bottom-5",
              left < 22
                ? "-left-3"
                : left > 78
                  ? "-right-3"
                  : "left-0 -translate-x-1/2",
            )}
          >
            {many ? (
              <>
                <p className="type-kicker text-ink tabular-nums">
                  {numbers(evs)} &middot;{" "}
                  {
                    evs
                      .map((v) => v.place.split(",").at(-1)!.trim())
                      .sort((a, b) => a.length - b.length)[0]
                  }
                </p>
                <ol className="mt-2 space-y-2">
                  {evs.map((v) => (
                    <li key={v.id} className="flex items-center gap-2.5">
                      <span className="grid size-5 shrink-0 place-items-center rounded-full bg-ink font-ui text-[0.6875rem] font-bold text-page tabular-nums">
                        {v.n}
                      </span>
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
                </ol>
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
        )}
      </li>
    );
  };

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="type-headline-l">Elsewhere in the world, on a map</h1>
      <div className="mt-2 max-w-prose space-y-2 font-ui text-ink-muted">
        <p>
          One layout on every screen: the era&rsquo;s world events as numbered
          dots on a small world map, the Bible&rsquo;s lands ringed, and the
          events listed below by number. Where numbers would crowd they merge
          into one plain dot in the middle; opening it lists the events there,
          numbered.
        </p>
        <p>
          On a laptop, point at a number (or tab to it) and its card opens there
          while its row is marked below; point at a row and its number grows. On
          a phone, tapping a number jumps to its row.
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

      <section className="wm mt-8">
        <style>{link}</style>
        <h2 className="type-headline-s">Elsewhere in the world</h2>
        <div
          className="relative mt-4 rounded-md border border-rule bg-surface-raised"
          style={{ aspectRatio: `${cw} / ${ch}` }}
        >
          <svg
            viewBox={`${x0} ${y0} ${cw} ${ch}`}
            className="absolute inset-0 size-full overflow-hidden rounded-md"
            aria-hidden
          >
            <g className="stroke-rule" strokeWidth={0.6} strokeDasharray="2 5">
              {[-120, -90, -60, -30, 0, 30, 60, 90, 120, 150].map((lon) => (
                <path
                  key={lon}
                  d={`M${at(lon, 0)[0]} 0V${at(0, WIN.south)[1]}`}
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
              r={cw * 0.022}
              fill="none"
              className="stroke-ink"
              strokeWidth={1}
              strokeDasharray="3 3"
              vectorEffect="non-scaling-stroke"
            />
            <circle cx={hx} cy={hy} r={cw * 0.006} className="fill-ink" />
          </svg>
          <ul className="max-lg:hidden">{wide.map((m) => badge(m, true))}</ul>
          <ul className="lg:hidden">{narrow.map((m) => badge(m, false))}</ul>
        </div>
        <p className="mt-2 flex flex-wrap justify-between gap-2 type-ui-caption text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block size-3 rounded-full border border-dashed border-ink" />
            The Bible&rsquo;s story
          </span>
          <Link
            href={`/atlas?era=${era}&world=1`}
            className="text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
          >
            See them in the Atlas
          </Link>
        </p>
        <ol className="mt-4 grid grid-cols-1 gap-1 md:grid-cols-2 lg:grid-cols-3">
          {events.map((e) => (
            <li
              key={e.id}
              id={`ev-${e.id}`}
              data-row={e.id}
              className="flex scroll-mt-28 items-center gap-3 rounded-md p-2 transition-colors"
            >
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-ink font-ui text-xs font-bold text-page tabular-nums">
                {e.n}
              </span>
              <Thumb e={e} />
              <div className="min-w-0">
                <p className="type-kicker text-ink tabular-nums">{e.when}</p>
                <p className="font-read text-read--1 leading-snug font-medium text-balance text-ink">
                  {e.title}
                </p>
                <p className="truncate type-ui-caption text-ink-muted">
                  {e.place}
                </p>
              </div>
            </li>
          ))}
        </ol>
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
