import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ChapterGrid, ChapterStart } from "@/components/bible/chapter-grid";
import { BookTestLink } from "@/components/bible/book-test-link";
import { BOOK_BY_OSIS } from "@/lib/bible/books";
import { FOCUS_PRIMARY } from "@/lib/ui";
import { cn } from "@/lib/cn";
import { FocusStart } from "./focus-start";
import { IdeaDeck, type DeckIdea } from "@/components/progress/idea-deck";
import type { CatalogBook } from "@/lib/progress/rules";
import { DatedText } from "./date-chip";
import { BookArt } from "./book-art";
import { CertaintyBadge } from "./certainty-badge";
import { Portrait } from "./portrait";
import { Flower } from "./brand";
import type { CastMember, OpenBook } from "@/lib/content/shelf";

/**
 * The closed book (Rob, 2026-12-06): its painting as the cover, filling the
 * book's frame, with the title on a plate. Pressing it, or the bar's "Open
 * the book", turns to the first spread (BookPages).
 */
export function BookCover({ book }: { book: OpenBook }) {
  const img = book.hero?.image;
  const [fx, fy] = img?.focus ?? [0.5, 0.5];
  return (
    <article
      aria-labelledby="book-title"
      className={cn("book-cover", !img && "art-placeholder")}
    >
      {img && (
        <Image
          src={img.src}
          alt={img.alt}
          fill
          preload
          sizes="(min-width: 72rem) 72rem, 100vw"
          style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }}
          className="object-cover"
        />
      )}
      <div className="book-cover-plate">
        {/* Myrtle's mark on every cover: the flower between gilt rules. */}
        <span
          aria-hidden
          className="mb-(--space-3) flex items-center justify-center gap-3"
        >
          <span className="h-px w-10 bg-gilt" />
          <svg viewBox="-26 -26 52 52" className="size-7">
            <Flower />
          </svg>
          <span className="h-px w-10 bg-gilt" />
        </span>
        <p className="type-ui-overline text-ink-muted">{book.genre}</p>
        <h1
          id="book-title"
          className="mt-(--space-2) type-headline-l text-5xl! leading-none! text-ink md:text-6xl!"
        >
          {book.title}
        </h1>
        <p className="mx-auto mt-(--space-3) max-w-[32ch] type-body-reading text-ink-muted">
          {book.bigIdea}
        </p>
      </div>
      {img && <p className="book-cover-credit">{img.title}</p>}
    </article>
  );
}

/**
 * A book taken down from the Read shelf, open at its first spread: about the
 * book on the left page (author, audience, setting, date, earliest copies,
 * each with its certainty), the short version and its ideas on the right.
 * The left page swings open from the fold as it arrives (globals.css).
 */
