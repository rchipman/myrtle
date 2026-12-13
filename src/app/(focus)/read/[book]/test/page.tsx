import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FocusBar } from "@/components/shell/focus-bar";
import { BOOKS, bookSlug } from "@/lib/bible/books";
import {
  chapterQuizzes,
  quizView,
  visibleBook,
  visibleBooks,
} from "@/lib/content/site-content";
import { BookTest } from "./book-test";
import { prerenderFew } from "@/lib/prerender";
import { bookSketchSrc } from "@/components/myrtle/era-sketch";
import { TestBackdrop } from "@/components/progress/test-parts";

/** Books with chapter quizzes; a placeholder 404s when there are none. */
export function generateStaticParams() {
  const books = visibleBooks().filter((b) => chapterQuizzes(b.id).length > 0);
  return books.length > 0
    ? prerenderFew(books.map((b) => ({ book: b.id })))
    : [{ book: "__none__" }];
}

export async function generateMetadata({
  params,
}: PageProps<"/read/[book]/test">): Promise<Metadata> {
  const book = visibleBook((await params).book);
  return book
    ? { title: `The ${book.title} test`, robots: { index: false } }
    : {};
}

/** Lets `notFound()` return a real 404 status (see /read/[book]). */
export const instant = false;

/**
 * A book's test, drawn in the browser from its chapter quizzes. The page is
 * the same for every reader; the draw and the score come from their own
 * progress.
 */
export default async function Page({ params }: PageProps<"/read/[book]/test">) {
  const found = visibleBook((await params).book);
  const info = BOOKS.find((b) => bookSlug(b) === found?.id);
  const quizzes = found ? chapterQuizzes(found.id) : [];
  if (!found || !info || quizzes.length === 0) notFound();
  const back = `/read/${found.id}#test`;
  return (
    <div className="relative isolate pb-16">
      <TestBackdrop src={bookSketchSrc(found.id)} />
      <FocusBar
        leaveHref={back}
        leaveLabel={`Leave the test: back to ${found.title}`}
      >
        <p className="truncate type-ui-caption text-ink-muted">
          The {found.title} test
        </p>
      </FocusBar>
      <div className="mx-auto max-w-2xl">
        <BookTest
          book={found.id}
          title={found.title}
          osis={info.osis}
          chapters={quizzes.map((q) => ({
            chapter: q.chapter!,
            quiz: quizView(q),
          }))}
        />
      </div>
    </div>
  );
}
