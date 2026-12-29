import { ideaHref, ideaPageHref } from "@/lib/idea-href";
import type { Metadata } from "next";
import { bookDescription, bookTitle, breadcrumbs, canonical } from "@/lib/seo";
import { shareCard } from "@/lib/share";
import { SectionNav } from "@/components/myrtle/section-nav";
import Image from "@/components/myrtle/media-image";
import { PictureLightbox } from "@/components/myrtle/picture-lightbox";
import Link from "@/components/myrtle/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ScrollText } from "lucide-react";
import { BookTestPanel } from "@/components/bible/book-test-panel";
import { BookNumbers } from "@/components/bible/book-numbers";
import { bookStats } from "@/lib/bible/stats";
import { bookTally } from "@/lib/content/book-tally";
import { ArtSwap } from "@/components/myrtle/art-swap";
import { BookCredits } from "@/components/myrtle/book-credits";
import { ChapterListen } from "@/components/bible/chapter-grid";
import { narratedChapters } from "@/lib/content/chapter-audio";
import { BookJump } from "@/components/myrtle/book-jump";
import { EraAtlas } from "@/components/eras/era-atlas";
import { DraftBadge } from "@/components/myrtle/draft-badge";
import { TrailMap } from "@/components/bible/trail-map";
import {
  atlasStill,
  placesKey,
  trailKey,
  trailStill,
} from "@/lib/trail-stills";
import { bibleHref } from "@/lib/bible/bible-href";
import { atlasPlaces } from "@/lib/atlas";
import { BORDER_YEARS } from "@/lib/borders";
import { glossaryKey } from "@/lib/glossary";
import { CertaintyBadge } from "@/components/myrtle/certainty-badge";
import { DatedText } from "@/components/myrtle/date-chip";
import { bookSketchSrc } from "@/components/myrtle/era-sketch";
import { Flower } from "@/components/myrtle/brand";
import { FocusStart } from "@/components/myrtle/focus-start";
import { Portrait } from "@/components/myrtle/portrait";
import { RoundPic } from "@/components/myrtle/round-pic";
import { BookProgressLine } from "@/components/progress/reading";
import {
  FinishedIdeas,
  FinishedTick,
  FinishedWord,
  IdeaStatus,
  OnePageLink,
} from "@/components/progress/finished-ideas";
import { BOOK_BY_OSIS } from "@/lib/bible/books";
import { getPortrait } from "@/lib/art";
import { bookArt } from "@/lib/book-art";
import { cn } from "@/lib/cn";
import { teaser } from "@/lib/content/read";
import { Rolodex } from "@/components/myrtle/rolodex";
import { rolodexBooks } from "@/lib/content/rolodex";
import { openBook, type CastMember, type OpenBook } from "@/lib/content/shelf";
import {
  getContent,
  journeyCatalog,
  visibleBook,
  visibleDives,
  visibleBooks,
  visibleIdeas,
  visibleQuizzes,
} from "@/lib/content/site-content";
import { ideaPageArt } from "@/lib/idea-art";
import { ERAS, type EraId } from "@/lib/story";
import { elsewhereForBook } from "@/lib/content/elsewhere";
import { ElsewhereMap } from "@/components/world/elsewhere-map";
import { buttonClass } from "@/components/myrtle/button";
import { prerenderPopular } from "@/lib/prerender";
import { FourGospelsLink } from "@/components/gospels/four-gospels-link";
import { fourGospelsTeaser } from "@/lib/content/four-gospels";
import { PANEL_RAISED, KICKER, PANEL_HEADING } from "@/lib/ui";
import { SectionHeading } from "@/components/myrtle/section-heading";

/** With Cache Components a dynamic route needs at least one param; a placeholder 404s. */
export function generateStaticParams() {
  const books = visibleBooks();
  return books.length > 0
    ? prerenderPopular(books.map((b) => ({ book: b.id })))
    : [{ book: "__none__" }];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ book: string }>;
}): Promise<Metadata> {
  const book = visibleBook((await params).book);
  if (!book) return {};
  return {
    title: bookTitle(book.title),
    description: bookDescription({
      name: book.title,
      genre: book.genre,
      testament: BOOK_BY_OSIS.get(book.osis)?.testament ?? "OT",
      bigIdea: book.bigIdea,
    }),
    ...canonical(`/read/${book.id}`),
    ...shareCard(bookArt(book.id, "hero")?.image),
  };
}

