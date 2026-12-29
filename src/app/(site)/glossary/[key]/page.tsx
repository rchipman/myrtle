import { ideaHref } from "@/lib/idea-href";
import type { Metadata } from "next";
import {
  breadcrumbs,
  canonical,
  describe,
  entityTitle,
  idQualifier,
  place,
} from "@/lib/seo";
import { CARD } from "@/lib/ui";
import Link from "@/components/myrtle/link";
import { Fragment } from "react";
import { EraArt } from "@/components/atlas/atlas-timeline";
import { notFound } from "next/navigation";
import Image from "@/components/myrtle/media-image";
import { ArrowRight, BookOpen, MapPin } from "lucide-react";
import { SheetRail, type RailGroup } from "@/components/myrtle/sheet-rail";
import { verseLink } from "@/lib/bible/verse-link";
import { ideaPageArt } from "@/lib/idea-art";
import { sheetTypeOf } from "@/lib/one-sheet";
import { ClaimLine } from "@/components/myrtle/claim-line";
import { todayLinks } from "@/lib/today-links";
import { SheetAtlas } from "@/components/myrtle/sheet-atlas";
import { Portrait } from "@/components/myrtle/portrait";
import { ReadingSurface } from "@/components/myrtle/reading-surface";
import { OriginalName, SayName } from "@/components/myrtle/say-name";
import { SourcesList } from "@/components/myrtle/sources-list";
import { Cited } from "@/components/myrtle/footnote";
import { SheetSection } from "@/components/myrtle/sheet-extras";
import { citedIds, numberNotes, stripCites } from "@/lib/content/footnotes";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { CountOpen } from "@/components/progress/count-open";
import { getPortrait } from "@/lib/art";
import { atlasPowers, placeSizes } from "@/lib/atlas";
import { atlasPowerLinks } from "@/lib/content/power-links";
import { formatRef, isValidRef } from "@/lib/bible/reference";
import { isVisible } from "@/lib/content/load";
import { eraLines, sheetView } from "@/lib/content/one-sheet-view";
import { erasDuring } from "@/lib/content/era-door";
import { formatYears } from "@/lib/world-events";
import { EventMark } from "@/components/myrtle/event-type-icon";
import { EVENT_TYPE_LABEL } from "@/lib/event-types";
import { powerEvents } from "@/lib/content/elsewhere";
import { Thumb } from "@/components/world/elsewhere-map";
import { claimSourceIds } from "@/lib/content/read";
import type { Entity } from "@/lib/content/schema";
import {
  diveFor,
  getContent,
  sourcesById,
  visibleBooks,
  visibleIdeas,
  sheetMentions,
  thenNowViews,
  visibleReference,
} from "@/lib/content/site-content";
import { chipParagraphs } from "@/lib/then-now";
import { ProseText } from "@/components/myrtle/prose-text";
import { glossaryKey, glossaryLetters } from "@/lib/glossary";
import { glossaryListHref, letterFromKey } from "@/lib/glossary-letters";
import { GlossaryLetterPage } from "@/components/myrtle/glossary-letter-page";
import { prerenderFew } from "@/lib/prerender";
import { PANEL_RAISED, PANEL_HEADING } from "@/lib/ui";
import { cn } from "@/lib/cn";
import { DraftBadge } from "@/components/myrtle/draft-badge";
import { EventSheetPage } from "@/components/myrtle/event-sheet";
import { eventSheetByKey, eventSheetKeys } from "@/lib/content/event-sheet";
import { licenceUrl } from "@/lib/credit";

/**
 * An entry's one sheet (docs/plans/one-sheets.md, Rob, 2026-12-08: "a glossary
 * entry detail page one sheet template for each entity type"): the same top
 * on every sheet, then the filled sections of its outline in order, then
 * where it shows up, what it connects to, and its sources. Sections with
 * nothing written are left out. /glossary/person-abraham.
 */

const visible = () => getContent().entities.filter(isVisible);
const byKey = (key: string) =>
  visible().find((e) => glossaryKey(e.kind, e.id) === key);

