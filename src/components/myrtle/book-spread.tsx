import Link from "next/link";
import { BookArt } from "./book-art";
import { CertaintyBadge } from "./certainty-badge";
import { DraftTag } from "./draft-tag";
import type { OpenBook } from "@/lib/content/shelf";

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
    <article aria-labelledby="book-title" className="book-spread">
      {book.hero && (
        <BookArt
          slot={book.hero}
          shape="hero"
          preload
          sizes="(min-width: 72rem) 72rem, 100vw"
          className="book-hero"
        />
      )}
      <div className="book-page book-page-left">
        <p className="type-ui-overline text-ink-muted">About the book</p>
        <h1
          id="book-title"
          className="mt-(--space-1) flex items-baseline gap-2 type-headline-l"
        >
          {book.title}
          {book.draft && <DraftTag />}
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
                  {c.text}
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

        {book.ideas.length > 0 && (
          <>
            <h2 className="mt-(--space-5) type-ui-overline text-ink-muted">
              The ideas
            </h2>
            <ol className="mt-(--space-2) divide-y divide-rule border-y border-rule">
              {book.ideas.map((idea, i) => (
                <li key={idea.id}>
                  <Link
                    href={`/read/${book.id}/open/${idea.id}`}
                    className="group flex items-baseline gap-3 py-2.5 font-reading text-[1.0625rem] leading-snug text-ink hover:bg-surface-sunken/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  >
                    <span className="w-5 shrink-0 text-right type-ui-caption text-ink-muted tabular-nums">
                      {i + 1}
                    </span>
                    <span className="underline decoration-transparent underline-offset-4 group-hover:decoration-rule-strong">
                      {idea.title}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>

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
    </article>
  );
}
