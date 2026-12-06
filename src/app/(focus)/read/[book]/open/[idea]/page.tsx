import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";
import { IdeaReading } from "@/components/myrtle/idea-reading";
import { ViewRecorder } from "@/components/progress/reading";
import { EscapeTo } from "@/components/shell/escape-to";
import { FocusBar } from "@/components/shell/focus-bar";
import { neighbours } from "@/lib/content/read";
import {
  visibleBook,
  visibleBooks,
  visibleIdeas,
} from "@/lib/content/site-content";
import { stripEmphasis } from "@/lib/emphasis";
import { FOCUS_PRIMARY, FOCUS_QUIET } from "@/lib/ui";

/** With Cache Components a dynamic route needs at least one param; a placeholder 404s. */
export function generateStaticParams() {
  const params = visibleBooks().flatMap((b) =>
    visibleIdeas(b.id).map((i) => ({ book: b.id, idea: i.id })),
  );
  return params.length > 0 ? params : [{ book: "__none__", idea: "__none__" }];
}

function find(bookId: string, ideaId: string) {
  const book = visibleBook(bookId);
  if (!book) return undefined;
  const ideas = visibleIdeas(book.id);
  const idea = ideas.find((i) => i.id === ideaId);
  return idea ? { book, ideas, idea } : undefined;
}

export async function generateMetadata({
  params,
}: PageProps<"/read/[book]/open/[idea]">): Promise<Metadata> {
  const p = await params;
  const found = find(p.book, p.idea);
  return found
    ? {
        title: `${found.idea.title} · ${found.book.title}`,
        description: stripEmphasis(found.idea.body[0]).slice(0, 180),
      }
    : {};
}

/** Lets `notFound()` return a real 404 status (see /read/[book]). */
export const instant = false;

/**
 * One idea read in focus mode: the book open at this idea, full screen. The
 * top bar leaves focus mode for the book overview at this idea (X or Escape);
 * the bottom bar turns to the previous or next idea, still in focus, or back
 * to the opened book's contents.
 */
export default async function Page({
  params,
}: PageProps<"/read/[book]/open/[idea]">) {
  const p = await params;
  const found = find(p.book, p.idea);
  if (!found) notFound();
  const { book, ideas, idea } = found;
  const { prev, next } = neighbours(ideas, idea.id);
  const open = `/read/${book.id}/open`;
  const leave = `/read/${book.id}#idea-${idea.id}`;
  const at = ideas.findIndex((i) => i.id === idea.id) + 1;

  return (
    <div className="flex min-h-dvh flex-col">
      <EscapeTo href={leave} />
      <ViewRecorder
        kind="idea"
        id={`${book.id}/${idea.id}`}
        title={idea.title}
        href={`/read/${book.id}/${idea.id}`}
      />
      <FocusBar
        leaveHref={leave}
        leaveLabel={`Leave focus mode: back to the ${book.title} overview`}
      >
        <p className="truncate type-ui-caption text-ink-muted">
          <span className="text-ink">{book.title}</span> · idea {at} of{" "}
          {ideas.length}
        </p>
      </FocusBar>

      <div className="mx-auto w-full max-w-3xl flex-1 pb-(--space-6)">
        <IdeaReading book={book} idea={idea} />
      </div>

      <div className="sticky bottom-0 z-20 -mx-6 border-t border-rule bg-page/95 px-6 py-(--space-3) backdrop-blur-sm md:-mx-12 md:px-12">
        <nav
          aria-label={`Ideas in ${book.title}`}
          className="mx-auto flex max-w-3xl items-center gap-(--space-2)"
        >
          {prev && (
            <Link
              href={`${open}/${prev.id}`}
              rel="prev"
              aria-label={`Previous idea: ${prev.title}`}
              className={FOCUS_QUIET}
            >
              <ArrowLeft aria-hidden className="size-4" />
              <span className="max-sm:hidden">Previous</span>
            </Link>
          )}
          <Link
            href={open}
            aria-label={`Contents: ${book.title} opened at its first spread`}
            className={FOCUS_QUIET}
          >
            <BookOpen aria-hidden className="size-4" />
            <span className="max-sm:hidden">Contents</span>
          </Link>
          {next ? (
            <Link
              href={`${open}/${next.id}`}
              rel="next"
              className={`${FOCUS_PRIMARY} ml-auto min-w-0`}
            >
              <span className="truncate">
                <span className="max-sm:hidden">Next: </span>
                {next.title}
              </span>
              <ArrowRight aria-hidden className="size-4 shrink-0" />
            </Link>
          ) : (
            <Link
              href={`/read/${book.id}`}
              className={`${FOCUS_PRIMARY} ml-auto whitespace-nowrap`}
            >
              Finish {book.title}
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          )}
        </nav>
      </div>
    </div>
  );
}