/** With Cache Components a dynamic route needs at least one param; a placeholder 404s. */
export function generateStaticParams() {
  const params = [
    ...visible().map((e) => ({ key: glossaryKey(e.kind, e.id) })),
    ...eventSheetKeys().map((key) => ({ key })),
  ];
  // the letter pages are ways in to every sheet, so all are built ahead
  const letters = glossaryLetters()
    .slice(1)
    .map((l) => ({ key: l.toLowerCase() }));
  return params.length > 0
    ? [...letters, ...prerenderFew(params)]
    : [{ key: "__none__" }];
}

export async function generateMetadata({
  params,
}: PageProps<"/glossary/[key]">): Promise<Metadata> {
  const key = (await params).key;
  const letter = letterFromKey(key);
  if (letter)
    return {
      title: `Bible glossary: names and words in ${letter}`,
      description: `The people, places, objects, ideas and old words in the Bible that begin with ${letter}, each with what it means and where to read about it.`,
      ...canonical(`/glossary/${key}`),
    };
  const ev = eventSheetByKey(key);
  if (ev)
    return {
      title: ev.event.title,
      description: describe(stripCites(ev.sheet.sections.short[0])),
      ...canonical(`/glossary/${key}`),
    };
  const e = byKey(key);
  return e
    ? {
        title: entityTitle(
          e.kind,
          e.name,
          visible().some(
            (o) => o.kind === e.kind && o.name === e.name && o.id !== e.id,
          )
            ? idQualifier(e.id, e.name)
            : undefined,
          {
            dive: !!diveFor(e.kind, e.id),
            onMap: !!atlasHref(e, e.kind),
          },
        ),
        description: describe(e.summary),
        ...canonical(`/glossary/${key}`),
      }
    : {};
}

/** The page depends wholly on the URL; opting out lets `notFound()` return a real 404. */
export const instant = false;

const HEADING = `mb-3 ${PANEL_HEADING}`;
const LINK = "font-medium text-ink link-underline";

/** The entries it is tagged with, as links to their own sheets. */
/**
 * What it is tagged with, grouped by what each thing is (Rob, 2026-12-08:
 * "related links (powers, peoples, people)"), each with its picture. Which
 * groups lead, and what they are called, follow the sheet's type ("related
 * links could be different per type"): a place leads with who held it, a
 * person with the people in their story, a power with its peoples and rulers.
 */
type Group =
  "power" | "peoples" | "people" | "places" | "gods" | "things" | "themes";
const GROUP_TYPES: Record<Group, string[]> = {
  power: ["power"],
  peoples: ["people-group"],
  people: ["person"],
  places: ["settlement", "land", "landmark"],
  gods: ["god", "spirit", "other-god"],
  things: ["term"],
  themes: ["theme"],
};
const DEFAULT_TITLE: Record<Group, string> = {
  power: "Powers",
  peoples: "Peoples",
  people: "People",
  places: "Places",
  gods: "God and the gods",
  things: "Things",
  themes: "Themes",
};
const PLACE: [Group, string?][] = [
  ["power", "Powers that held it"],
  ["peoples", "Peoples who lived there"],
  ["people", "People there"],
  ["places", "Places nearby"],
  ["gods", "Gods worshipped there"],
  ["themes"],
  ["things"],
];
const RELATED: Record<string, [Group, string?][]> = {
  settlement: PLACE,
  land: PLACE,
  landmark: PLACE,
  person: [
    ["people", "People in their story"],
    ["places", "Where they went"],
    ["peoples"],
    ["power", "Powers they lived under"],
    ["gods"],
    ["themes"],
    ["things"],
  ],
  power: [
    ["peoples", "Peoples it ruled"],
    ["people", "Rulers and people"],
    ["places", "Its places"],
    ["power", "Rivals and neighbours"],
    ["gods", "Its gods"],
    ["themes"],
    ["things"],
  ],
  "people-group": [
    ["places", "Their land and towns"],
    ["people", "Their people"],
    ["power", "Powers"],
    ["peoples", "Neighbours"],
    ["gods", "Their gods"],
    ["themes"],
    ["things"],
  ],
  god: [
    ["people", "People who met God"],
    ["places", "Places of meeting"],
    ["themes"],
    ["things"],
    ["gods", "Other gods"],
    ["peoples"],
    ["power"],
  ],
  spirit: [
    ["people", "People they came to"],
    ["places"],
    ["gods"],
    ["themes"],
    ["things"],
    ["peoples"],
    ["power"],
  ],
  "other-god": [
    ["peoples", "Who worshipped it"],
    ["places", "Where it was worshipped"],
    ["people"],
    ["power"],
    ["gods", "Other gods"],
    ["themes"],
    ["things"],
  ],
  term: [
    ["themes"],
    ["things", "Related things"],
    ["people"],
    ["places"],
    ["peoples"],
    ["gods"],
    ["power"],
  ],
  theme: [
    ["themes", "Related themes"],
    ["people", "People who show it"],
    ["things"],
    ["places"],
    ["peoples"],
    ["gods"],
    ["power"],
  ],
};

