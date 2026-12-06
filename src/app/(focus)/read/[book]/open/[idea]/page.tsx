import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FocusIdeaFlow } from "@/components/myrtle/focus-idea-flow";
import { IdeaReading } from "@/components/myrtle/idea-reading";
import { ViewRecorder } from "@/components/progress/reading";
import { EscapeTo } from "@/components/shell/escape-to";
import { FocusBar } from "@/components/shell/focus-bar";
import { ideaCheckItems } from "@/lib/check-items";
import { neighbours } from "@/lib/content/read";
import {
  visibleBook,
  visibleBooks,
  visibleIdeas,
} from "@/lib/content/site-content";
import { stripEmphasis } from "@/lib/emphasis";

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
 * top bar leaves focus mode for the book overview at this idea (X or Escape).
 * The cards show one at a time, then the questions, one at a time; the
 * bottom bar carries the reader through them and on to the next idea, still
 * in focus (FocusIdeaFlow).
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

      <FocusIdeaFlow
        check={ideaCheckItems(book.id, idea)}
        bookTitle={book.title}
        contents={open}
        prev={prev && { href: `${open}/${prev.id}`, title: prev.title }}
        next={next && { href: `${open}/${next.id}`, title: next.title }}
        finish={{ href: `/read/${book.id}`, title: `Finish ${book.title}` }}
      >
        <IdeaReading book={book} idea={idea} withQuiz={false} />
      </FocusIdeaFlow>
    </div>
  );
}
