import Link from "@/components/myrtle/link";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { CountOpen } from "@/components/progress/count-open";
import { ReadingSurface } from "@/components/myrtle/reading-surface";
import { DraftBadge } from "@/components/myrtle/draft-badge";
import { CertaintyBadge } from "@/components/myrtle/certainty-badge";
import { Cited } from "@/components/myrtle/footnote";
import {
  OutsidePicture,
  PictureCredit,
} from "@/components/myrtle/outside-picture";
import { PictureLightbox } from "@/components/myrtle/picture-lightbox";
import { Portrait } from "@/components/myrtle/portrait";
import { SourcesList } from "@/components/myrtle/sources-list";
import {
  SheetAtlas,
  type SheetAtlasPlace,
} from "@/components/myrtle/sheet-atlas";
import { MapPin } from "lucide-react";
import type { ReactNode } from "react";
import { SheetRail, type RailGroup } from "@/components/myrtle/sheet-rail";
import { todayLinks } from "@/lib/today-links";
import { Thumb } from "@/components/world/elsewhere-map";
import { getPortrait } from "@/lib/art";
import { glossaryKey } from "@/lib/glossary";
import { BOOK_BY_OSIS } from "@/lib/bible/books";
import { formatYears } from "@/lib/world-events";
import { citedIds, numberNotes } from "@/lib/content/footnotes";
import { erasDuring } from "@/lib/content/era-door";
import { elsewhere, powerEvents } from "@/lib/content/elsewhere";
import { ERAS, ERA_YEARS } from "@/lib/story";
import { eventSheetByKey } from "@/lib/content/event-sheet";
import type { WorldEvent } from "@/lib/content/schema";
import { atlasPowerLinks } from "@/lib/content/power-links";
import { isVisible } from "@/lib/content/load";
import { getContent, sourcesById } from "@/lib/content/site-content";
import { PANEL_HEADING, PANEL_RAISED } from "@/lib/ui";
import { cn } from "@/lib/cn";
import { EventMark } from "@/components/myrtle/event-type-icon";
import { EVENT_TYPE_LABEL } from "@/lib/event-types";

/**
 * A world event's one sheet (elsewhere-sheets, mock A, 2026-12-16): the
 * "Read more" behind an event on an era's "Elsewhere in the world", built from
 * the Kingdom or empire sheet's own pieces so the two read as one family.
 * The five Ws lead in one row (what, when with how sure, where, who, why),
 * then In short, why it matters, the map where the place is known, the
 * telling, the date, the power's other events and the sources (Rob's
 * changes of 2026-12-16). /glossary/event-<id>.
 */

const HEADING = `mb-3 ${PANEL_HEADING}`;

/** How many of its power's other events the sheet lists. */
const NEAREST = 6;

/** In page order, so footnotes number reading down. */
const SECTIONS = [
  { key: "short", title: "In short" },
  { key: "matters", title: "Why it matters for the Bible's story" },
  { key: "happened", title: "What happened" },
  { key: "when", title: "When, and how sure" },
] as const;

/** How far round an event the map names places, in degrees. */
const AROUND = 8;
/** How far another event's site may be when the sheet doesn't name it. */
const SITES_AROUND = 5;
/** How near in time their events are, in years. */
const AROUND_YEARS = 200;
/** How many places, the nearest first. */
const CITIES = 8;
/** A place's short name: "Hattusa" for "Hattusa, near Boğazkale, Turkey". */
const short = (place: string) => place.split(",")[0].trim();

/** Whether the text names a place, as a whole word ("On" and "Ai" too short to tell). */
const names = (text: string, name: string) =>
  name.length >= 4 &&
  new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(text);

/**
 * The places around an event named as they were then (design review
 * 12-16: Galatia and Bithynia are Roman names on a 1300 BC map), the Bible's
 * own first (event-maps-phone: the Hittite treaty's map named Croton and
 * Uluburun but not Kadesh). In order: the places the sheet itself names,
 * then the Bible's places of the event's side of Christ (an Old Testament
 * place for a date BC, a New Testament one for AD), then the sites of the
 * world's other events within two hundred years; nearest first in each.
 */