function connected(e: Entity) {
  const all = new Map(visible().map((x) => [`${x.kind}:${x.id}`, x]));
  const tagged = (
    [
      ["person", e.tags.people],
      ["place", e.tags.places],
      ["object", e.tags.objects],
      ["theme", e.tags.themes],
    ] as const
  ).flatMap(([kind, ids]) =>
    ids.flatMap((id) => {
      const x = all.get(`${kind}:${id}`);
      return x ? [x] : [];
    }),
  );
  return (RELATED[sheetTypeOf(e)] ?? PLACE)
    .map(([group, title]) => ({
      title: title ?? DEFAULT_TITLE[group],
      items: tagged
        .filter((x) => GROUP_TYPES[group].includes(sheetTypeOf(x)))
        .map((x) => ({
          href: `/glossary/${glossaryKey(x.kind, x.id)}`,
          name: x.name,
          kind: x.kind,
          portrait: getPortrait(x.portrait) ? x.portrait : undefined,
        })),
    }))
    .filter((g) => g.items.length > 0);
}

/**
 * Where it is on the Atlas (Rob, 2026-12-08: "powers and locations should
 * always have a link to that place on the map (if available)"): a place we
 * can pin opens focused on it; a power opens with its realm shown.
 */
function atlasHref(e: Entity, type: string): string | undefined {
  if (type === "power") {
    const names = [e.name, ...e.aliases].map((n) => n.toLowerCase());
    const power = Object.keys(atlasPowers()).find((n) =>
      names.includes(n.toLowerCase()),
    );
    if (power) return `/atlas?power=${encodeURIComponent(power)}`;
  }
  if (e.kind === "place" && e.location && e.location.confidence !== "unknown")
    return `/atlas?focus=${e.id}`;
  return undefined;
}

/** The ideas that tag it, in book then reading order. */
function readIn(e: Entity) {
  const tag = (
    {
      person: "people",
      place: "places",
      object: "objects",
      theme: "themes",
    } as const
  )[e.kind];
  return visibleBooks().flatMap((b) =>
    visibleIdeas(b.id)
      .filter((i) => i.tags[tag].includes(e.id))
      .map((i) => ({
        href: ideaHref(b.id, i.id),
        title: i.title,
        book: b.title,
        picture: ideaPageArt(b.id, i.id)[0]?.image,
      })),
  );
}

