import Link from "@/components/myrtle/link";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { CountOpen } from "@/components/progress/count-open";
import { ReadingSurface } from "@/components/myrtle/reading-surface";
import { DraftBadge } from "@/components/myrtle/draft-badge";
import { CertaintyBadge } from "@/components/myrtle/certainty-badge";
import { Cited } from "@/components/myrtle/footnote";
import { OutsidePicture } from "@/components/myrtle/outside-picture";
import { Portrait } from "@/components/myrtle/portrait";
import { SourcesList } from "@/components/myrtle/sources-list";
import { SheetAtlas } from "@/components/myrtle/sheet-atlas";
import { SheetRail, type RailGroup } from "@/components/myrtle/sheet-rail";
import { todayLinks } from "@/components/myrtle/mention-entry";
import { Thumb } from "@/components/world/elsewhere-map";
import { getPortrait } from "@/lib/art";
import { glossaryKey } from "@/lib/glossary";
import { formatYears } from "@/lib/world-events";
import { citedIds, numberNotes } from "@/lib/content/footnotes";
import { erasDuring } from "@/lib/content/era-door";
import { elsewhere, powerEvents } from "@/lib/content/elsewhere";
import { ERAS, ERA_YEARS } from "@/lib/story";
import { eventSheetByKey } from "@/lib/content/event-sheet";
import { atlasPowerLinks } from "@/lib/content/power-links";
import { isVisible } from "@/lib/content/load";
import { getContent, sourcesById } from "@/lib/content/site-content";
import { PANEL_HEADING, PANEL_RAISED } from "@/lib/ui";
import { cn } from "@/lib/cn";

/**
 * A world event's one sheet (elsewhere-sheets, mock A, 2026-12-16): the
 * "Read more" behind an event on an era's "Elsewhere in the world", built from
 * the Kingdom or empire sheet's own pieces so the two read as one family.
 * When, where, who and its place in the Bible's story lead, in the sheet's
 * cards, the date with how sure it is; then the telling, the map, the power's
 * other events, why it matters, and the sources. /glossary/event-<id>.
 */

const HEADING = `mb-3 ${PANEL_HEADING}`;
const LINK = "font-medium text-ink link-underline";

/** How many of its power's other events the sheet lists. */
const NEAREST = 6;

const SECTIONS = [
  { key: "short", title: "In short" },
  { key: "happened", title: "What happened" },
  { key: "when", title: "When, and how sure" },
  { key: "matters", title: "Why it matters for the Bible's story" },
] as const;

export function EventSheetPage({ sheetKey }: { sheetKey: string }) {
  const found = eventSheetByKey(sheetKey);
  if (!found) return null;
  const { sheet, event } = found;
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

  const cards = [
    {
      label: "When",
      value: when,
      badge: <CertaintyBadge level={event.year.certainty} compact />,
    },
    { label: "Where", value: spot.place, note: sheet.where },
    { label: "Who", value: sheet.who },
    ...(story
      ? [
          {
            label: "In the Bible's story",
            value: story.label,
            href: story.href,
            note: story.dek,
          },
        ]
      : []),
  ];

  const toc = [
    { id: "short", title: "In short" },
    { id: "s-happened", title: "What happened" },
    { id: "s-when", title: "When, and how sure" },
    { id: "where", title: "Where" },
    ...(others.length > 0 && power
      ? [{ id: "its-events", title: `More from ${power.name}` }]
      : []),
    { id: "s-matters", title: "Why it matters" },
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
            <header className="flex items-start gap-5">
              <Thumb e={event} large />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 type-ui-caption text-ink-muted">
                  <span>World event</span>
                  {(sheet.status === "draft" || event.status === "draft") && (
                    <DraftBadge />
                  )}
                </p>
                <h1 className="mt-2 font-read text-read-3 leading-read-tight font-medium text-balance">
                  {event.title}
                </h1>
                <p className="mt-2 font-sans text-sm text-ink-muted tabular-nums">
                  {when} · {spot.place}
                  {power && (
                    <>
                      {" · Part of "}
                      <Link href={powerHref} className={LINK}>
                        {power.name}
                      </Link>
                    </>
                  )}
                </p>
              </div>
            </header>

            <dl className="mt-6 grid grid-cols-2 gap-3">
              {cards.map((c) => (
                <div
                  key={c.label}
                  className={cn(PANEL_RAISED, "flex flex-col px-3 py-2.5")}
                >
                  <dt className="mt-1 flex flex-wrap items-center gap-2 font-sans text-xs leading-snug text-ink-muted">
                    {c.label}
                    {"badge" in c && c.badge}
                  </dt>
                  <dd className="order-first font-read text-read-1 leading-snug font-medium text-balance text-ink tabular-nums">
                    {"href" in c && c.href ? (
                      <Link href={c.href} className={LINK}>
                        {c.value}
                      </Link>
                    ) : (
                      c.value
                    )}
                  </dd>
                  {"note" in c && c.note && (
                    <dd className="mt-1 font-sans text-xs leading-snug text-ink-muted">
                      {c.note}
                    </dd>
                  )}
                </div>
              ))}
            </dl>

            <section aria-labelledby="short" className="mt-8">
              <h2 id="short" className={HEADING}>
                In short
              </h2>
              {paras("short")}
            </section>

            <section aria-labelledby="s-happened" className="mt-8">
              <h2 id="s-happened" className={HEADING}>
                What happened
              </h2>
              {paras("happened")}
              {(sheet.figure ?? event.image) && (
                <OutsidePicture
                  img={(sheet.figure ?? event.image)!}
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

            <section aria-labelledby="where" className="mt-8">
              <h2 id="where" className={`${HEADING} scroll-mt-24`}>
                Where
              </h2>
              <SheetAtlas
                here={{ name: spot.place, lat: spot.lat, lon: spot.lon }}
                near={others.map((x) => ({
                  name: x.title,
                  lat: x.lat,
                  lon: x.lon,
                  href: x.href,
                }))}
                eras={during.map((x) => ({
                  era: x.id,
                  label: x.label,
                  text: x.span,
                }))}
                powers={atlasPowerLinks()}
                atlasHref={atlas}
                today={
                  spot.confidence === "certain"
                    ? todayLinks(spot.lat, spot.lon)
                    : []
                }
              />
            </section>

            {others.length > 0 && power && (
              <section aria-labelledby="its-events" className="mt-8">
                <h2 id="its-events" className={HEADING}>
                  More from {power.name}
                </h2>
                <ol className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2">
                  {others.map((v) => (
                    <li key={v.id} className="flex items-start gap-3">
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

            <section aria-labelledby="s-matters" className="mt-8">
              <h2 id="s-matters" className={HEADING}>
                Why it matters for the Bible&apos;s story
              </h2>
              {paras("matters")}
            </section>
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