function placesAround(
  id: string,
  year: number,
  lat: number,
  lon: number,
  text: string,
): SheetAtlasPlace[] {
  const near = (p: { lat: number; lon: number }) =>
    Math.abs(p.lat - lat) < AROUND && Math.abs(p.lon - lon) < AROUND;
  const testament = year < 0 ? "OT" : "NT";
  const events = getContent().worldEvents?.list ?? [];
  // a power is drawn as its borders and named in the key, never as a pin
  const powers = new Set(events.map((e) => e.power));
  const bible = getContent()
    .entities.filter(isVisible)
    .flatMap((x) =>
      x.kind === "place" &&
      !powers.has(x.id) &&
      x.sheet?.type !== "power" &&
      x.location &&
      x.location.confidence !== "uncertain" &&
      near(x.location) &&
      (x.tags?.passages ?? []).some(
        (ref) => BOOK_BY_OSIS.get(ref.split(" ")[0])?.testament === testament,
      )
        ? [
            {
              name: x.name,
              lat: x.location.lat,
              lon: x.location.lon,
              href: `/glossary/${glossaryKey("place", x.id)}`,
              rank: 1,
            },
          ]
        : [],
    );
  const sites = events
    .filter(
      (e) =>
        e.id !== id &&
        isVisible(e) &&
        e.location.confidence === "certain" &&
        Math.abs(e.year.from - year) <= AROUND_YEARS &&
        near(e.location),
    )
    .map((e) => ({
      name: short(e.location.place),
      lat: e.location.lat,
      lon: e.location.lon,
      href: undefined as string | undefined,
      rank: 2,
    }));
  const seen = new Set<string>();
  const kept: { lat: number; lon: number }[] = [];
  return (
    [...bible, ...sites]
      .map((p) => ({
        ...p,
        d: Math.hypot(p.lat - lat, p.lon - lon),
        rank: names(text, p.name) ? 0 : p.rank,
      }))
      // another event's site the sheet doesn't name only when close, so the
      // frame isn't spent on far coasts (Marathon's on Cyrene and Egypt)
      .filter((p) => p.rank < 2 || p.d < SITES_AROUND)
      .sort((a, b) => a.rank - b.rank || a.d - b.d)
      .filter((p) => {
        // one pin per site (Athens and the Acropolis share one), by name or
        // by spot, and none on top of the event's own
        const onTop = (q: { lat: number; lon: number }) =>
          Math.hypot(q.lat - p.lat, q.lon - p.lon) < 0.2;
        if (seen.has(p.name) || p.d < 0.2 || kept.some(onTop)) return false;
        seen.add(p.name);
        kept.push(p);
        return true;
      })
      .slice(0, CITIES)
      .map(({ name, lat, lon, href }) => ({ name, lat, lon, href }))
  );
}

/**
 * The narrowest hero that still heads a sheet: it runs up to 48rem across,
 * so anything less is blown up past soft. Under it the medallion stays.
 */
const MIN_HERO = 1000;

/**
 * The event's picture heading its sheet (Rob 2026-12-16: "lets move the big
 * image to the top instead of a medallion, medallion looks weak on phones";
 * event sheets only, person and place sheets keep their medallions). Outside
 * media, so rounded and credited, as the path step's lead picture. Always a
 * full-width 16:9 crop, centred on the hero's checked focus so the subject
 * stays in (round 3: "the full width image with a giant vertical image looks
 * awful ... i think crop is safest"). A picture too small for the band, one
 * no crop can keep the subject of (hero.fits false), or none, leaves the
 * round medallion above the title instead (null here).
 */
function eventHero(event: WorldEvent): ReactNode {
  const { image, hero } = event;
  // a hero made from a picture since replaced would wear the new one's credit
  if (
    !image ||
    hero?.from !== image.sourceUrl ||
    hero.width < MIN_HERO ||
    hero.fits === false ||
    // a guessed crop waits for its look on the contact sheet
    !hero.checked
  )
    return null;
  return (
    <OutsidePicture
      img={{ ...image, src: hero.src, focus: hero.focus }}
      aspect="aspect-[16/9]"
      preload
      sizes="(min-width: 48rem) 48rem, 100vw"
    />
  );
}