/** Lets notFound() return a real 404, as on the book pages. */
export const instant = false;

const GOSPEL_OSIS = new Set(["Matt", "Mark", "Luke", "John"]);
const LABEL = "type-ui-label-s text-ink-muted";

/**
 * A book's overview as a web page (Rob, 2026-12-08, a demo: "lets try a book
 * overview page instead of the prologue flip style ... we'll keep the idea
 * overview page and the launch button to a focus view"; "similar but not
 * identical to the new era overview"). The prologue's matter, unbound: the
 * cover framed beside the title over the book's own sketch, the facts, the
 * stories in order under the book's parts with its people beside them, and
 * the two ways in. Each story opens its idea page, whose button starts the
 * focus reading.
 */
export default async function BookOverviewPage({
  params,
}: {
  params: Promise<{ book: string }>;
}) {
  const found = visibleBook((await params).book);
  if (!found) notFound();
  const book = openBook(found);
  const era = ERAS.find((e) => e.id === found.storyPlace)?.label;
  const ideas = visibleIdeas(book.id);
  // The card's line where there is one (the heart of the idea), else the
  // opening sentence.
  const summary = new Map(
    ideas.map((i) => [i.id, i.card?.summary ?? teaser(i.body[0])]),
  );
  // Each story's first painting, as on its idea page; else its number.
  const pictureOf = (id: string) =>
    ideaPageArt(book.id, id).find((slot) => slot.image)?.image;
  const quizzes = visibleQuizzes(book.id);
  const quizFor = (idea: string) => {
    const q = quizzes.find((x) => x.idea === idea);
    return q
      ? { id: q.id, questions: q.questions.map((x) => x.id) }
      : undefined;
  };
  const catalog = journeyCatalog().books.find((b) => b.id === book.id);
  const chapters = BOOK_BY_OSIS.get(book.osis)?.chapters ?? 0;
  const deck = (id: string) => ideaHref(book.id, id);
  const img = book.hero?.image;
  let n = 0;
  const divesIn = diveFinder();
  // Every book on a line that turns (Rob, 2026-12-12, approved from
  // /tfl/mocks/rolodex), in the spot the neighbours line held.
  const shelf = rolodexBooks();
  const at = Math.max(
    0,
    shelf.findIndex((b) => b.id === book.id),
  );

  // The places its ideas name, on the era's map (Rob, 2026-12-08: "add
  // the atlas piece as well"), sized by how often, as on an era front door.
  const eraId = found.storyPlace as EraId;
  const mapPlaces = atlasPlaces().flatMap((p) => {
    const here = p.appears.filter((a) => a.book === book.title).length;
    return p.at && here > 0
      ? [
          {
            name: p.name,
            lat: p.at.lat,
            lon: p.at.lon,
            weight: here,
            size: p.size,
            href: `/glossary/${glossaryKey("place", p.id)}`,
          },
        ]
      : [];
  });

  // The world in the book's own years (Rob, 2026-12-12).
  const world = elsewhereForBook(book.id);

  // the book by the numbers, back from the retired prologue (Rob,
  // 2026-12-12: "top speakers by word, top places by mentions")
  const stats = bookStats(book.osis);
  const tally = stats && bookTally(book.id, book.osis, chapters);
  const walk =
    tally?.trail.some((t) => t.note && t.at) &&
    tally.trail.map((t) => ({ ...t, href: bibleHref(book.osis, t.from) }));

  // The Gospels link to where and why they differ (MVP goal 14).
  const gospels = GOSPEL_OSIS.has(book.osis) ? fourGospelsTeaser() : undefined;

  const contents = [
    book.context.length > 0 && ["about", "About the book"],
    book.parts.length > 0 && ["stories", "How it unfolds"],
    book.people.length + book.places.length > 0 && ["cast", "Who and where"],
    mapPlaces.length > 0 && ["map", "The map"],
    world.length > 0 && ["world", "Elsewhere in the world"],
    stats && ["numbers", "By the numbers"],
  ].filter(Boolean) as [string, string][];

  return (
    <div className="relative isolate pb-16">
      <script
        {...breadcrumbs([
          ["Books", "/read"],
          [book.title, `/read/${book.id}`],
        ])}
      />
      {/* The book's own sketch across the top, faint, fading out under the
          cover (Rob, 2026-12-08: "drop the blurred background and do a
          sketch for the book"); a book without one yet shows its era's.
          Gone with AI art off, as the other sketches are. */}
      <div
        aria-hidden
        className="pointer-events-none absolute top-0 left-1/2 -z-10 -mt-(--space-6) h-[36rem] w-screen -translate-x-1/2 opacity-35 mask-b-from-40% mask-b-to-100% lg:-mt-(--space-7) dark:opacity-15 [html[data-ai-art=off]_&]:hidden"
      >
        {/* cropped to cover 36rem of height, so wider than a phone. Below
            64rem it is asked for at half that width: a faint, masked sketch
            needs no more than one pixel per screen pixel, and on a phone it
            is the page's LCP (lcp-pictures: 1920 wide was 67 KB) */}
        <Image
          src={bookSketchSrc(book.id)}
          alt=""
          fill
          sizes="(min-width: 64rem) 100vw, 32rem"
          // the page's largest picture on a phone (its LCP): fetched first
          // from a preload link, not lazily (2026-12-13)
          preload
          fetchPriority="high"
          className="object-cover object-[center_35%]"
        />
      </div>
      {/* The cover: the words on the left, centred on the painting framed
          on the right, its caption and the books either side under it (an
          era's door runs its sketch across the whole width instead). No
          breadcrumb: one way back to the shelf (Rob, 2026-12-08). */}
      <header className="grid grid-cols-1 pt-(--space-5) lg:grid-cols-[minmax(0,1fr)_minmax(0,36rem)] lg:gap-x-(--space-7)">
        <div className="order-1 self-center max-lg:mb-(--space-6) lg:col-start-1 lg:row-start-1">
          <div className="mb-(--space-5) flex flex-wrap items-center justify-between gap-x-(--space-4) gap-y-(--space-2)">
            <Link
              href="/read"
              className="group inline-flex items-center gap-1.5 font-sans text-sm text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <ArrowLeft
                aria-hidden
                className="size-4 transition-transform group-hover:-translate-x-0.5 motion-reduce:transition-none"
              />
              All books
            </Link>
            <BookJump
              book={book.id}
              osis={book.osis}
              name={book.title}
              parts={book.parts.map((p) => ({
                title: p.title,
                ideas: p.stories.map((s) => ({
                  id: s.id,
                  title: s.title,
                  href: deck(s.id),
                })),
              }))}
            />
          </div>
          <span aria-hidden className="flex items-center gap-3">
            <svg viewBox="-26 -26 52 52" className="size-6">
              <Flower />
            </svg>
            <span className="h-px w-16 bg-gilt" />
          </span>
          <p className={`mt-(--space-3) ${KICKER}`}>
            {book.genre}
            {era && <> · {era}</>}
            {book.draft && <> · Draft</>}
          </p>
          <h1 className="mt-(--space-1) font-read text-5xl leading-none font-medium text-ink md:text-6xl">
            {book.title}
          </h1>
          <p className="mt-(--space-4) max-w-xl font-read text-read-1 leading-read-tight text-pretty text-ink-muted italic">
            {book.bigIdea}
          </p>
          <p className="mt-(--space-4) type-ui-caption text-ink-muted">
            {book.readingMinutes} min read · {book.ideas.length}{" "}
            {book.ideas.length === 1 ? "idea" : "ideas"} · {chapters}{" "}
            {chapters === 1 ? "chapter" : "chapters"}
          </p>
          {/* The way in on its own line, the two ways to the Bible text
              paired under it, so a long "Continue" title never pushes one
              of them onto a line of its own (Rob, 2026-12-09). */}
          <div className="mt-(--space-4) flex flex-col items-start gap-(--space-2)">
            <FocusStart book={book.id} ideas={book.ideas} />
            <div className="flex flex-wrap items-center gap-(--space-2)">
              {/* opens the Chapters sheet at the top */}
              <button
                type="button"
                popoverTarget="book-chapters"
                className={buttonClass("quiet")}
              >
                <ScrollText aria-hidden className="size-4" />
                Read the Bible text
              </button>
              <ChapterListen
                osis={book.osis}
                narrated={narratedChapters(book.osis)}
                className={buttonClass("quiet")}
              />
            </div>
          </div>
          {catalog && (
            <BookProgressLine
              book={catalog}
              reserve
              className="mt-(--space-4)"
            />
          )}
        </div>
        {img ? (
          // One block, so the caption stays under the painting however
          // tall the words beside it run (Rob, 2026-12-09).
          <figure className="order-2 self-center lg:col-start-2 lg:row-start-1">
            <div className="relative aspect-[4/3] overflow-hidden rounded-md border border-rule shadow-raised">
              <ArtSwap img={img}>
                {(pic, paired) => {
                  const [fx, fy] = pic.focus ?? [0.5, 0.4];
                  return (
                    <Image
                      src={pic.src}
                      alt={pic.alt}
                      fill
                      preload={!paired}
                      fetchPriority={!paired ? "high" : undefined}
                      loading={paired ? "lazy" : undefined}
                      sizes="(min-width: 64rem) 36rem, 100vw"
                      style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }}
                      className="object-cover"
                    />
                  );
                }}
              </ArtSwap>
              <PictureLightbox img={img} />
            </div>
            <figcaption className="mt-(--space-2) type-ui-caption text-ink-muted">
              <ArtSwap img={img}>{(pic) => pic.title}</ArtSwap>
            </figcaption>
          </figure>
        ) : // no painting yet: nothing, not a slot waiting for one (Rob,
        // 2026-12-25: "if there is no picture we dont want the layout to
        // leave space for a placehodler")
        null}
        <Rolodex
          items={shelf}
          current={at}
          kind="book"
          // with no hero above it, the shelf takes the hero's row
          className={cn(
            "order-4 mt-(--space-4) lg:col-start-2",
            img ? "lg:row-start-2" : "lg:row-start-1",
          )}
        />
      </header>

      {/* On this page: one line, as on an era's door. */}
      <SectionNav
        title={book.title}
        sections={contents}
        className="mt-(--space-7)"
      />

      {book.context.length > 0 && (
        <section
          id="about"
          aria-labelledby="about-title"
          className="mt-(--space-8) scroll-mt-28"
        >
          <SectionHeading id="about-title" title="About the book" />
          <AboutBook
            book={book}
            chapters={chapters}
            className="mt-(--space-5)"
          />
          {gospels && (
            <FourGospelsLink teaser={gospels} className="mt-(--space-5)" />
          )}
        </section>
      )}

      {/* The stories under the book's parts; who and where beside them. */}
      <div className="mt-(--space-8) grid grid-cols-1 gap-(--space-7) lg:grid-cols-[minmax(0,1fr)_20rem]">
        {book.parts.length > 0 && (
          <section
            id="stories"
            aria-labelledby="stories-title"
            className="scroll-mt-28"
          >
            <SectionHeading id="stories-title" title="How it unfolds" />
            <p className="mt-(--space-2) font-read text-read--1 leading-read text-pretty text-ink-muted">
              Each story is one key idea. Open one to read it in focus. When you
              finish it, you can read it again on one page.
            </p>
            <FinishedIdeas book={catalog}>
              <div className="mt-(--space-5) space-y-(--space-6)">
                {book.parts.map((part, p) => (
                  <div
                    key={part.id}
                    id={`arc-${part.id}`}
                    className="scroll-mt-28"
                  >
                    <p className={KICKER}>
                      Part {p + 1} · {part.range}
                    </p>
                    <h3 className="mt-0.5 font-read text-read-1 leading-read-tight font-medium">
                      {part.title}
                    </h3>
                    <ol className="mt-(--space-4) space-y-(--space-4)">
                      {part.stories.map((s) => {
                        const pic = pictureOf(s.id);
                        return (
                          <li
                            key={s.id}
                            id={`idea-${s.id}`}
                            className="relative flex scroll-mt-28 gap-(--space-4) not-last:before:absolute not-last:before:top-12 not-last:before:-bottom-(--space-4) not-last:before:left-[23px] not-last:before:w-0.5 not-last:before:bg-gilt/40"
                          >
                            <span className="relative shrink-0 self-start">
                              <RoundPic
                                src={pic?.src}
                                focus={pic?.focus}
                                n={++n}
                                size={48}
                              />
                              <FinishedTick idea={s.id} />
                            </span>
                            <div className="flex min-w-0 flex-1 flex-col lg:flex-row lg:gap-(--space-5)">
                              <div className="relative min-w-0 flex-1 pt-0.5">
                                <p className="type-ui-caption text-ink-muted tabular-nums">
                                  {s.passage}
                                  <FinishedWord idea={s.id} />
                                </p>
                                <h4 className="font-read text-read-0 leading-read-tight font-medium text-balance">
                                  <Link
                                    href={deck(s.id)}
                                    className="after:absolute after:inset-0 hover:underline hover:decoration-rule-strong hover:underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                                  >
                                    {s.title}
                                  </Link>
                                </h4>
                                {summary.get(s.id) && (
                                  <p className="mt-1 font-read text-read--1 leading-snug text-ink-muted">
                                    {summary.get(s.id)}
                                  </p>
                                )}
                                <IdeaStatus idea={s.id} quiz={quizFor(s.id)} />
                              </div>
                              <OnePageLink
                                idea={s.id}
                                href={ideaPageHref(book.id, s.id)}
                                title={s.title}
                              />
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                    {divesIn(part.stories.map((s) => `${book.id}/${s.id}`)).map(
                      (d) => (
                        <GoDeeper key={d.dive.id} {...d} />
                      ),
                    )}
                  </div>
                ))}
              </div>
            </FinishedIdeas>
          </section>
        )}

        {book.people.length + book.places.length > 0 && (
          <aside id="cast" aria-label="Who and where" className="scroll-mt-28">
            {book.people.length > 0 && (
              <Cast
                title="Key players"
                cast={book.people.slice(0, 8)}
                href={deck}
              />
            )}
            {book.places.length > 0 && (
              <div className={book.people.length > 0 ? "mt-(--space-6)" : ""}>
                <Cast
                  title="Places"
                  cast={book.places.slice(0, 6)}
                  href={deck}
                />
              </div>
            )}
          </aside>
        )}
      </div>

      {(mapPlaces.length > 0 || walk) && (
        <section
          id="map"
          aria-labelledby="map-title"
          // the trail's key, read by scripts/assets/trail-stills.ts for keys.json
          data-trail-key={walk ? trailKey(walk) : undefined}
          // the era map's key when there's no trail, read by atlas-stills.ts
          data-atlas-key={walk ? undefined : placesKey(mapPlaces)}
          className="mt-(--space-8) scroll-mt-28"
        >
          <SectionHeading id="map-title" title="The map" />
          {walk ? (
            // A book with its trail written up walks it here, so the page
            // has one map, not two (Rob, 2026-12-13)
            <>
              <p className="mt-1 max-w-prose type-ui-caption text-ink-muted">
                Where the story moves: the place each chapter names most, in
                order, with why it moves there and what happens. Walk it in full
                screen, one stop at a time. Named is not always where the story
                stands. <DraftBadge className="ml-1" />
              </p>
              <TrailMap
                stops={walk}
                era={eraId}
                year={BORDER_YEARS[eraId]}
                atlasHref={`/atlas?era=${eraId}`}
                still={trailStill(book.id, walk)}
              />
            </>
          ) : (
            <div className="mt-(--space-3)">
              <EraAtlas
                era={eraId}
                places={mapPlaces}
                year={BORDER_YEARS[eraId]}
                // no count here: the facts' Places counts the key ideas' places,
                // the map every place the book names, and two numbers jar
                note={`The places ${book.title} names; the larger, the more the Bible names it.`}
                still={atlasStill("books", book.id, mapPlaces)}
              />
            </div>
          )}
        </section>
      )}

      {world.length > 0 && (
        <section
          id="world"
          aria-labelledby="world-title"
          className="mt-(--space-8) scroll-mt-28"
        >
          <SectionHeading id="world-title" title="Elsewhere in the world" />
          <div className="mt-(--space-3)">
            <ElsewhereMap
              events={world}
              atlasHref={`/atlas?era=${eraId}&world=1`}
            />
          </div>
        </section>
      )}

      {stats && (
        <BookNumbers
          stats={stats}
          title={book.title}
          osis={book.osis}
          tally={tally}
        />
      )}

      {/* No "How to dive in" (Rob, 2026-12-08: "rework or drop"): the
          cover already starts the ideas, and its Chapters and Key ideas open
          either. What only it had, the whole-book test, closes the page. */}
      {catalog?.chapters?.length === chapters && (
        <BookTestPanel
          id="test"
          sketch={bookSketchSrc(book.id)}
          book={book.id}
          osis={book.osis}
          title={book.title}
          chapters={catalog.chapters}
          className="mt-(--space-8)"
        />
      )}

      <BookCredits book={book} />
    </div>
  );
}

type Context = OpenBook["context"][number];

/**
 * What's known about the book, laid out to be read, not boxed (Rob,
 * 2026-12-08: "this can be improved visually"): the setting as the lead, the
 * longer facts in ruled columns under it, and the short ones beside, with the
 * book's own numbers, as an at-a-glance panel.
 */
function AboutBook({
  book,
  chapters,
  className,
}: {
  book: OpenBook;
  chapters: number;
  className?: string;
}) {
  const short = (c: Context) => c.text.length <= 100 && !c.art?.image;
  const long = book.context.filter((c) => !short(c));
  const lead =
    long.find((c) => c.label === "Setting") ??
    [...long].sort((a, b) => b.text.length - a.text.length)[0];
  const rest = long.filter((c) => c !== lead);
  const glance: Array<[string, React.ReactNode]> = [
    ...book.context.filter(short).map((c): [string, React.ReactNode] => [
      c.label,
      <>
        <DatedText text={c.text} />{" "}
        <CertaintyBadge level={c.certainty} compact />
      </>,
    ]),
    ["Chapters", chapters],
    ["Key ideas", book.ideas.length],
    ...(book.people.length > 0
      ? [["People", book.people.length] as [string, React.ReactNode]]
      : []),
    ...(book.places.length > 0
      ? [["Places", book.places.length] as [string, React.ReactNode]]
      : []),
  ];

  return (
    <div
      className={cn(
        "grid gap-(--space-6) lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-(--space-7)",
        className,
      )}
    >
      <div>
        {lead && (
          <div
            className={cn(
              lead.art?.image &&
                "grid items-start gap-(--space-5) md:grid-cols-[minmax(0,1fr)_15rem]",
            )}
          >
            <div>
              <Label c={lead} />
              <p className="mt-(--space-2) max-w-[62ch] font-read text-read-1 leading-read text-pretty text-ink">
                <DatedText text={lead.text} />
              </p>
            </div>
            {lead.art?.image && <FactPicture slot={lead.art} wide />}
          </div>
        )}
        {rest.length > 0 && (
          <dl className="mt-(--space-6) grid grid-cols-1 gap-x-(--space-6) gap-y-(--space-5) md:grid-cols-2">
            {rest.map((c) => (
              <div
                key={c.label}
                className="border-t border-gilt/50 pt-(--space-3)"
              >
                {/* The picture floats from inside the term: a dl group
                    holds only dt and dd. */}
                <dt>
                  {c.art?.image && (
                    <div className="float-right mb-2 ml-(--space-4) w-24 sm:w-28">
                      <FactPicture slot={c.art} />
                    </div>
                  )}
                  <Label c={c} />
                </dt>
                <dd className="mt-(--space-2) font-read text-read-0 leading-read text-pretty text-ink">
                  <DatedText text={c.text} />
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      <aside
        aria-label="At a glance"
        className={cn(
          PANEL_RAISED,
          "self-start bg-surface-raised/80 p-(--space-4)",
        )}
      >
        <p className={PANEL_HEADING}>At a glance</p>
        <dl className="mt-(--space-2) divide-y divide-rule">
          {glance.map(([label, value]) => (
            <div key={label} className="py-(--space-2)">
              <dt className="type-ui-caption text-ink-muted">{label}</dt>
              <dd className="mt-0.5 font-read text-read-0 leading-snug text-ink tabular-nums">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </aside>
    </div>
  );
}

/** A fact's picture, its title as the caption (credited at the page's foot). */
function FactPicture({
  slot,
  wide,
}: {
  slot: NonNullable<Context["art"]>;
  wide?: boolean;
}) {
  const img = slot.image!;
  return (
    <figure>
      <div
        className={cn(
          "relative overflow-hidden rounded-sm border border-rule shadow-raised",
          wide ? "aspect-[4/3]" : "aspect-[3/4]",
        )}
      >
        <ArtSwap img={img}>
          {(pic, paired) => {
            const [fx, fy] = pic.focus ?? [0.5, 0.4];
            return (
              <Image
                src={pic.src}
                alt={pic.alt}
                fill
                loading={paired ? "lazy" : undefined}
                sizes={wide ? "15rem" : "7rem"}
                style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }}
                className="object-cover"
              />
            );
          }}
        </ArtSwap>
        <PictureLightbox
          img={img}
          className={wide ? undefined : "top-1 right-1 size-7 [&>svg]:size-3.5"}
        />
      </div>
      <figcaption
        className={cn(
          "mt-1.5 type-ui-caption text-ink-muted",
          !wide && "line-clamp-4",
        )}
      >
        <ArtSwap img={img}>{(pic) => pic.title}</ArtSwap>
      </figcaption>
    </figure>
  );
}

function Label({ c }: { c: Context }) {
  return (
    <span className="flex flex-wrap items-center gap-2">
      <span className={LABEL}>{c.label}</span>
      <CertaintyBadge level={c.certainty} compact />
    </span>
  );
}

/** A section's title in the reading face, with a rule out to the edge. */

/**
 * The deep dives that grow out of a book's stories, each shown once, under
 * the first part whose stories one of its sections reads from (Rob,
 * 2026-12-09: a dive lives in Read as a sub-section, not in the footer).
 */
function diveFinder() {
  const entities = getContent().entities;
  const shown = new Set<string>();
  return (stories: string[]) =>
    visibleDives().flatMap((dive) => {
      if (shown.has(dive.id)) return [];
      if (!dive.sections.some((s) => s.ideas.some((i) => stories.includes(i))))
        return [];
      const [kind, id] = dive.entity.split(":");
      const subject = entities.find((e) => e.kind === kind && e.id === id);
      if (!subject) return [];
      shown.add(dive.id);
      return [{ dive, name: subject.name, portrait: subject.portrait }];
    });
}

/** A deep dive, as a sub-section of the part it grows out of. */
function GoDeeper({
  dive,
  name,
  portrait,
}: {
  dive: { id: string; dek: string; sections: { questions: unknown[] }[] };
  name: string;
  portrait?: string;
}) {
  const questions = dive.sections.reduce((n, s) => n + s.questions.length, 0);
  return (
    <Link
      href={`/deep-dives/${dive.id}`}
      className={cn(
        PANEL_RAISED,
        "group mt-(--space-5) ml-16 flex items-center gap-(--space-4) p-(--space-4) transition-colors hover:border-ink-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
      )}
    >
      {portrait && getPortrait(portrait) && (
        <Portrait id={portrait} size={56} />
      )}
      <span className="min-w-0 flex-1">
        <span className={KICKER}>Go deeper · Deep dive</span>
        <span className="mt-0.5 block font-read text-read-0 leading-read-tight font-medium">
          {name}
        </span>
        <span className="mt-1 block font-read text-read--1 leading-snug text-ink-muted">
          {dive.dek}
        </span>
        <span className="mt-1 block type-ui-caption text-ink-muted">
          {dive.sections.length} sections · {questions} questions
        </span>
      </span>
      <ArrowRight
        aria-hidden
        className="size-5 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5"
      />
    </Link>
  );
}

function Cast({
  title,
  cast,
  href,
}: {
  title: string;
  cast: CastMember[];
  href: (idea: string) => string;
}) {
  return (
    <>
      <h2 className={PANEL_HEADING}>{title}</h2>
      <ul className="mt-(--space-2) divide-y divide-rule border-y border-rule">
        {cast.map((c) => (
          <li key={c.id}>
            <Link
              href={href(c.first.id)}
              className="flex items-center gap-(--space-3) px-2 py-(--space-2) transition-colors hover:bg-surface-sunken/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <Portrait
                id={c.portrait ?? ""}
                alt={c.portrait ? "" : c.name}
                kind="person"
                size={40}
              />
              <span className="min-w-0">
                <span className="block font-read text-read-0 leading-snug text-ink">
                  {c.name}
                </span>
                <span className="block type-ui-caption text-ink-muted">
                  {c.count === 1 ? "In 1 story" : `In ${c.count} stories`}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