export default async function Page({ params }: PageProps<"/glossary/[key]">) {
  const key = (await params).key;
  // a single letter is that letter's page of the list (seo-glossary-split)
  const letter = letterFromKey(key);
  if (letter && glossaryLetters().includes(letter))
    return <GlossaryLetterPage letter={letter} />;
  // a world event's sheet (elsewhere-sheets) sits beside the entries
  if (eventSheetByKey(key)) return <EventSheetPage sheetKey={key} />;
  const e = byKey(key);
  if (!e) notFound();

  const sheet = sheetView(e);
  const dive = diveFor(e.kind, e.id);
  const links = connected(e);
  const ideas = readIn(e);
  const portrait = getPortrait(e.portrait) ? e.portrait : undefined;
  const likeness = getPortrait(portrait)?.likeness;
  const short = sheet.sections.find((s) => s.key === "short");
  const rest = sheet.sections.filter((s) => s.key !== "short");
  const spot = e.kind === "place" ? e.location : undefined;
  const eras = eraLines(e);
  // a power far from Israel still gets placed in the story: the eras that
  // ran while it lasted (Rob, 2026-12-12), unless its sheet already says
  // how it met Israel
  const years = e.kind === "place" ? e.years : undefined;
  const during =
    sheet.type === "power" &&
    years &&
    !sheet.sections.some((s) => s.key === "israel")
      ? erasDuring(years)
      : [];
  const duringAfter = rest.some((s) => s.key === "period") ? "period" : "";
  const meanwhile =
    during.length > 0 && years ? (
      <section aria-labelledby="meanwhile" className="mt-8">
        <h2 id="meanwhile" className={HEADING}>
          Meanwhile in the Bible&apos;s story
        </h2>
        <p className="prose-myrtle">
          In the same years,{" "}
          {formatYears(years.from, years.to, true).replace(/^About/, "about")},
          the Bible&apos;s story ran through{" "}
          {during.length === 1 ? "this part" : "these parts"}:
        </p>
        <ol className="relative mt-4 space-y-4 font-sans text-sm">
          {/* the gilt line the medallions sit on, from the first to the last */}
          {during.length > 1 && (
            <span
              aria-hidden
              className="absolute top-6 bottom-6 left-6 w-px -translate-x-1/2 bg-gilt"
            />
          )}
          {during.map((x) => {
            const row = (
              <>
                <EraArt era={x.id} on={false} px={48} />
                <span className="min-w-0 pt-1">
                  <span
                    className={
                      x.href
                        ? "font-medium text-ink underline decoration-gilt underline-offset-4 group-hover:decoration-ink"
                        : "font-medium text-ink"
                    }
                  >
                    {x.label}
                  </span>
                  <span className="text-ink-muted"> · {x.span}</span>
                  {x.dek && (
                    <span className="mt-0.5 block text-ink-muted">{x.dek}</span>
                  )}
                </span>
              </>
            );
            return (
              <li key={x.id} className="relative">
                {x.href ? (
                  <Link
                    href={x.href}
                    className="group flex items-start gap-4 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
                  >
                    {row}
                  </Link>
                ) : (
                  <div className="flex items-start gap-4">{row}</div>
                )}
              </li>
            );
          })}
        </ol>
      </section>
    ) : null;
  // the world events that belong to this power (content/world-events.json
  // "power"), dated, for "Events in its time"
  const own = sheet.type === "power" ? powerEvents(e.id) : [];
  const happenings =
    own.length > 0 ? (
      <section aria-labelledby="its-events" className="mt-8">
        <h2 id="its-events" className={HEADING}>
          Events in its time
        </h2>
        <ol className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2">
          {own.map((v) => (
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
    ) : null;
  const times = (meanwhile || happenings) && (
    <>
      {meanwhile}
      {happenings}
    </>
  );
  const timesToc = [
    ...(meanwhile
      ? [{ id: "meanwhile", title: "Meanwhile in the Bible's story" }]
      : []),
    ...(happenings ? [{ id: "its-events", title: "Events in its time" }] : []),
  ];
  const atlas = atlasHref(e, sheet.type);
  // the powers its map can name, each opening its sheet, else its card on
  // the Atlas (Rob, 2026-12-08: "put the power for the era so the user can
  // link to it")
  const powerLinks = spot ? atlasPowerLinks() : {};
  // the written places around it, marked on its map
  const near = spot
    ? visible().flatMap((x) =>
        x.kind === "place" &&
        x.id !== e.id &&
        x.location &&
        Math.abs(x.location.lat - spot.lat) < 0.5 &&
        Math.abs(x.location.lon - spot.lon) < 0.5
          ? [
              {
                name: x.name,
                lat: x.location.lat,
                lon: x.location.lon,
                href: `/glossary/${glossaryKey("place", x.id)}`,
                size: placeSizes().get(x.id) ?? 1,
              },
            ]
          : [],
      )
    : [];
  // Footnotes: every source numbered where it is first cited, reading down
  // the page (prose, then each section's facts, then the loose ones).
  const cited = [
    ...sheet.sections.flatMap((s) => [
      ...s.stats.map((x) => x.source),
      ...s.paragraphs.flatMap(citedIds),
      ...citedIds(s.callout?.text ?? ""),
      ...claimSourceIds(s.claims),
    ]),
    ...claimSourceIds(sheet.loose),
    ...claimSourceIds(e.claims),
  ];
  const known = new Map(sourcesById(cited).map((s) => [s.id, s]));
  const notes = numberNotes(cited, (id) => known.get(id));
  const sources = sourcesById(Object.keys(notes));
  // Glossary names and Then & Now terms in the prose get their underline and
  // card, each at its first appearance on the page (Rob, 2026-12-08).
  const shortParas = short?.paragraphs.length ? short.paragraphs : [e.summary];
  // In short keeps its own facts, callout, claims and figure (Codex, full-sheets)
  const shortView = {
    key: "short",
    stats: [],
    claims: [],
    ...short,
    title: "In short",
    paragraphs: shortParas,
  };
  const prose = [
    ...shortParas,
    ...(short?.callout ? [short.callout.text] : []),
    ...rest.flatMap((s) => [
      ...s.paragraphs,
      ...(s.callout ? [s.callout.text] : []),
    ]),
  ];
  const { mentions, views: mentionViews } = sheetMentions(e, prose);
  const chipped = chipParagraphs(prose, visibleReference(), mentions);
  const termViews = thenNowViews();
  let at = 0;
  const para = (key: string) => {
    const i = at++;
    return (
      <ProseText
        segments={chipped[i]}
        views={termViews}
        mentions={mentionViews}
        idPrefix={`${key}-${i}`}
        plain
        text={(t, k) => <Cited key={k} text={t} notes={notes} />}
      />
    );
  };

  const toc = [
    { id: "short", title: "In short" },
    ...(spot ? [{ id: "sheet-map", title: "On the map" }] : []),
    ...(!spot && eras.length > 0
      ? [{ id: "eras", title: "Through the story" }]
      : []),
    ...(!duringAfter ? timesToc : []),
    ...rest.flatMap((s) => [
      { id: `s-${s.key}`, title: s.title },
      ...(s.key === duringAfter ? timesToc : []),
    ]),
    ...(sheet.loose.length > 0
      ? [
          {
            id: "known",
            title: rest.length > 0 ? "More we know" : "What we know",
          },
        ]
      : []),
    ...(e.tags.passages.length > 0 || ideas.length > 0
      ? [{ id: "shows-up", title: "In the Bible" }]
      : []),
    ...(sources.length > 0 ? [{ id: "sources", title: "Sources" }] : []),
  ];
  const face = (x: (typeof links)[number]["items"][number], size: number) => (
    <Portrait id={x.portrait ?? ""} alt="" kind={x.kind} size={size} />
  );
  const related: RailGroup[] = links.map((g) => ({
    title: g.title,
    items: g.items.map((x) => ({
      href: x.href,
      name: x.name,
      face: face(x, 28),
    })),
  }));

  return (
    <div className="pb-16">
      <script
        {...breadcrumbs([
          ["Glossary", "/glossary"],
          [e.name, `/glossary/${key}`],
        ])}
      />
      {e.kind === "place" && (
        <script
          {...place({
            name: e.name,
            description: describe(e.summary),
            path: `/glossary/${key}`,
            location: e.location,
          })}
        />
      )}
      <CountOpen kind="glossary" id={glossaryKey(e.kind, e.id)} />
      <Breadcrumb
        items={[
          {
            label: "Glossary",
            href: glossaryListHref(e.name, glossaryKey(e.kind, e.id)),
          },
          { label: e.name },
        ]}
      />

      <div className="mt-6 xl:grid xl:grid-cols-[minmax(0,48rem)_14rem] xl:gap-16">
        <article className="min-w-0 max-w-3xl">
          <ReadingSurface>
            <header className="flex items-start gap-5">
              <Portrait
                id={portrait ?? ""}
                alt={portrait ? "" : e.name}
                kind={e.kind}
                size={112}
              />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 type-ui-caption text-ink-muted tabular-nums">
                  <span>{sheet.label}</span>
                  {e.status === "draft" && <DraftBadge />}
                </p>
                <h1 className="mt-2 font-read text-read-3 leading-read-tight font-medium text-balance">
                  {e.name}
                </h1>
                {e.say && (
                  <SayName name={e.name} say={e.say} className="mt-1" />
                )}
                {e.original && (
                  <OriginalName original={e.original} className="mt-2" />
                )}
                {e.aliases.length > 0 && (
                  <p className="mt-2 font-sans text-sm text-ink-muted">
                    Also called {e.aliases.join(", ")}
                  </p>
                )}
                {likeness && (
                  <p className="mt-2 type-ui-caption text-ink-muted">
                    {likeness.caption} (
                    {likeness.author && <>photo: {likeness.author}, </>}
                    <a
                      href={likeness.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="link-underline"
                    >
                      Wikimedia Commons
                    </a>
                    ,{" "}
                    {licenceUrl(likeness.licence) ? (
                      <a
                        href={licenceUrl(likeness.licence)}
                        target="_blank"
                        rel="noreferrer noopener license"
                        className="link-underline"
                      >
                        {likeness.licence}
                      </a>
                    ) : (
                      likeness.licence
                    )}
                    ). A sketch, not a photograph
                    {likeness.licence.includes("BY-SA") &&
                      `, shared under ${likeness.licence} too`}
                    .
                  </p>
                )}
              </div>
            </header>

            <SheetSection
              s={shortView}
              notes={notes}
              para={para}
              heading={HEADING}
              id="short"
              className="mt-6"
            />

            {/* the deep dive, near the top, not only at the foot (Rob,
                2026-12-20: "also in the glossary sheet for moses and abraham") */}
            {dive && (
              <Link
                href={`/deep-dives/${dive.id}`}
                className={`${CARD} group mt-6 flex items-center justify-between gap-4 transition duration-200 hover:shadow-lift focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none`}
              >
                <span>
                  <span className="block type-kicker text-ink-muted">
                    Deep dive
                    {dive.sittings?.length
                      ? ` · ${dive.sittings.length} sittings`
                      : ""}
                  </span>
                  <span className="mt-1 block font-reading text-lg font-medium">
                    {dive.question ?? dive.dek}
                  </span>
                </span>
                <ArrowRight
                  aria-hidden
                  className="size-4 shrink-0 text-ink-muted transition group-hover:translate-x-0.5"
                />
              </Link>
            )}

            {atlas && !spot && (
              <p className="mt-6 font-sans text-sm">
                <Link
                  href={atlas}
                  className={`${LINK} inline-flex items-center gap-1`}
                >
                  <MapPin aria-hidden className="size-3.5" />
                  Open in the Atlas
                </Link>
              </p>
            )}

            {spot && (
              <section
                id="sheet-map"
                aria-label={`${e.name} on the map`}
                className="mt-8 scroll-mt-24"
              >
                <SheetAtlas
                  here={{ name: e.name, lat: spot.lat, lon: spot.lon }}
                  near={near}
                  eras={eras}
                  powers={powerLinks}
                  atlasHref={atlas}
                  today={
                    spot.confidence === "certain" ||
                    spot.confidence === "likely"
                      ? todayLinks(spot.lat, spot.lon)
                      : []
                  }
                />
              </section>
            )}

            {!spot && eras.length > 0 && (
              <section aria-labelledby="eras" className="mt-8">
                <h2 id="eras" className={HEADING}>
                  Through the story
                </h2>
                <dl className="space-y-1.5 font-sans text-sm">
                  {eras.map((x) => (
                    <div key={x.era} className="flex gap-3">
                      <dt className="w-36 shrink-0 text-ink-muted">
                        {x.label}
                      </dt>
                      <dd>{x.text}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            {!duringAfter && times}

            {rest.map((s) => (
              <Fragment key={s.key}>
                <SheetSection
                  s={s}
                  notes={notes}
                  para={para}
                  heading={HEADING}
                />
                {s.key === duringAfter && times}
              </Fragment>
            ))}
          </ReadingSurface>

          {sheet.loose.length > 0 && (
            <section aria-labelledby="known" className="mt-10">
              <h2 id="known" className={HEADING}>
                {rest.length > 0 ? "More we know" : "What we know"}
              </h2>
              <div className="space-y-4">
                {sheet.loose.map((c) => (
                  <ClaimLine key={c.text} claim={c} notes={notes} />
                ))}
              </div>
            </section>
          )}

          {(e.tags.passages.length > 0 || ideas.length > 0) && (
            <section aria-labelledby="shows-up" className="mt-10">
              <h2 id="shows-up" className={HEADING}>
                In the Bible
              </h2>
              {e.tags.passages.length > 0 && (
                <ul className="flex flex-wrap gap-2 font-sans text-sm">
                  {e.tags.passages.map((r) => {
                    const to = isValidRef(r) ? verseLink(r) : undefined;
                    const label = isValidRef(r) ? formatRef(r) : r;
                    const pill =
                      "inline-flex items-center gap-1.5 rounded-full border border-rule bg-surface-raised px-3 py-1 text-ink";
                    return (
                      <li key={r}>
                        {to ? (
                          <Link
                            href={to.href}
                            className={`${pill} transition-colors hover:border-rule-strong hover:bg-surface-sunken`}
                          >
                            <BookOpen
                              aria-hidden
                              className="size-3.5 text-ink-muted"
                            />
                            {label}
                          </Link>
                        ) : (
                          <span className={pill}>{label}</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
              {ideas.length > 0 && (
                <>
                  <h3 className="mt-6 mb-3 font-sans text-sm font-medium text-ink-muted">
                    Key ideas that meet {e.name}
                  </h3>
                  <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {ideas.map((i) => (
                      <li key={i.href}>
                        <Link
                          href={i.href}
                          className={cn(
                            PANEL_RAISED,
                            "group flex h-full items-center gap-3 p-2 pr-3 transition-colors hover:border-rule-strong hover:bg-surface-sunken",
                          )}
                        >
                          <span className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-md bg-surface-sunken text-ink-muted/50">
                            {i.picture ? (
                              <Image
                                src={i.picture.src}
                                alt=""
                                fill
                                sizes="56px"
                                className="object-cover"
                              />
                            ) : (
                              <BookOpen aria-hidden className="size-5" />
                            )}
                          </span>
                          <span className="min-w-0">
                            <span className="block type-ui-label-s text-ink-muted">
                              {i.book}
                            </span>
                            <span className="mt-0.5 block font-read text-base leading-snug text-ink group-hover:underline group-hover:decoration-rule-strong group-hover:underline-offset-2">
                              {i.title}
                            </span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          )}

          {dive && (
            <p className="mt-10 font-sans">
              <Link
                href={`/deep-dives/${dive.id}`}
                className={`${LINK} inline-flex items-center gap-1`}
              >
                Take the deep dive
                <ArrowRight aria-hidden className="size-3.5" />
              </Link>
            </p>
          )}

          {links.length > 0 && (
            <section aria-labelledby="connected" className="mt-10 xl:hidden">
              <h2 id="connected" className={HEADING}>
                Connected
              </h2>
              <div className="space-y-4">
                {links.map((g) => (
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
                            {face(x, 28)}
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
        {toc.length > 2 && (
          <aside className="hidden xl:block">
            <SheetRail toc={toc} related={related} />
          </aside>
        )}
      </div>
    </div>
  );
}