/**
 * The round medallion heading a sheet whose picture can't fill the band,
 * still outside media: it expands to the whole picture (the hero's larger
 * copy when there is one) and is credited under the header.
 */
function Medallion({ event }: { event: WorldEvent }) {
  const { image, hero } = event;
  return (
    <span className="relative block w-fit">
      <Thumb e={event} large />
      {image && (
        <PictureLightbox
          img={
            hero?.from === image.sourceUrl ? { ...image, src: hero.src } : image
          }
          className="top-0 right-0 size-8"
        />
      )}
    </span>
  );
}

export function EventSheetPage({ sheetKey }: { sheetKey: string }) {
  const found = eventSheetByKey(sheetKey);
  if (!found) return null;
  const { sheet, event } = found;
  const hero = eventHero(event);
  const people = getContent().entities.filter(isVisible);
  const power = event.power
    ? people.find((x) => x.kind === "place" && x.id === event.power)
    : undefined;
  const powerHref = power ? `/glossary/${glossaryKey("place", power.id)}` : "";
  const named = sheet.people.flatMap((id) => {
    const p = people.find((x) => x.kind === "person" && x.id === id);
    return p ? [p] : [];
  });
  const when = formatYears(event.year.from, event.year.to, event.about);
  const during = erasDuring(event.year);
  const story = during[0];
  const shownOn = ERAS.filter(({ id }) => {
    const years = ERA_YEARS[id];
    return years && elsewhere(years).some((x) => x.id === event.id);
  });
  // the power's events nearest in time, oldest first (a long-lived power
  // like the Greek cities has forty)
  const others = event.power
    ? powerEvents(event.power)
        .filter((x) => x.id !== event.id)
        .sort(
          (a, b) =>
            Math.abs(a.from - event.year.from) -
            Math.abs(b.from - event.year.from),
        )
        .slice(0, NEAREST)
        .sort((a, b) => a.from - b.from)
    : [];
  const spot = event.location;
  const atlas = `/atlas?event=${event.id}`;

  // footnotes numbered where first cited, reading down the page
  const cited = SECTIONS.flatMap(({ key }) =>
    sheet.sections[key].flatMap(citedIds),
  );
  const known = new Map(sourcesById(cited).map((s) => [s.id, s]));
  const notes = numberNotes(cited, (id) => known.get(id));
  const sources = sourcesById(Object.keys(notes));
  const paras = (key: (typeof SECTIONS)[number]["key"]) => (
    <div className="prose-myrtle">
      {sheet.sections[key].map((p, i) => (
        <p key={i}>
          <Cited text={p} notes={notes} />
        </p>
      ))}
    </div>
  );

  // the five Ws, each said once (Rob 2026-12-16: "improve the top 5Ws
  // piece"): no line under the title repeats them
  const ws: { label: string; value: ReactNode; extra?: ReactNode }[] = [
    { label: "What", value: sheet.what },
    {
      label: "When",
      value: when,
      extra: <CertaintyBadge level={event.year.certainty} compact />,
    },
    {
      label: "Where",
      value: (
        <span className="inline-flex items-start gap-1">
          {spot.confidence === "certain" && (
            <MapPin aria-hidden className="mt-1 size-3.5 shrink-0" />
          )}
          {spot.place}
        </span>
      ),
    },
    {
      label: "Who",
      value: power ? (
        <span className="inline-flex items-start gap-2">
          <Portrait
            id={getPortrait(power.portrait) ? power.portrait! : ""}
            alt=""
            kind="place"
            size={24}
          />
          {sheet.who}
        </span>
      ) : (
        sheet.who
      ),
    },
    {
      label: "Why",
      value: sheet.why,
      extra: story?.href && (
        <Link href={story.href} className="type-ui-caption link-underline">
          {story.label} era
        </Link>
      ),
    },
  ];
  // the map only where the place is known (Rob 2026-12-16: "only if we
  // know where it was should we show the map"), framed wide enough to name
  // the Bible's places around it
  const located = spot.confidence === "certain";
  const cities = located
    ? placesAround(
        event.id,
        event.year.from,
        spot.lat,
        spot.lon,
        [
          sheet.what,
          sheet.where,
          sheet.who,
          sheet.why,
          ...SECTIONS.flatMap(({ key }) => sheet.sections[key]),
        ].join("\n"),
      )
    : [];

  const toc = [
    { id: "short", title: "In short" },
    { id: "s-matters", title: "Why it matters" },
    { id: "where", title: "Where" },
    { id: "s-happened", title: "What happened" },
    { id: "s-when", title: "When, and how sure" },
    ...(others.length > 0 && power
      ? [{ id: "its-events", title: `More from ${power.name}` }]
      : []),
    ...(sources.length > 0 ? [{ id: "sources", title: "Sources" }] : []),
  ];
  const related: RailGroup[] = [
    ...(power
      ? [
          {
            title: "Part of",
            items: [
              {
                href: powerHref,
                name: power.name,
                face: (
                  <Portrait
                    id={getPortrait(power.portrait) ? power.portrait! : ""}
                    alt=""
                    kind="place"
                    size={28}
                  />
                ),
              },
            ],
          },
        ]
      : []),
    ...(named.length > 0
      ? [
          {
            title: "People",
            items: named.map((p) => ({
              href: `/glossary/${glossaryKey(p.kind, p.id)}`,
              name: p.name,
              face: (
                <Portrait
                  id={getPortrait(p.portrait) ? p.portrait! : ""}
                  alt=""
                  kind={p.kind}
                  size={28}
                />
              ),
            })),
          },
        ]
      : []),
    // the era pages whose Elsewhere in the world lists this event
    ...(shownOn.length > 0
      ? [
          {
            title: "Shown on",
            items: shownOn.map((e) => ({
              href: `/eras/${e.id}`,
              name: e.label,
              face: <Thumb e={event} small />,
            })),
          },
        ]
      : []),
  ];

  return (
    <div className="pb-16">
      <CountOpen kind="glossary" id={sheetKey} />
      <Breadcrumb
        items={[
          { label: "Glossary", href: "/glossary" },
          ...(power ? [{ label: power.name, href: powerHref }] : []),
          { label: event.title },
        ]}
      />

      <div className="mt-6 xl:grid xl:grid-cols-[minmax(0,48rem)_14rem] xl:gap-16">
        <article className="min-w-0 max-w-3xl">
          <ReadingSurface>
            {/* where no crop fits, the medallion sits above the title as
                the hero does, never beside it (Rob, 12-17) */}
            <header>
              {hero ?? <Medallion event={event} />}
              <div className={hero ? "mt-6" : "mt-4"}>
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 type-ui-caption text-ink-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <EventMark
                      type={event.type}
                      bible={event.bible}
                      size="xs"
                    />
                    World event · {EVENT_TYPE_LABEL[event.type]}
                  </span>
                  {(sheet.status === "draft" || event.status === "draft") && (
                    <DraftBadge />
                  )}
                </p>
                <h1 className="mt-2 font-read text-read-3 leading-read-tight font-medium text-balance">
                  {event.title}
                </h1>
              </div>
            </header>
            {!hero && event.image && (
              <p className="mt-3 type-ui-caption text-ink-muted">
                <PictureCredit img={event.image} />
              </p>
            )}

            {/* one row of five on a wide screen; a list of label and answer
                on a phone */}
            <dl
              className={cn(
                PANEL_RAISED,
                "mt-6 grid grid-cols-1 divide-y divide-rule md:grid-cols-5 md:divide-x md:divide-y-0",
              )}
            >
              {ws.map((w) => (
                <div
                  key={w.label}
                  className="grid grid-cols-[4rem_minmax(0,1fr)] gap-x-3 px-4 py-3 md:block md:px-3"
                >
                  <dt className="type-ui-label-s text-ink-muted">{w.label}</dt>
                  <dd className="font-read text-read--1 leading-snug font-medium text-pretty text-ink tabular-nums md:mt-1">
                    {w.value}
                    {w.extra && <span className="mt-1.5 block">{w.extra}</span>}
                  </dd>
                </div>
              ))}
            </dl>

            <section aria-labelledby="short" className="mt-8">
              <h2 id="short" className={HEADING}>
                In short
              </h2>
              {paras("short")}
            </section>

            <section aria-labelledby="s-matters" className="mt-8">
              <h2 id="s-matters" className={HEADING}>
                Why it matters for the Bible&apos;s story
              </h2>
              {paras("matters")}
            </section>

            <section aria-labelledby="where" className="mt-8">
              <h2 id="where" className={`${HEADING} scroll-mt-24`}>
                Where
              </h2>
              <p className="mb-3 font-sans text-sm text-ink-muted">
                {sheet.where}
              </p>
              {located && (
                <SheetAtlas
                  here={{
                    name: short(spot.place),
                    lat: spot.lat,
                    lon: spot.lon,
                  }}
                  near={cities}
                  fit
                  tall
                  eras={during.map((x) => ({
                    era: x.id,
                    label: x.label,
                    text: x.span,
                  }))}
                  eraColumn={during.length > 1}
                  powers={atlasPowerLinks()}
                  atlasHref={atlas}
                  today={todayLinks(spot.lat, spot.lon)}
                />
              )}
            </section>

            <section aria-labelledby="s-happened" className="mt-8">
              <h2 id="s-happened" className={HEADING}>
                What happened
              </h2>
              {paras("happened")}
              {sheet.figure && (
                <OutsidePicture
                  img={sheet.figure}
                  sizes="(min-width: 768px) 21rem, 100vw"
                  aspect="aspect-[4/3]"
                  className="mt-6 sm:max-w-sm"
                />
              )}
            </section>

            <section aria-labelledby="s-when" className="mt-8">
              <h2 id="s-when" className={HEADING}>
                When, and how sure
              </h2>
              {paras("when")}
            </section>

            {others.length > 0 && power && (
              <section aria-labelledby="its-events" className="mt-8">
                <h2 id="its-events" className={HEADING}>
                  More from {power.name}
                </h2>
                <ol className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2">
                  {others.map((v) => (
                    <li key={v.id} className="flex items-start gap-3">
                      <EventMark
                        type={v.type}
                        bible={v.bible}
                        size="md"
                        label={EVENT_TYPE_LABEL[v.type]}
                        className="mt-1.5"
                      />
                      <Thumb e={v} small />
                      <div className="min-w-0">
                        <p className="type-kicker text-ink-muted tabular-nums">
                          {v.when}
                        </p>
                        <p className="font-read text-read--1 leading-snug font-medium text-ink">
                          {v.title}
                        </p>
                        {v.href && (
                          <Link
                            href={v.href}
                            className="mt-1 inline-block type-ui-caption text-ink link-underline"
                          >
                            Read more
                          </Link>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </ReadingSurface>

          {related.length > 0 && (
            <section aria-labelledby="connected" className="mt-10 xl:hidden">
              <h2 id="connected" className={HEADING}>
                Connected
              </h2>
              <div className="space-y-4">
                {related.map((g) => (
                  <div key={g.title}>
                    <h3 className="mb-2 font-sans text-sm font-medium text-ink-muted">
                      {g.title}
                    </h3>
                    <ul className="flex flex-wrap gap-2 font-sans text-sm">
                      {g.items.map((x) => (
                        <li key={x.href}>
                          <Link
                            href={x.href}
                            className="inline-flex items-center gap-2 rounded-full border border-rule bg-surface-raised py-1 pr-3.5 pl-1 text-ink transition-colors hover:border-rule-strong hover:bg-surface-sunken"
                          >
                            {x.face}
                            {x.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          )}

          {sources.length > 0 && (
            <section
              id="sources"
              className="mt-10 scroll-mt-24 border-t border-rule pt-4"
            >
              <SourcesList sources={sources} numbered />
            </section>
          )}
        </article>
        <aside className="hidden xl:block">
          <SheetRail toc={toc} related={related} />
        </aside>
      </div>
    </div>
  );
}
