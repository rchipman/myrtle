import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { BookSpread, CastSpread } from "@/components/myrtle/book-spread";
import { EscapeTo } from "@/components/shell/escape-to";
import { FocusBar } from "@/components/shell/focus-bar";
import { openBook } from "@/lib/content/shelf";
import { visibleBook, visibleBooks } from "@/lib/content/site-content";
import { FOCUS_PRIMARY, FOCUS_QUIET } from "@/lib/ui";

/** With Cache Components a dynamic route needs at least one param; a placeholder 404s. */
export function generateStaticParams() {
  const books = visibleBooks();
  return books.length > 0
    ? books.map((b) => ({ book: b.id }))
    : [{ book: "__none__" }];
}

export async function generateMetadata({
  params,
}: PageProps<"/read/[book]/open">): Promise<Metadata> {
  const book = visibleBook((await params).book);
  return book ? { title: book.title, description: book.bigIdea } : {};
}

/** Lets `notFound()` return a real 404 status (see /read/[book]). */
export const instant = false;

/**
 * A book taken down from the Read shelf, open full screen in focus mode: the
 * top bar puts it back (X or Escape returns to its place on the shelf), the
 * spread fills the page, and the bottom bar moves along the shelf or starts
 * reading at the first idea.
 */
export default async function Page({ params }: PageProps<"/read/[book]/open">) {
  const found = visibleBook((await params).book);
  if (!found) notFound();
  const book = openBook(found);
  const shelf = visibleBooks();
  const at = shelf.findIndex((b) => b.id === book.id);
  const prev = shelf[at - 1];
  const next = shelf[at + 1];
  const back = `/read#${book.id}`;
  const first = book.ideas[0];

  return (
    <div className="flex min-h-dvh flex-col">
      <EscapeTo href={back} />
      <FocusBar
        wide
        leaveHref={back}
        leaveLabel={`Put ${book.title} back: return to the shelf`}
      >
        <p className="truncate type-ui-caption text-ink-muted">
          <span className="text-ink">{book.title}</span> · {book.genre}
        </p>
      </FocusBar>

      <div className="mx-auto w-full max-w-6xl flex-1 py-(--space-5)">
        <BookSpread book={book} />
        <CastSpread book={book} />
        <p className="mt-(--space-4) text-center type-ui-caption text-ink-muted">
          <Link
            href={`/read/${book.id}`}
            className="underline decoration-rule-strong underline-offset-4 hover:text-ink hover:decoration-ink"
          >
            The whole of {book.title}: arcs, passages and questions
          </Link>
        </p>
      </div>

      <div className="sticky bottom-0 z-20 -mx-6 border-t border-rule bg-page/95 px-6 py-(--space-3) backdrop-blur-sm md:-mx-12 md:px-12">
        <nav
          aria-label="Along the shelf"
          className="mx-auto flex max-w-6xl items-center gap-(--space-2)"
        >
          {prev && (
            <Link
              href={`/read/${prev.id}/open`}
              aria-label={`Previous book: ${prev.title}`}
              className={FOCUS_QUIET}
            >
              <ArrowLeft aria-hidden className="size-4" />
              <span className="max-sm:hidden">{prev.title}</span>
            </Link>
          )}
          {next && (
            <Link
              href={`/read/${next.id}/open`}
              aria-label={`Next book: ${next.title}`}
              className={FOCUS_QUIET}
            >
              <span className="max-sm:hidden">{next.title}</span>
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          )}
          <Link
            href={
              first ? `/read/${book.id}/open/${first.id}` : `/read/${book.id}`
            }
            className={`${FOCUS_PRIMARY} ml-auto whitespace-nowrap`}
          >
            Start reading
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        </nav>
      </div>
    </div>
  );
}
