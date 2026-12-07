import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { BookPages } from "@/components/myrtle/book-pages";
import {
  aboutFlow,
  castFlow,
  BookCover,
  BookSpread,
  CastSpread,
  DiveInSpread,
} from "@/components/myrtle/book-spread";
import { EscapeTo } from "@/components/shell/escape-to";
import { FocusBar } from "@/components/shell/focus-bar";
import { openBook } from "@/lib/content/shelf";
import {
  cardFaces,
  journeyCatalog,
  visibleBook,
  visibleBooks,
} from "@/lib/content/site-content";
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
}: PageProps<"/read/[book]/open">): Promise<Metadata> {
  const book = visibleBook((await params).book);
  return book ? { title: book.title, description: book.bigIdea } : {};
}

/** Lets `notFound()` return a real 404 status (see /read/[book]). */
export const instant = false;

/**
 * A book taken down from the Read shelf, open full screen in focus mode: the
 * top bar puts it back (X or Escape returns to its place on the shelf), the
 * spreads fill the page, and the bottom bar moves along the shelf, turns the
 * page, and the last spread offers the two ways in: the key ideas or the
 * Bible text itself.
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
  const faces = new Map(
    cardFaces()
      .filter((f) => f.book === book.id)
      .map((f) => [f.idea, f.image]),
  );
  const deck = book.ideas.map((i) => ({ ...i, image: faces.get(i.id) }));
  const catalog = journeyCatalog().books.find((b) => b.id === book.id);
  // Pages packed to fit instead of scrolling: an experiment on Genesis first
  // (Rob, 2026-12-06), so it can be set beside the other books.
  const flowed = book.id === "genesis";

  return (
    <div className="flex h-dvh flex-col">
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

      <BookPages
        pages={[
          ...(book.hero
            ? [
                {
                  id: "cover",
                  label: book.title,
                  spread: <BookCover book={book} />,
                  cover: true,
                },
              ]
            : []),
          {
            id: "about",
            label: "About the book",
            ...(flowed
              ? { flow: aboutFlow(book) }
              : { spread: <BookSpread book={book} /> }),
          },
          ...(book.people.length + book.places.length > 0
            ? [
                {
                  id: "people",
                  label: "People and places",
                  ...(flowed
                    ? { flow: castFlow(book) }
                    : { spread: <CastSpread book={book} /> }),
                },
              ]
            : []),
          {
            id: "dive-in",
            label: "How to dive in",
            spread: <DiveInSpread book={book} deck={deck} catalog={catalog} />,
          },
        ]}
        after={
          <p className="mt-(--space-4) text-center type-ui-caption text-ink-muted">
            <Link
              href={`/read/${book.id}`}
              className="underline decoration-rule-strong underline-offset-4 hover:text-ink hover:decoration-ink"
            >
              The whole of {book.title}: arcs, passages and questions
            </Link>
          </p>
        }
        shelf={
          <>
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
          </>
        }
      />
    </div>
  );
}
