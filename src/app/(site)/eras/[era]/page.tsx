import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Crown, MapPin } from "lucide-react";
import { Medallion } from "@/components/myrtle/theme-medallion";
import { EraAtlas } from "@/components/eras/era-atlas";
import { EraMedallions } from "@/components/eras/era-medallions";
import Image from "next/image";
import { ArtSwap } from "@/components/myrtle/art-swap";
import { BookArt } from "@/components/myrtle/book-art";
import { Bookshelf } from "@/components/myrtle/bookshelf";
import { EraDecks } from "@/components/eras/era-decks";
import { Flower } from "@/components/myrtle/brand";
import { glossed } from "@/components/myrtle/glossed";
import { Portrait } from "@/components/myrtle/portrait";
import { SourcesList } from "@/components/myrtle/sources-list";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import type { BookArtImage } from "@/lib/content/schema";
import { eraDoor, eraDoorIds } from "@/lib/content/era-door";
import { ERAS, type EraId } from "@/lib/story";
import { cn } from "@/lib/cn";
import { CONTAINER, FOCUS_QUIET } from "@/lib/ui";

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
  return door ? { title: door.title, description: door.dek } : {};
}

/** Lets notFound() return a real 404, as on the book pages. */
export const instant = false;

const OVERLINE =
  "font-sans text-xs font-semibold tracking-[0.14em] text-ink-muted uppercase";
