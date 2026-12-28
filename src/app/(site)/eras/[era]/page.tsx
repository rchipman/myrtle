import type { Metadata } from "next";
import { article, breadcrumbs, canonical, describe, eraTitle } from "@/lib/seo";
import { contentDates } from "@/lib/content-dates";
import { ElsewhereMap } from "@/components/world/elsewhere-map";
import { shareCard } from "@/lib/share";
import { SectionNav } from "@/components/myrtle/section-nav";
import Link from "@/components/myrtle/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Crown, MapPin } from "lucide-react";
import { Medallion } from "@/components/myrtle/theme-medallion";
import { EraAtlas } from "@/components/eras/era-atlas";
import { atlasStill, placesKey } from "@/lib/trail-stills";
import { Rolodex } from "@/components/myrtle/rolodex";
import { rolodexEras } from "@/lib/content/rolodex";
import Image from "@/components/myrtle/media-image";
import { ArtSwap } from "@/components/myrtle/art-swap";
import { Bookshelf } from "@/components/myrtle/bookshelf";
import { EraDecks } from "@/components/eras/era-decks";
import { Flower } from "@/components/myrtle/brand";
import { glossed } from "@/components/myrtle/glossed";
import { Portrait } from "@/components/myrtle/portrait";
import { SourcesList } from "@/components/myrtle/sources-list";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { eraDoor, eraDoorIds } from "@/lib/content/era-door";
import { FourGospelsLink } from "@/components/gospels/four-gospels-link";
import { visibleFourGospels } from "@/lib/content/four-gospels";
import { ERAS, type EraId } from "@/lib/story";
import { cn } from "@/lib/cn";
import { CONTAINER, PANEL_RAISED, KICKER } from "@/lib/ui";
import { buttonClass } from "@/components/myrtle/button";
import { SectionHeading } from "@/components/myrtle/section-heading";

/** With Cache Components a dynamic route needs at least one param; a placeholder 404s. */
export function generateStaticParams() {
  const ids = eraDoorIds();
  return ids.length > 0 ? ids.map((era) => ({ era })) : [{ era: "__none__" }];
}

const doorFor = (era: string) =>
  ERAS.some((e) => e.id === era) ? eraDoor(era as EraId) : undefined;

export async function generateMetadata({
  params,
}: PageProps<"/eras/[era]">): Promise<Metadata> {
  const door = doorFor((await params).era);
  if (!door) return {};
  return {
    title: eraTitle(door.title),
    description: describe(
      `${door.dek} Its people, places, key ideas and the books it is read in.`,
    ),
    ...canonical(`/eras/${(await params).era}`),
    ...shareCard(door.cover?.image),
  };
}

/** Lets notFound() return a real 404, as on the book pages. */
export const instant = false;

const CARD = cn(PANEL_RAISED, "flex h-full flex-col overflow-hidden");

/**
 * An era's front door (Rob, 2026-12-08: the story ribbon's eras open here),
 * built as a sibling of a book's page: the cover, the facts and the ways
 * in, the page's contents, then In short with its quick facts, the books
 * it is read in, the map, the story in order with the voices beside it,
 * its people, key ideas in pictures and the world meanwhile. Only the words
 * up top are written for it; the rest is gathered (era-door.ts).
 */
