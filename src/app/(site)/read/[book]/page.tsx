import type { Metadata } from "next";
import { ReadyCards } from "@/components/progress/ready-cards";
import { passageCards } from "@/lib/content/passage-cards";
import { glossed } from "@/components/myrtle/glossed";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BookOpen, ScrollText } from "lucide-react";
import { ChapterGrid } from "@/components/bible/chapter-grid";
import { BookTestLink } from "@/components/bible/book-test-link";
import { BookNumbers } from "@/components/bible/book-numbers";
import { ThroughTheAges } from "@/components/bible/through-the-ages";
import { MyMarks } from "@/components/bible/my-marks";
import { BOOK_BY_OSIS, bookSlug } from "@/lib/bible/books";
import { bookStats } from "@/lib/bible/stats";
import { BookArt } from "@/components/myrtle/book-art";
import { Flower } from "@/components/myrtle/brand";
import { CertaintyBadge } from "@/components/myrtle/certainty-badge";
import { Disclosure } from "@/components/myrtle/disclosure";
import { FocusStart } from "@/components/myrtle/focus-start";
import { HereMark } from "@/components/myrtle/here-mark";
import { PassageReader } from "@/components/myrtle/passage-reader";
import { SourcesList } from "@/components/myrtle/sources-list";
import { Quiz } from "@/components/progress/quiz";
import {
  BookProgressLine,
  IdeaStatus,
  ViewRecorder,
} from "@/components/progress/reading";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { expandRef, formatRef, isValidRef } from "@/lib/bible/reference";
import { bookArt } from "@/lib/book-art";
import { claimSourceIds, GENRE_LABEL, teaser } from "@/lib/content/read";
import type { BookArtSlotKey } from "@/lib/content/schema";
import {
  bookQuiz,
  bookReception,
  journeyCatalog,
  quizView,
  sourcesById,
  visibleArcs,
  visibleBook,
  visibleBooks,
  visibleQuizzes,
} from "@/lib/content/site-content";
import { ERAS } from "@/lib/story";
import { FOCUS_QUIET } from "@/lib/ui";

/** With Cache Components a dynamic route needs at least one param; a placeholder 404s. */
export function generateStaticParams() {
  const books = visibleBooks();
  return books.length > 0
    ? books.map((b) => ({ book: b.id }))
    : [{ book: "__none__" }];
}

export async function generateMetadata({
  params,
}: PageProps<"/read/[book]">): Promise<Metadata> {
  const book = visibleBook((await params).book);
  return book ? { title: book.title, description: book.bigIdea } : {};
}

const refLabel = (ref: string) => (isValidRef(ref) ? formatRef(ref) : ref);
/** How long a part is, in verses, so the book's shape is drawn to scale. */
const verses = (ref: string) => (isValidRef(ref) ? expandRef(ref).length : 1);

const OVERLINE =
  "font-sans text-xs font-semibold tracking-[0.14em] text-ink-muted uppercase";

/**
 * The whole page depends on the URL, so there is no shared shell to prefetch; opting out
 * of instant-navigation validation lets `notFound()` return a real 404 status.
 */
export const instant = false;

/**
 * A book's overview: the picture and the short version with the way into
 * focus mode, the five things to know before reading (each with its
 * picture), the book's shape drawn to scale, then its parts, each idea a
 * row that opens in focus mode. Leaving focus mode comes back here at the
 * idea (#idea-<id>), highlighted.
 */
