import Image from "next/image";
import Link from "@/components/myrtle/link";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ArtSwap } from "@/components/myrtle/art-swap";
import { cn } from "@/lib/cn";
import type { ElsewhereEvent } from "@/lib/content/elsewhere";
import { PANEL_RAISED, PANEL_FLOATING } from "@/lib/ui";

/**
 * "Elsewhere in the world" (Rob, 2026-12-12): the events as numbered dots on
 * a small world map, the Bible's lands ringed, and listed below by number,
 * on every screen. Numbers that would overlap merge into one plain dot whose
 * card lists them. On a laptop, pointing at a number opens its card and marks
 * its row; pointing at a row grows its number. On a phone a tap jumps to the
 * row. Drawn on the server from Natural Earth's land (public domain); no map
 * engine. Approved from the world mock (2026-12-12); its specimen is on
 * /tfl/design-system, Atlas, Elsewhere in the world.
 */

/** The window of the world: the Americas to Japan, Peru to Scotland. */
const WIN = { west: -130, east: 155, north: 60, south: -40 };
const W = 1200;
const S = W / (WIN.east - WIN.west);
const at = (lon: number, lat: number): [number, number] => [
  (lon - WIN.west) * S,
  (WIN.north - lat) * S,
];
/** Where the Bible's story happens, ringed on every map. */
const HOLY_LAND: [number, number] = [35.2, 31.8];

let LAND: string | undefined;
function landPath() {
  if (LAND) return LAND;
  const { land } = JSON.parse(
    readFileSync(
      join(process.cwd(), "data/third-party/natural-earth/world-land.json"),
      "utf8",
    ),
  ) as { land: [number, number][][] };
  return (LAND = land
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
    .join(""));
}

type Ev = ElsewhereEvent & { n: number; x: number; y: number };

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

/** Where an event happened; for a power, what it was. */
const where = (e: ElsewhereEvent) => (e.power ? "Kingdom or empire" : e.place);

export function ElsewhereMap({
  events: given,
  atlasHref,
}: {
  events: ElsewhereEvent[];
  /** The Atlas's world layer for these years. */
  atlasHref: string;
}) {
  // numbered west to east, the order the eye reads the map; events within
  // 3° share a slot so their numbers run together
  const events: Ev[] = [...given]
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
        `.elsewhere:has([data-ev~="${e.id}"]:is(:hover,:focus-within)) [data-row="${e.id}"]{background:var(--color-surface-sunken)}` +
        `.elsewhere:has([data-row="${e.id}"]:hover) [data-ev~="${e.id}"] .badge{scale:1.25}`,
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
              : `${e.n}. ${e.when}, ${where(e)}: ${e.title}`
          }
          className="badge -mt-3 -ml-3 grid size-6 place-items-center rounded-full bg-ink font-ui text-xs font-bold text-page tabular-nums ring-2 ring-page transition-[scale] group-hover:scale-125 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink max-lg:-mt-[11px] max-lg:-ml-[11px] max-lg:size-[22px] max-lg:text-[0.6875rem]"
        >
          {many ? <span className="block size-2 rounded-full bg-page" /> : e.n}
        </a>
        {withCard && (
          <div
            className={cn(
              cn(
                PANEL_FLOATING,
                "pointer-events-none invisible absolute w-80 group-focus-within:pointer-events-auto group-hover:pointer-events-auto p-3 opacity-0 transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100",
              ),
              top < 50 ? "top-3" : "bottom-3",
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
                        <ReadMore e={v} />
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
                      {where(e)}
                    </p>
                    <PartOf e={e} />
                  </div>
                </div>
                <p className="mt-2 line-clamp-4 font-read text-read--1 leading-snug text-pretty text-ink-muted">
                  {e.text}
                </p>
                <ReadMore e={e} />
              </>
            )}
          </div>
        )}
      </li>
    );
  };

  return (
    <div className="elsewhere">
      <style>{link}</style>
      <div
        className={cn(PANEL_RAISED, "relative mt-4")}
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
        <Link href={atlasHref} className="text-ink link-underline">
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
                {where(e)}
              </p>
              <PartOf e={e} />
              <ReadMore e={e} />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** The power an event belongs to, linked to its sheet. */
function PartOf({ e }: { e: ElsewhereEvent }) {
  return e.partOf ? (
    <p className="type-ui-caption text-ink-muted">
      Part of:{" "}
      <Link
        href={e.partOf.href}
        className="pointer-events-auto text-ink underline decoration-gilt underline-offset-4 hover:decoration-ink"
      >
        {e.partOf.name}
      </Link>
    </p>
  ) : null;
}

function ReadMore({ e }: { e: ElsewhereEvent }) {
  return e.href ? (
    <Link
      href={e.href}
      className="pointer-events-auto mt-1 inline-block type-ui-caption text-ink link-underline"
    >
      Read more
    </Link>
  ) : null;
}

/** An event's round picture (its swap when the reader asks). */
export function Thumb({
  e,
  small,
  large,
}: {
  e: Pick<ElsewhereEvent, "image">;
  small?: boolean;
  /** The head of its own sheet, the size of a sheet's portrait. */
  large?: boolean;
}) {
  return (
    <span
      className={cn(
        "relative block shrink-0 overflow-hidden rounded-full border border-rule bg-surface-sunken",
        large ? "size-28" : small ? "size-10" : "size-14",
      )}
    >
      {e.image && (
        <ArtSwap img={e.image}>
          {(pic, paired) => {
            const [fx, fy] = pic.focus ?? [0.5, 0.5];
            return (
              <Image
                src={pic.src}
                alt=""
                fill
                sizes={large ? "112px" : small ? "40px" : "56px"}
                loading={paired ? "lazy" : undefined}
                style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }}
                className="object-cover"
              />
            );
          }}
        </ArtSwap>
      )}
    </span>
  );
}