const CARD =
  "flex h-full flex-col overflow-hidden rounded-md border border-rule bg-surface-raised shadow-raised";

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
  const short = glossed(door.short, `era-${door.era}`);
  const overline = `Era ${door.index + 1} of ${ERAS.length}${door.span ? ` · ${door.span}` : ""}`;
  const first = door.books[0];

  const contents = [
    ["short", "In short"],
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
                      { label: door.title },
                    ]}
                  />
                </div>
              </div>
              <div className="grid flex-1 place-items-center">
                <CoverPlate title={door.title} era={overline} />
              </div>
              <EraMedallions
                era={door.era}
                label={door.label}
                prev={door.prev}
                next={door.next}
                className="mx-auto mb-(--space-2) rounded-full bg-surface-raised/85 px-(--space-2) py-1.5 shadow-raised backdrop-blur-sm max-sm:hidden"
              />
            </div>
          </div>
        </div>
        <EraMedallions
          era={door.era}
          label={door.label}
          prev={door.prev}
          next={door.next}
          className="mt-(--space-3) sm:hidden"
        />
        <div className="mt-(--space-4) flex flex-wrap items-center justify-between gap-x-(--space-5) gap-y-(--space-3)">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-xs font-medium tracking-[0.14em] text-ink-muted uppercase">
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
            <Link href={`/atlas?era=${door.era}`} className={FOCUS_QUIET}>
              <MapPin aria-hidden className="size-4" />
              Open in the Atlas
            </Link>
            {first && (
              <Link href={first.href} className={FOCUS_QUIET}>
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
      <nav
        aria-labelledby="contents"
        className="mt-(--space-6) flex flex-wrap items-center gap-x-(--space-3) gap-y-2 border-y border-rule py-(--space-3) font-sans text-sm"
      >
        <h2 id="contents" className={`${OVERLINE} mr-(--space-2)`}>
          On this page
        </h2>
        <ol className="flex flex-wrap items-center gap-x-(--space-3) gap-y-2">
          {contents.map(([id, label], i) => (
            <li key={id} className="flex items-center gap-x-(--space-3)">
              {i > 0 && (
                <span
                  aria-hidden
                  className="size-1 rotate-45 rounded-[1px] bg-gilt"
                />
              )}
              <a href={`#${id}`} className="contents-link">
                {label}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {/* In short, and the quick facts as the book page's context cards. */}
      <section
        id="short"
        aria-labelledby="short-title"
        className="mt-(--space-8) scroll-mt-28"
      >
        {/* the era's books beside In short (Rob, 2026-12-08) */}
        <div className="grid gap-(--space-6) lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:gap-(--space-7)">
          <div>
            <SectionHead id="short-title" title="In short" />
            <div className="mt-(--space-3) max-w-3xl space-y-(--space-3) font-read text-read-0 leading-read text-ink">
              {short.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </div>
          {door.shelf.length > 0 && (
            <div id="books" className="scroll-mt-28">
              <SectionHead id="books-title" title="Read it in" />
              <div className="mt-(--space-3)">
                <Bookshelf groups={door.shelf} />
              </div>
            </div>
          )}
        </div>
        {door.stats.length > 0 && (
          <dl className="mt-(--space-5) grid gap-(--space-4) sm:grid-cols-2 lg:grid-cols-4">
            {door.stats.map((s) => (
              <div key={s.value} className={`${CARD} p-(--space-4)`}>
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

      {door.mapPlaces.length > 0 && (
        <section
          id="map"
          aria-labelledby="map-title"
          className="mt-(--space-8) scroll-mt-28"
        >
          <SectionHead id="map-title" title="The map" />
          <div className="mt-(--space-3)">
            <EraAtlas
              era={door.era}
              places={door.mapPlaces}
              year={door.borderYear}
            />
          </div>
        </section>
      )}

      {/* The story in order, in the book page's idea rows; the prophets
          heard along the way beside it. */}
      {(door.story.length > 0 || door.voices.length > 0) && (
        <div className="mt-(--space-8) grid gap-(--space-6) lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-(--space-7)">
          {door.story.length > 0 && (
            <section
              id="story"
              aria-labelledby="story-title"
              className="scroll-mt-28"
            >
              <SectionHead id="story-title" title="How it unfolds" />
              {/* A medallion timeline, as "How the Bible came to be" on
                  the Read page (Rob, 2026-12-08). */}
              <ol className="relative mt-(--space-4) space-y-(--space-5) before:absolute before:top-2 before:bottom-2 before:left-[27px] before:w-0.5 before:bg-gilt/40">
                {door.story.map((s) => (
                  <li key={s.id} className="relative flex gap-(--space-4)">
                    <RoundPic
                      src={s.image?.src}
                      focus={s.image?.focus}
                      size={56}
                    />
                    <div className="min-w-0 pt-0.5">
                      <p className={OVERLINE}>{s.range}</p>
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
              <SectionHead id="voices-title" title="The voices" />
              <p className="mt-(--space-2) font-read text-read--1 leading-read text-ink-muted">
                {door.voices.every((v) => v.genre === "prophets")
                  ? "The prophets who spoke to these kings and their people."
                  : door.voices.every((v) => v.genre === "letters")
                    ? "The letters written to the first churches."
                    : "Other books from these years, heard beside the story."}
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
          <SectionHead id="people-title" title="Who was there" />
          <ul className="mt-(--space-3) grid gap-(--space-3) sm:grid-cols-2 lg:grid-cols-3">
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
          <SectionHead id="ideas-title" title="Key ideas" />
          <EraDecks decks={door.decks} />
        </section>
      )}

      {door.world.length > 0 && (
        <section
          id="world"
          aria-labelledby="world-title"
          className="mt-(--space-8) scroll-mt-28"
        >
          <SectionHead id="world-title" title="Elsewhere in the world" />
          <ul className="mt-(--space-3) grid gap-(--space-4) sm:grid-cols-2 lg:grid-cols-4">
            {door.world.map((w) => (
              <li key={w.id} className={CARD}>
                {w.image && (
                  <BookArt
                    slot={{
                      brief: w.title,
                      // world pictures are vetted when the event is
                      image: { status: "approved", ...w.image } as BookArtImage,
                    }}
                    shape="card"
                    sizes="(min-width: 64rem) 18rem, (min-width: 40rem) 50vw, 100vw"
                  />
                )}
                <div className="p-(--space-4)">
                  <p className={OVERLINE}>
                    {w.when} · {w.place}
                  </p>
                  <h3 className="mt-1 font-read text-read-1 leading-read-tight font-medium text-ink">
                    {w.title}
                  </h3>
                  <p className="mt-1 line-clamp-4 font-read text-read--1 leading-snug text-ink-muted">
                    {w.text}
                  </p>
                </div>
              </li>
            ))}
          </ul>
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
          <SectionHead id="sources-title" title="Sources" />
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
          <Link href={door.prev.href} className={FOCUS_QUIET}>
            <ArrowLeft aria-hidden className="size-4" />
            Before: {door.prev.label}
          </Link>
        ) : (
          <span />
        )}
        {door.next && (
          <Link href={door.next.href} className={FOCUS_QUIET}>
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
  if (!src) return <Medallion icon={Crown} size={size} />;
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
function SectionHead({ id, title }: { id: string; title: string }) {
  return (
    <div className="flex items-end gap-(--space-4)">
      <h2
        id={id}
        className="font-read text-read-2 leading-read-tight font-medium text-balance text-ink"
      >
        {title}
      </h2>
      <span aria-hidden className="mb-2.5 h-px flex-1 bg-rule" />
    </div>
  );
}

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
      <p className="type-ui-overline text-ink-muted">{era}</p>
      <h1 className="mt-(--space-1) font-read text-read-4 leading-read-tight font-medium">
        {title}
      </h1>
    </div>
  );
}