export default async function Page({ params }: PageProps<"/read/[book]">) {
  const book = visibleBook((await params).book);
  if (!book) notFound();

  const arcs = visibleArcs(book.id);
  const ideas = arcs.flatMap((a) => a.ideas);
  const reception = bookReception(book.id);
  const era = ERAS.find((e) => e.id === book.storyPlace)?.label;
  const contextRows = (
    [
      ["Author", "author", book.context.author],
      ["Written for", "audience", book.context.audience],
      ["Setting", "setting", book.context.setting],
      ["Written", "date", book.context.date],
      ["Earliest copies", "manuscripts", book.context.manuscripts],
    ] as const
  ).flatMap(([label, slot, claim]) =>
    claim
      ? [{ label, claim, art: bookArt(book.id, slot as BookArtSlotKey) }]
      : [],
  );
  const claims = contextRows.map((r) => r.claim);
  const debated = contextRows.filter((r) => r.claim.positions.length > 0);
  // Names and old words marked once across the page's prose (glossed.tsx).
  const proseTexts = [
    ...contextRows.map((r) => r.claim.text),
    ...debated.flatMap((r) => r.claim.positions.map((p) => p.text)),
    ...arcs.map(({ arc }) => arc.summary ?? ""),
  ];
  const prose = glossed(proseTexts, `book-${book.id}`);
  const say = (text: string) => prose[proseTexts.indexOf(text)] ?? text;
  const sources = sourcesById(claimSourceIds(claims));
  const hero = bookArt(book.id, "hero");
  const catalogBook = journeyCatalog().books.find((b) => b.id === book.id);
  const quizzes = visibleQuizzes(book.id);
  const quizFor = (ideaId: string) => {
    const q = quizzes.find((x) => x.idea === ideaId);
    return q
      ? { id: q.id, questions: q.questions.map((x) => x.id) }
      : undefined;
  };
  const review = bookQuiz(book.id);
  const total = arcs.reduce((n, { arc }) => n + verses(arc.range), 0);
  const focus = (ideaId: string) => `/read/${book.id}/open/${ideaId}`;
  let counter = 0;
  const bible = BOOK_BY_OSIS.get(book.osis);
  const stats = bookStats(book.osis);

  return (
    <div className="pb-16">
      <Breadcrumb
        items={[{ label: "Read", href: "/read" }, { label: book.title }]}
      />
      <ViewRecorder
        kind="book"
        id={book.id}
        title={book.title}
        href={`/read/${book.id}`}
      />
      <HereMark />

      {/* The cover (Rob, 2026-12-06): the painting with a plate holding only
          the book's name and era, as on the opened book's cover; under it
          the facts and the ways in. */}
      <header className="mt-6">
        {hero ? (
          <BookArt
            slot={hero}
            shape="banner"
            preload
            sizes="(min-width: 80rem) 80rem, 100vw"
          >
            <CoverPlate
              title={book.title}
              era={era ?? GENRE_LABEL[book.genre]}
            />
          </BookArt>
        ) : (
          <CoverPlate title={book.title} era={era ?? GENRE_LABEL[book.genre]} />
        )}
        {/* One line: the facts, then the ways in with the main one last
            (as in the opened book's bar); progress runs under it all. */}
        <div className="mt-(--space-4) flex flex-wrap items-center justify-between gap-x-(--space-5) gap-y-(--space-3)">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-xs font-medium tracking-[0.14em] text-ink-muted uppercase">
            <span>{GENRE_LABEL[book.genre]}</span>
            <span aria-hidden>·</span>
            <span>{book.readingMinutes} min read</span>
            <span aria-hidden>·</span>
            <span>
              {ideas.length} {ideas.length === 1 ? "idea" : "ideas"}
            </span>
          </p>
          <div className="flex flex-wrap items-center gap-(--space-2)">
            <a href="#chapters" className={FOCUS_QUIET}>
              <ScrollText aria-hidden className="size-4" />
              Read the Bible text
            </a>
            <Link href={`/read/${book.id}/open`} className={FOCUS_QUIET}>
              <BookOpen aria-hidden className="size-4" />
              Open the book
            </Link>
            <FocusStart
              book={book.id}
              ideas={ideas.map((i) => ({ id: i.id, title: i.title }))}
            />
          </div>
        </div>
        {catalogBook && (
          <BookProgressLine book={catalogBook} className="mt-(--space-4)" />
        )}
        {catalogBook && (
          <ReadyCards
            book={book.id}
            cards={passageCards(book.id)}
            catalog={catalogBook}
            className="mt-(--space-3)"
          />
        )}
      </header>

      {/* The page is long (Rob, 2026-12-07): its contents, with the two ways
          straight in, the first idea and the text. */}
      <nav
        aria-labelledby="contents"
        className="mt-(--space-6) rounded-lg border border-rule px-(--space-4) py-(--space-3)"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-(--space-4) gap-y-1">
          <h2 id="contents" className={OVERLINE}>
            On this page
          </h2>
          <p className="flex flex-wrap gap-x-(--space-4) gap-y-1 font-sans text-sm">
            {ideas[0] && (
              <a href={`#idea-${ideas[0].id}`} className="contents-link">
                Skip to the first idea
              </a>
            )}
            <a href="#chapters" className="contents-link">
              Skip to the Bible text
            </a>
          </p>
        </div>
        <ol className="mt-(--space-2) columns-1 gap-x-(--space-5) font-sans text-sm sm:columns-2 lg:columns-3 [&>li]:break-inside-avoid [&>li]:py-0.5">
          <li>
            <a href="#context" className="contents-link">
              Before you read
            </a>
          </li>
          {arcs.length > 1 && (
            <li>
              <a href="#shape" className="contents-link">
                The shape of {book.title}
              </a>
            </li>
          )}
          {arcs.map(({ arc }, i) => (
            <li key={arc.id}>
              <a href={`#arc-${arc.id}`} className="contents-link">
                <span className="text-ink-muted tabular-nums">{i + 1}.</span>{" "}
                {arc.title}
              </a>
            </li>
          ))}
          {stats && (
            <li>
              <a href="#numbers" className="contents-link">
                By the numbers
              </a>
            </li>
          )}
          {reception && (
            <li>
              <a href="#ages" className="contents-link">
                Through the ages
              </a>
            </li>
          )}
          <li>
            <a href="#chapters" className="contents-link">
              Read {book.title} itself
            </a>
          </li>
          {review && (
            <li>
              <a href="#review" className="contents-link">
                Test yourself
              </a>
            </li>
          )}
        </ol>
      </nav>

      {/* Before you read: five cards, each with its picture. */}
      <section aria-labelledby="context" className="mt-(--space-7)">
        <h2 id="context" className={OVERLINE}>
          Before you read
        </h2>
        <dl className="mt-(--space-3) grid gap-(--space-4) sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(13rem,1fr))]">
          {contextRows.map(({ label, claim, art }) => (
            <div
              key={label}
              className="flex flex-col overflow-hidden rounded-md border border-rule bg-surface-raised shadow-raised"
            >
              {art && (
                <BookArt
                  slot={art}
                  shape="card"
                  sizes="(min-width: 64rem) 16rem, (min-width: 40rem) 50vw, 100vw"
                />
              )}
              <div className="p-(--space-4)">
                <dt className="flex flex-wrap items-center gap-2 type-ui-label text-ink">
                  {label}
                  <CertaintyBadge level={claim.certainty} compact />
                </dt>
                <dd className="mt-1.5 font-reading text-base leading-relaxed text-ink">
                  {say(claim.text)}
                </dd>
              </div>
            </div>
          ))}
        </dl>
        {(debated.length > 0 || sources.length > 0) && (
          <Disclosure
            title="Where scholars differ, and how we know"
            hint={
              debated.length > 0
                ? `${debated.length} debated ${debated.length === 1 ? "question" : "questions"}`
                : undefined
            }
            className="mt-(--space-4)"
          >
            <div className="space-y-(--space-5) px-4 pb-4">
              {debated.map(({ label, claim }) => (
                <section key={label}>
                  <h3 className="type-ui-label text-ink">{label}</h3>
                  <dl className="mt-2 grid gap-(--space-3) md:grid-cols-2 xl:grid-cols-3">
                    {claim.positions.map((p) => (
                      <div
                        key={p.label}
                        className="border-l-2 border-rule pl-3"
                      >
                        <dt className="font-ui text-[0.8125rem] font-semibold text-ink">
                          {p.label}
                        </dt>
                        <dd className="mt-0.5 font-reading text-base leading-relaxed text-ink-muted">
                          {say(p.text)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ))}
              {sources.length > 0 && (
                <SourcesList sources={sources} heading={null} />
              )}
              <p className="font-ui text-sm text-ink-muted">
                <Link
                  href={`/sources?in=${encodeURIComponent(book.title)}#all`}
                  className="text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
                >
                  Every source behind {book.title}
                </Link>
                , and how we label what we know.
              </p>
            </div>
          </Disclosure>
        )}
      </section>

      {/* The book's shape: its parts drawn to scale by length in verses. */}
      {arcs.length > 1 && (
        <nav
          aria-labelledby="shape"
          className="mt-(--space-7) border-t border-rule pt-(--space-5)"
        >
          <h2 id="shape" className={OVERLINE}>
            The shape of {book.title}
          </h2>
          <ol className="mt-(--space-3) flex flex-col gap-(--space-2) sm:flex-row sm:gap-1.5">
            {arcs.map(({ arc }, i) => {
              const share = verses(arc.range) / total;
              return (
                <li
                  key={arc.id}
                  className="min-w-0 sm:flex-(--grow)"
                  style={
                    {
                      "--grow": `${share} 1 0%`,
                      "--share": `${Math.max(share * 100, 8)}%`,
                    } as React.CSSProperties
                  }
                >
                  <a
                    href={`#arc-${arc.id}`}
                    className="group block rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  >
                    <span
                      aria-hidden
                      className={`block h-2 w-(--share) rounded-full transition-colors group-hover:bg-ink sm:w-full ${["bg-ink/80", "bg-ink/55", "bg-ink/35"][i % 3]}`}
                    />
                    <span className="mt-1.5 block truncate type-ui-caption text-ink-muted group-hover:text-ink">
                      <span className="tabular-nums">{i + 1}</span>{" "}
                      <span className="text-ink">{arc.title}</span>
                      <span className="sm:hidden">
                        {" "}
                        · {refLabel(arc.range)}
                      </span>
                    </span>
                  </a>
                </li>
              );
            })}
          </ol>
        </nav>
      )}

      {/* The parts: each a chapter, its ideas rows that open in focus mode. */}
      <div className="mt-(--space-6) divide-y divide-rule border-y border-rule">
        {arcs.map(({ arc, ideas: partIdeas }, i) => (
          <section
            key={arc.id}
            id={`arc-${arc.id}`}
            aria-labelledby={`arc-${arc.id}-title`}
            className="grid scroll-mt-28 gap-(--space-4) py-(--space-6) lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-(--space-7)"
          >
            <div>
              <p className={OVERLINE}>
                Part {i + 1} · {refLabel(arc.range)}
              </p>
              <h2
                id={`arc-${arc.id}-title`}
                className="mt-1 font-read text-read-2 leading-read-tight font-medium text-balance"
              >
                {arc.title}
              </h2>
              {arc.summary && (
                <p className="mt-2 font-read text-read--1 leading-read text-ink-muted">
                  {say(arc.summary)}
                </p>
              )}
              {partIdeas[0] && (
                <Link
                  href={focus(partIdeas[0].id)}
                  className={`${FOCUS_QUIET} -ml-3 mt-2`}
                >
                  Read this part in focus
                  <ArrowRight aria-hidden className="size-4" />
                </Link>
              )}
            </div>

            {partIdeas.length === 0 ? (
              <p className="font-sans text-sm text-ink-muted">
                Ideas for this part are on the way.
              </p>
            ) : (
              <ol className="divide-y divide-rule">
                {partIdeas.map((idea) => (
                  <li
                    key={idea.id}
                    id={`idea-${idea.id}`}
                    className="scroll-mt-28"
                  >
                    <Link
                      href={focus(idea.id)}
                      aria-label={`${idea.title}: read in focus mode`}
                      className="idea-row group grid grid-cols-[2.25rem_minmax(0,1fr)_auto] items-baseline gap-x-(--space-3) rounded-sm px-2 py-(--space-3) transition-colors hover:bg-surface-sunken/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                    >
                      <span className="text-right font-read text-read-1 text-ink-muted tabular-nums">
                        {++counter}
                      </span>
                      <span>
                        <span className="flex flex-wrap items-baseline gap-2 font-read text-read-1 leading-read-tight font-medium text-balance">
                          {idea.title}
                        </span>
                        <span className="mt-1 block font-read text-read--1 leading-snug text-ink-muted">
                          {teaser(idea.body[0])}
                        </span>
                        <IdeaStatus idea={idea.id} quiz={quizFor(idea.id)} />
                      </span>
                      <span
                        aria-hidden
                        className="inline-flex items-center gap-1 self-center type-ui-caption text-ink-muted opacity-60 transition group-hover:text-ink group-hover:opacity-100"
                      >
                        <span className="max-sm:hidden">Focus</span>
                        <ArrowRight className="size-4" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </section>
        ))}
      </div>

      {/* The reader's own highlights and notes in this book (none: nothing). */}
      {bible && (
        <MyMarks
          book={bookSlug(bible)}
          osis={book.osis}
          heading={`Your notes in ${book.title}`}
          className="mt-(--space-7) border-t border-rule pt-(--space-5)"
        />
      )}

      {stats && (
        <BookNumbers stats={stats} title={book.title} osis={book.osis} />
      )}

      {reception && <ThroughTheAges title={book.title} reception={reception} />}

      {/* The book's own text, chapter by chapter, in the reader. */}
      <section
        id="chapters"
        aria-labelledby="chapters-title"
        className="mt-(--space-7) scroll-mt-28"
      >
        <h2 id="chapters-title" className={OVERLINE}>
          Read {book.title} itself
        </h2>
        <p className="mt-(--space-2) max-w-2xl font-read text-read--1 leading-read text-ink-muted">
          The whole text, chapter by chapter, with every person and place it
          names explained as you go.
        </p>
        <ChapterGrid
          osis={book.osis}
          size="lg"
          summary
          quizzes={catalogBook?.chapters}
          className="mt-(--space-3)"
        />
        {catalogBook?.chapters?.length &&
        catalogBook.chapters.length ===
          BOOK_BY_OSIS.get(book.osis)?.chapters ? (
          <BookTestLink
            book={book.id}
            title={book.title}
            chapters={catalogBook.chapters}
            className="mt-(--space-4) max-w-xl"
          />
        ) : null}
      </section>

      {review && (
        <section
          id="review"
          aria-labelledby="book-review-open"
          className="mt-(--space-7) scroll-mt-28"
        >
          <Disclosure
            title={
              <span id="book-review-open">Test yourself on {book.title}</span>
            }
            hint={`${review.questions.length} questions from across the whole book`}
          >
            <div className="px-4 pb-4">
              <Quiz
                quiz={quizView(review)}
                title={`${book.title} review`}
                intro="Questions from across the whole book."
                headingId="book-review"
                refPanels={Object.fromEntries(
                  review.questions.map((q) => [
                    q.id,
                    <PassageReader
                      key={q.id}
                      refs={[q.ref]}
                      idPrefix={`${review.id}-${q.id}`}
                    />,
                  ]),
                )}
              />
            </div>
          </Disclosure>
        </section>
      )}
    </div>
  );
}

/** The plate on the cover: Myrtle's flower between gilt rules, the era, the name. */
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