export function BookSpread({ book }: { book: OpenBook }) {
  const credits = [book.hero, ...book.context.map((c) => c.art)].flatMap((a) =>
    a?.image ? [a.image] : [],
  );
  return (
    <article aria-labelledby="book-about-title" className="book-spread">
      <div className="book-page book-page-left">
        <p className="type-ui-overline text-ink-muted">About the book</p>
        <h1
          id="book-about-title"
          className="mt-(--space-1) flex items-baseline gap-2 type-headline-l"
        >
          {book.title}
        </h1>
        <dl className="mt-(--space-5) space-y-(--space-4)">
          {book.context.map((c) => (
            <div
              key={c.label}
              className={
                c.art
                  ? "grid grid-cols-[4.5rem_1fr] gap-(--space-3) sm:grid-cols-[5.5rem_1fr]"
                  : undefined
              }
            >
              {c.art && <BookArt slot={c.art} shape="portrait" sizes="6rem" />}
              <div>
                <dt className="flex flex-wrap items-center gap-2 type-ui-label text-ink">
                  {c.label}
                  <CertaintyBadge level={c.certainty} compact />
                </dt>
                <dd className="mt-1 font-reading text-[1.0625rem] leading-relaxed text-ink">
                  <DatedText text={c.text} />
                </dd>
              </div>
            </div>
          ))}
        </dl>
      </div>

      <div className="book-page book-page-right">
        <h2 className="type-ui-overline text-ink-muted">In brief</h2>
        <p className="mt-(--space-1) type-lead text-pretty">{book.bigIdea}</p>
        <p className="mt-(--space-2) type-ui-caption text-ink-muted">
          {book.readingMinutes} min read · {book.ideas.length}{" "}
          {book.ideas.length === 1 ? "idea" : "ideas"}
        </p>
        <a
          href="#dive-in"
          className="mt-(--space-3) inline-flex min-h-10 items-center gap-2 rounded-pill border border-rule-strong px-4 type-ui-label text-ink hover:border-ink hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          Choose how to dive in: key ideas or the Bible text
          <ArrowRight aria-hidden className="size-4" />
        </a>

        {book.parts.length > 0 && (
          <>
            <h2 className="mt-(--space-5) type-ui-overline text-ink-muted">
              The stories, in order
            </h2>
            <Timeline book={book} />
          </>
        )}
        {credits.length > 0 && (
          <footer className="book-credits type-ui-caption text-ink-muted">
            <h2 className="sr-only">Picture credits</h2>
            <ul className="flex flex-wrap gap-x-(--space-3) gap-y-1">
              {credits.map((img) => (
                <li key={img.src}>
                  {img.title} ·{" "}
                  <a
                    href={img.sourceUrl}
                    className="underline decoration-rule-strong underline-offset-2 hover:text-ink"
                  >
                    {img.credit}
                  </a>
                </li>
              ))}
            </ul>
          </footer>
        )}
      </div>
    </article>
  );
}

const ROW =
  "rounded-sm hover:bg-surface-sunken/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/**
 * The book's stories down a rail, part by part, each with its passage and the
 * people in it. Every story opens in focus reading.
 */