export default async function EraDoorPage({
  params,
}: PageProps<"/eras/[era]">) {
  const door = doorFor((await params).era);
  if (!door) notFound();
  const eras = rolodexEras();
  const eraAt = Math.max(
    0,
    eras.findIndex((e) => e.id === door.era),
  );
  const short = glossed(door.short, `era-${door.era}`, {
    passages: door.books.map((b) => b.osis),
  });
  const overline = `Era ${door.index + 1} of ${ERAS.length}${door.span ? ` · ${door.span}` : ""}`;
  const first = door.books[0];
  // Four Gospels, one life (MVP goal 14): on the Jesus era's door only.
  const gospels = door.era === "jesus" ? visibleFourGospels() : undefined;

  const contents = [
    ["short", "In short"],
    gospels && ["gospels", gospels.title],
    door.books.length > 0 && ["books", "Read it in"],
    door.mapPlaces.length > 0 && ["map", "The map"],
    door.story.length > 0 && ["story", "How it unfolds"],
    door.voices.length > 0 && ["voices", "The voices"],
    door.people.length > 0 && ["people", "Who was there"],
    door.ideas.length > 0 && ["ideas", "Key ideas"],
    door.world.length > 0 && ["world", "Elsewhere in the world"],
  ].filter(Boolean) as [string, string][];

  return (
    <div className="pb-16">
      {/* The cover (Rob, 2026-12-08): the era's sketch across the whole
          width from under the era bar, fading into the page at its foot,
          with the plate on it and the eras either side along the bottom. */}
      <script
        {...article({
          headline: door.title,
          description: describe(door.dek),
          path: `/eras/${door.era}`,
          image: door.cover?.image,
          dates: contentDates(["content/era-doors.json"]),
        })}
      />
      <script
        {...breadcrumbs([
          ["Home", "/"],
          ["The Bible timeline", "/eras"],
          [door.title, `/eras/${door.era}`],
        ])}
      />
      <header>
        <div className="relative left-1/2 -mt-(--space-6) w-screen -translate-x-1/2 lg:-mt-(--space-7)">
          <div className="relative h-[22rem] sm:h-[30rem] lg:h-[34rem]">
            {door.cover && (
              <div className="absolute inset-0 [mask-image:linear-gradient(to_bottom,black_0%,black_55%,transparent_100%)]">
                <ArtSwap img={door.cover.image}>
                  {(pic, paired) => {
                    const [fx, fy] = pic.focus ?? [0.5, 0.35];
                    return (
                      <Image
                        src={pic.src}
                        alt={pic.alt}
                        fill
                        sizes="100vw"
                        preload={!paired}
                        fetchPriority={!paired ? "high" : undefined}
                        loading={paired ? "lazy" : undefined}
                        style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }}
                        className="object-cover"
                      />
                    );
                  }}
                </ArtSwap>
              </div>
            )}
            <div className={cn(CONTAINER, "relative flex h-full flex-col")}>
              <div className="pt-(--space-3)">
                <div className="inline-block rounded-full bg-surface-raised/80 px-3 py-1 backdrop-blur-sm">
                  <Breadcrumb
                    items={[
                      { label: "Atlas", href: `/atlas?era=${door.era}` },
                      { label: "Bible timeline", href: "/eras" },
                      { label: door.title },
                    ]}
                  />
                </div>
              </div>
              <div className="grid flex-1 place-items-center">
                <CoverPlate title={door.title} era={overline} />
              </div>
              {/* Every era on a line that turns (Rob, 2026-12-12, approved
                  from /tfl/mocks/rolodex), in the frosted pill on the cover. */}
              <div className="relative z-10 mx-auto mb-(--space-2) w-full max-w-[30rem] rounded-full bg-surface-raised/85 px-(--space-2) py-1.5 shadow-raised backdrop-blur-sm max-sm:hidden">
                <Rolodex items={eras} current={eraAt} kind="era" />
              </div>
            </div>
          </div>
        </div>
        <Rolodex
          items={eras}
          current={eraAt}
          kind="era"
          className="mx-auto mt-(--space-3) max-w-[30rem] sm:hidden"
        />
        <div className="mt-(--space-4) flex flex-wrap items-center justify-between gap-x-(--space-5) gap-y-(--space-3)">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 type-ui-caption text-ink-muted tabular-nums">
            <span>{door.label}</span>
            {door.books.length > 0 && (
              <>
                <span aria-hidden>·</span>
                <span>
                  {door.books.length}{" "}
                  {door.books.length === 1 ? "book" : "books"}
                </span>
              </>
            )}
            {door.status === "draft" && (
              <>
                <span aria-hidden>·</span>
                <span>Draft</span>
              </>
            )}
          </p>
          <div className="flex flex-wrap items-center gap-(--space-2)">
            <Link
              href={`/atlas?era=${door.era}`}
              className={buttonClass("quiet")}
            >
              <MapPin aria-hidden className="size-4" />
              Open in the Atlas
            </Link>
            {first && (
              <Link href={first.href} className={buttonClass("quiet")}>
                Start with {first.title}
                <ArrowRight aria-hidden className="size-4" />
              </Link>
            )}
          </div>
        </div>
        <p className="mt-(--space-3) max-w-2xl font-read text-read-1 leading-read-tight text-ink-muted italic">
          {door.dek}
        </p>
        {door.cover && (
          <p className="mt-(--space-2) type-ui-caption text-ink-muted">
            Cover: {door.cover.image.title}
          </p>
        )}
      </header>

      {/* On this page: one line, the story ribbon's marks between. */}
      <SectionNav
        title={door.title}
        sections={contents}
        className="mt-(--space-6)"
      />

      {/* In short, and the quick facts as the book page's context cards. */}
      <section
        id="short"
        aria-labelledby="short-title"
        className="mt-(--space-8) scroll-mt-28"
      >
        {/* the era's books beside In short (Rob, 2026-12-08) */}
        <div className="grid grid-cols-1 gap-(--space-6) lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:gap-(--space-7)">
          <div>
            <SectionHeading id="short-title" title="In short" />
            <div className="mt-(--space-3) max-w-3xl space-y-(--space-3) font-read text-read-0 leading-read text-ink">
              {short.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </div>
          {door.shelf.length > 0 && (
            <div id="books" className="scroll-mt-28">
              <SectionHeading id="books-title" title="Read it in" />
              <div className="mt-(--space-3)">
                <Bookshelf groups={door.shelf} />
              </div>
            </div>
          )}
        </div>
        {door.stats.length > 0 && (
          <dl className="mt-(--space-5) grid grid-cols-1 gap-(--space-4) sm:grid-cols-2 lg:grid-cols-4">
            {door.stats.map((s) => (
              <div
                key={`${s.value} ${s.label}`}
                className={`${CARD} p-(--space-4)`}
              >
                <dt className="font-read text-read-2 leading-read-tight font-medium text-ink">
                  {s.value}
                </dt>
                <dd className="mt-1 font-read text-read--1 leading-read text-ink-muted">
                  {s.label}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      {gospels && (
        <section
          id="gospels"
          aria-labelledby="gospels-title"
          className="mt-(--space-8) scroll-mt-28"
        >
          <SectionHeading id="gospels-title" title={gospels.title} />
          <p className="mt-(--space-3) max-w-3xl font-read text-read-0 leading-read text-ink">
            {gospels.short[0]}
          </p>
          <FourGospelsLink
            teaser={{
              title: "Where and why the Gospels differ",
              dek: gospels.dek,
              topics: gospels.differences.map((d) => d.title),
            }}
            kicker="Side by side"
            className="mt-(--space-4) max-w-3xl"
          />
        </section>
      )}

      {door.mapPlaces.length > 0 && (
        <section
          id="map"
          aria-labelledby="map-title"
          // the map still's key, read by scripts/assets/atlas-stills.ts
          data-atlas-key={placesKey(door.mapPlaces)}
          className="mt-(--space-8) scroll-mt-28"
        >
          <SectionHeading id="map-title" title="The map" />
          <div className="mt-(--space-3)">
            <EraAtlas
              era={door.era}
              places={door.mapPlaces}
              year={door.borderYear}
              still={atlasStill("eras", door.era, door.mapPlaces)}
            />
          </div>
        </section>
      )}

      {/* The story in order, in the book page's idea rows; the prophets
          heard along the way beside it. */}
      {(door.story.length > 0 || door.voices.length > 0) && (
        <div className="mt-(--space-8) grid grid-cols-1 gap-(--space-6) lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-(--space-7)">
          {door.story.length > 0 && (
            <section
              id="story"
              aria-labelledby="story-title"
              className="scroll-mt-28"
            >
              <SectionHeading id="story-title" title="How it unfolds" />
              {/* A medallion timeline, as "How the Bible came to be" on
                  the Read page (Rob, 2026-12-08). */}
              <ol className="mt-(--space-4) space-y-(--space-5)">
                {door.story.map((s) => (
                  <li
                    key={s.id}
                    className="relative flex gap-(--space-4) not-last:before:absolute not-last:before:top-14 not-last:before:-bottom-(--space-5) not-last:before:left-[27px] not-last:before:w-0.5 not-last:before:bg-gilt/40"
                  >
                    <RoundPic
                      src={s.image?.src}
                      focus={s.image?.focus}
                      size={56}
                    />
                    <div className="min-w-0 pt-0.5">
                      <p className={KICKER}>{s.range}</p>
                      <h3 className="mt-0.5 font-read text-read-1 leading-read-tight font-medium text-balance">
                        <Link
                          href={s.href}
                          className="hover:underline hover:decoration-rule-strong hover:underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                        >
                          {s.title}
                        </Link>
                      </h3>
                      {s.summary && (
                        <p className="mt-1 font-read text-read--1 leading-snug text-ink-muted">
                          {s.summary}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}
          {door.voices.length > 0 && (
            <section
              id="voices"
              aria-labelledby="voices-title"
              className="scroll-mt-28"
            >
              <SectionHeading id="voices-title" title="The voices" />
              <p className="mt-(--space-2) font-read text-read--1 leading-read text-ink-muted">
                {door.voices.every((v) => v.genre === "prophets")
                  ? "The prophets who spoke to these kings and their people."
                  : door.voices.every((v) => v.genre === "letters")
                    ? "The letters written to the first churches."
                    : "The books of these years beyond the histories, each in its own voice."}
              </p>
              <ul className="mt-(--space-2) divide-y divide-rule border-y border-rule">
                {door.voices.map((v) => {
                  const art = door.decks.find((d) => d.id === v.id)?.art;
                  return (
                    <li key={v.id}>
                      <Link
                        href={v.href}
                        className="group flex items-center gap-(--space-3) px-2 py-(--space-2) transition-colors hover:bg-surface-sunken/60"
                      >
                        <RoundPic
                          src={art?.src}
                          focus={art && [art.focus / 100, 0.4]}
                          size={44}
                        />
                        <span className="min-w-0">
                          <span className="block font-read text-read-1 leading-read-tight font-medium text-ink">
                            {v.title}
                          </span>
                          <span className="block font-read text-read--1 leading-snug text-ink-muted">
                            {v.parts.map((p) => p.title).join(" · ")}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      )}

      {door.people.length > 0 && (
        <section
          id="people"
          aria-labelledby="people-title"
          className="mt-(--space-8) scroll-mt-28"
        >
          <SectionHeading id="people-title" title="Who was there" />
          <ul className="mt-(--space-3) grid grid-cols-1 gap-(--space-3) sm:grid-cols-2 lg:grid-cols-3">
            {door.people.map((p) => (
              <li key={p.id}>
                <Link
                  href={p.href}
                  className={`${CARD} group flex-row items-center gap-(--space-3) p-(--space-3)`}
                >
                  <Portrait
                    id={p.portrait ?? ""}
                    alt=""
                    size={56}
                    kind="person"
                  />
                  <span className="min-w-0">
                    <span className="block font-read text-read-1 leading-read-tight font-medium text-ink group-hover:underline group-hover:decoration-rule-strong group-hover:underline-offset-4">
                      {p.name}
                    </span>
                    <span className="line-clamp-2 font-read text-read--1 leading-snug text-ink-muted">
                      {p.then ?? p.summary}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {door.places.length > 0 && (
            <p className="mt-(--space-4) flex flex-wrap items-center gap-2 font-sans text-sm">
              <span className="mr-1 text-ink-muted">Places:</span>
              {door.places.map((p) => (
                <Link
                  key={p.id}
                  href={p.href}
                  className="rounded-full border border-rule bg-surface-raised px-3 py-1 text-ink hover:border-rule-strong"
                >
                  {p.name}
                </Link>
              ))}
            </p>
          )}
        </section>
      )}

      {door.decks.length > 0 && (
        <section
          id="ideas"
          aria-labelledby="ideas-title"
          className="mt-(--space-8) scroll-mt-28"
        >
          <SectionHeading id="ideas-title" title="Key ideas" />
          <EraDecks decks={door.decks} />
        </section>
      )}

      {door.world.length > 0 && (
        <section
          id="world"
          aria-labelledby="world-title"
          className="mt-(--space-8) scroll-mt-28"
        >
          <SectionHeading id="world-title" title="Elsewhere in the world" />
          <div className="mt-(--space-3)">
            <ElsewhereMap
              events={door.world}
              atlasHref={`/atlas?era=${door.era}&world=1`}
            />
          </div>
        </section>
      )}

      {/* Sources at the foot (Rob, 2026-12-08), as on a book page; only
          picture credits stay by their pictures. */}
      {door.sources.length > 0 && (
        <section
          id="sources"
          aria-labelledby="sources-title"
          className="mt-(--space-8) scroll-mt-28"
        >
          <SectionHeading id="sources-title" title="Sources" />
          <div className="mt-(--space-3)">
            <SourcesList sources={door.sources} heading={null} />
          </div>
        </section>
      )}

      <nav
        aria-label="Neighbouring eras"
        className="mt-(--space-7) flex flex-wrap items-center justify-between gap-(--space-3) border-t border-rule pt-(--space-5)"
      >
        {door.prev ? (
          <Link href={door.prev.href} className={buttonClass("quiet")}>
            <ArrowLeft aria-hidden className="size-4" />
            Before: {door.prev.label}
          </Link>
        ) : (
          <span />
        )}
        {door.next && (
          <Link href={door.next.href} className={buttonClass("quiet")}>
            After: {door.next.label}
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        )}
      </nav>
    </div>
  );
}

/** A gilt-ringed round picture, as on the Read page's timeline; a crown until there is one. */
function RoundPic({
  src,
  focus,
  size,
}: {
  src?: string;
  focus?: [number, number];
  size: number;
}) {
  if (!src) return <Medallion icon={Crown} size={size} standin="era picture" />;
  const [fx, fy] = focus ?? [0.5, 0.4];
  return (
    <span
      aria-hidden
      className="relative shrink-0 overflow-hidden rounded-full border-2 border-gilt bg-surface-sunken"
      style={{ width: size, height: size }}
    >
      <Image
        src={src}
        alt=""
        fill
        sizes={`${size}px`}
        className="rounded-full object-cover p-[3px]"
        style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }}
      />
    </span>
  );
}

/** A section's title in the reading face, with a rule out to the edge. */

/** The plate on the cover, as on a book's: the flower between gilt rules, the era, the name. */
function CoverPlate({ title, era }: { title: string; era: string }) {
  return (
    <div className="book-cover-plate book-banner-plate">
      <span
        aria-hidden
        className="mb-(--space-2) flex items-center justify-center gap-3"
      >
        <span className="h-px w-10 bg-gilt" />
        <svg viewBox="-26 -26 52 52" className="size-6">
          <Flower />
        </svg>
        <span className="h-px w-10 bg-gilt" />
      </span>
      <p className="type-kicker text-ink">{era}</p>
      <h1 className="mt-(--space-1) font-read text-read-3 leading-read-tight font-medium text-balance sm:text-read-4">
        {title}
      </h1>
    </div>
  );
}
