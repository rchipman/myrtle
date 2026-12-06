import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Disclosure } from "@/components/myrtle/disclosure";
import { ClaimLine } from "@/components/myrtle/claim-line";
import { DraftTag } from "@/components/myrtle/draft-tag";
import { PassageReader } from "@/components/myrtle/passage-reader";
import { ReadingSurface } from "@/components/myrtle/reading-surface";
import { Quiz } from "@/components/progress/quiz";
import {
  BookProgressLine,
  IdeaStatus,
  ViewRecorder,
} from "@/components/progress/reading";
import { SourcesList } from "@/components/myrtle/sources-list";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { formatRef, isValidRef } from "@/lib/bible/reference";
import { claimSourceIds, GENRE_LABEL, teaser } from "@/lib/content/read";
import {
  bookQuiz,
  journeyCatalog,
  quizView,
  sourcesById,
  visibleArcs,
  visibleBook,
  visibleBooks,
  visibleQuizzes,
} from "@/lib/content/site-content";
import { ERAS } from "@/lib/story";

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

/**
 * The whole page depends on the URL, so there is no shared shell to prefetch; opting out
 * of instant-navigation validation lets `notFound()` return a real 404 status.
 */
export const instant = false;

export default async function Page({ params }: PageProps<"/read/[book]">) {
  const book = visibleBook((await params).book);
  if (!book) notFound();

  const arcs = visibleArcs(book.id);
  const era = ERAS.find((e) => e.id === book.storyPlace)?.label;
  const contextRows = [
    ["Author", book.context.author],
    ["Audience", book.context.audience],
    ["Setting", book.context.setting],
    ["Date", book.context.date],
    ["Earliest copies", book.context.manuscripts],
  ] as const;
  const contextClaims = contextRows.flatMap(([, c]) => (c ? [c] : []));
  const sources = sourcesById(claimSourceIds(contextClaims));
  let counter = 0;
  const catalogBook = journeyCatalog().books.find((b) => b.id === book.id);
  const quizzes = visibleQuizzes(book.id);
  const quizFor = (ideaId: string) => {
    const q = quizzes.find((x) => x.idea === ideaId);
    return q
      ? { id: q.id, questions: q.questions.map((x) => x.id) }
      : undefined;
  };
  const review = bookQuiz(book.id);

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

      <ReadingSurface as="header" className="mt-6 max-w-3xl">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-xs font-medium tracking-[0.14em] text-fg-muted uppercase">
          <span>{GENRE_LABEL[book.genre]}</span>
          <span aria-hidden>·</span>
          <span>{book.readingMinutes} min read</span>
          {era && (
            <>
              <span aria-hidden>·</span>
              <span>{era}</span>
            </>
          )}
          {book.status === "draft" && <DraftTag />}
        </p>
        <h1 className="mt-2 font-read text-read-4 leading-read-tight font-medium text-balance">
          {book.title}
        </h1>
        <p className="mt-4 font-read text-read-1 leading-read text-fg-muted">
          {book.bigIdea}
        </p>
        {catalogBook && <BookProgressLine book={catalogBook} />}
      </ReadingSurface>

      <section
        aria-labelledby="context"
        className="mt-10 max-w-3xl rounded-2xl border border-rule bg-surface-raised p-6 shadow-card"
      >
        <h2
          id="context"
          className="font-sans text-xs font-semibold tracking-[0.14em] text-fg-muted uppercase"
        >
          Before you read
        </h2>
        <dl className="mt-4 space-y-4">
          {contextRows.map(([label, claim]) =>
            claim ? (
              <div key={label} className="sm:grid sm:grid-cols-[6rem_1fr]">
                <dt className="font-sans text-sm font-semibold">{label}</dt>
                <dd>
                  <ClaimLine claim={claim} />
                </dd>
              </div>
            ) : null,
          )}
        </dl>
        {sources.length > 0 && (
          <Disclosure title="How do we know?" className="mt-5">
            <SourcesList sources={sources} heading={null} />
          </Disclosure>
        )}
      </section>

      <div className="mt-12 space-y-12">
        {arcs.map(({ arc, ideas }) => (
          <section key={arc.id} aria-labelledby={`arc-${arc.id}`}>
            <ReadingSurface className="max-w-3xl">
              <h2
                id={`arc-${arc.id}`}
                className="font-read text-read-2 leading-read-tight font-medium"
              >
                {arc.title}
              </h2>
              <p className="mt-1 font-sans text-sm text-fg-muted">
                {refLabel(arc.range)}
              </p>
              {arc.summary && (
                <p className="mt-2 font-read text-read-0 leading-read text-fg-muted">
                  {arc.summary}
                </p>
              )}
            </ReadingSurface>
            {ideas.length === 0 ? (
              <p className="mt-4 font-sans text-sm text-fg-muted">
                Ideas for this part are on the way.
              </p>
            ) : (
              <ol className="mt-5 grid gap-4 sm:grid-cols-2">
                {ideas.map((idea) => (
                  <li key={idea.id}>
                    <Link
                      href={`/read/${book.id}/${idea.id}`}
                      className="flex h-full flex-col rounded-2xl border border-rule bg-surface-raised p-5 shadow-card transition-colors hover:border-fg-muted"
                    >
                      <ReadingSurface className="flex h-full flex-col">
                        <span className="font-sans text-xs font-medium tracking-[0.14em] text-fg-muted uppercase">
                          Idea {++counter}
                          {idea.status === "draft" && (
                            <>
                              {" "}
                              <DraftTag />
                            </>
                          )}
                        </span>
                        <span className="mt-1.5 font-read text-read-1 leading-read-tight font-medium text-balance">
                          {idea.title}
                        </span>
                        <span className="mt-2 font-read text-read--1 leading-snug text-fg-muted">
                          {teaser(idea.body[0])}
                        </span>
                        <IdeaStatus idea={idea.id} quiz={quizFor(idea.id)} />
                      </ReadingSurface>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </section>
        ))}
      </div>

      {review && (
        <div className="mt-16 border-t border-rule pt-10">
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
      )}
    </div>
  );
}