function Timeline({ book }: { book: OpenBook }) {
  let n = 0;
  return (
    <ol className="mt-(--space-3) space-y-(--space-4)">
      {book.parts.map((part, p) => (
        <li key={part.id}>
          <p className="type-ui-caption text-ink-muted">
            Part {p + 1} · {part.range}
          </p>
          <h3 className="font-reading text-[1.25rem] leading-snug text-ink">
            {part.title}
          </h3>
          <ol className="timeline mt-(--space-2)">
            {part.stories.map((story) => (
              <li key={story.id} className="timeline-stop">
                <Link
                  href={`/read/${book.id}/open/${story.id}`}
                  className={`group -mx-2 flex items-center gap-3 px-2 py-1.5 ${ROW}`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block type-ui-caption text-ink-muted tabular-nums">
                      {++n} · {story.passage}
                    </span>
                    <span className="block font-reading text-[1.0625rem] leading-snug text-ink underline decoration-transparent underline-offset-4 group-hover:decoration-rule-strong">
                      {story.title}
                    </span>
                  </span>
                  {story.people.length > 0 && (
                    <span
                      className="flex shrink-0 -space-x-2"
                      aria-label={`With ${story.people.map((x) => x.name).join(", ")}`}
                    >
                      {story.people.slice(0, 3).map((x) => (
                        <Portrait
                          key={x.id}
                          id={x.portrait ?? ""}
                          alt={x.name}
                          size={28}
                          className="ring-2 ring-surface-raised"
                        />
                      ))}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ol>
        </li>
      ))}
    </ol>
  );
}

/**
 * The second spread: who the book is about on the left page, where it
 * happens on the right. Each opens focus reading where they first appear.
 */
export function CastSpread({ book }: { book: OpenBook }) {
  if (book.people.length === 0 && book.places.length === 0) return null;
  return (
    <section
      aria-label={`People and places in ${book.title}`}
      className="book-spread"
    >
      <div className="book-page book-page-left">
        <h2 className="type-ui-overline text-ink-muted">Key players</h2>
        <CastList book={book.id} cast={book.people} />
      </div>
      <div className="book-page book-page-right">
        <h2 className="type-ui-overline text-ink-muted">Places</h2>
        <CastList book={book.id} cast={book.places} />
      </div>
    </section>
  );
}

function CastList({ book, cast }: { book: string; cast: CastMember[] }) {
  return (
    <ul className="mt-(--space-3) space-y-(--space-1)">
      {cast.map((c) => (
        <li key={c.id}>
          <Link
            href={`/read/${book}/open/${c.first.id}`}
            className={`group -mx-2 flex items-start gap-(--space-3) p-2 ${ROW}`}
          >
            <Portrait
              id={c.portrait ?? ""}
              // the name follows; a placeholder takes its initial from it
              alt={c.portrait ? "" : c.name}
              size={56}
            />
            <span className="min-w-0">
              <span className="block font-reading text-[1.1875rem] leading-snug text-ink">
                {c.name}
              </span>
              <span className="block type-ui-caption text-ink-muted">
                {c.count === 1 ? "In 1 story" : `In ${c.count} stories`} · first
                in {c.first.title}
              </span>
              <span className="mt-0.5 line-clamp-2 block font-reading text-[0.9375rem] leading-snug text-ink-muted">
                {c.summary}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * The last spread: how to dive in. The left page starts the key ideas in
 * focus reading (or picks up at the next unread one); the right page opens
 * the book's own text in the reader, at chapter 1 or any chapter.
 */
export function DiveInSpread({
  book,
  deck,
  catalog,
}: {
  book: OpenBook;
  /** Each idea with its card picture, for the deck. */
  deck: DeckIdea[];
  catalog?: CatalogBook;
}) {
  const chapters = BOOK_BY_OSIS.get(book.osis)?.chapters ?? 0;
  const n = book.ideas.length;
  return (
    <section aria-labelledby="dive-in" className="book-spread">
      <div className="book-page book-page-left flex flex-col">
        {/* The way in sits across from the title, in view without
            scrolling (Rob, 2026-12-06). */}
        <div className="flex flex-wrap items-end justify-between gap-x-(--space-4) gap-y-(--space-3)">
          <div>
            <p className="type-ui-overline text-ink-muted">How to dive in</p>
            <h2 id="dive-in" className="mt-(--space-1) type-headline-l">
              The key ideas
            </h2>
          </div>
          <FocusStart book={book.id} ideas={book.ideas} />
        </div>
        <p className="mt-(--space-3) max-w-prose type-lead text-pretty text-ink-muted">
          {book.title} told as {n} {n === 1 ? "idea" : "ideas"}, one at a time.
          Each has its passage, a few questions and a card to collect for your{" "}
          {book.title} deck.
        </p>
        <div className="mt-(--space-5)">
          <IdeaDeck book={book.id} ideas={deck} catalog={catalog} />
        </div>
      </div>

      <div className="book-page book-page-right flex flex-col">
        <div className="flex flex-wrap items-end justify-between gap-x-(--space-4) gap-y-(--space-3)">
          <div>
            <p className="type-ui-overline text-ink-muted">Or</p>
            <h2 className="mt-(--space-1) type-headline-l">The Bible text</h2>
          </div>
          <ChapterStart osis={book.osis} className={FOCUS_PRIMARY} />
        </div>
        <p className="mt-(--space-3) max-w-prose type-lead text-pretty text-ink-muted">
          Read {book.title} itself, {chapters}{" "}
          {chapters === 1 ? "chapter" : "chapters"}, with every person and place
          it names explained as you go.
        </p>
        <ChapterGrid
          osis={book.osis}
          size="lg"
          summary
          quizzes={catalog?.chapters}
          className="mt-(--space-5)"
        />
        {catalog?.chapters?.length === chapters && (
          <BookTestLink
            book={book.id}
            title={book.title}
            chapters={catalog.chapters}
            className="mt-(--space-4)"
          />
        )}
      </div>
    </section>
  );
}
