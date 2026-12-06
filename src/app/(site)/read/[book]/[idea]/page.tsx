import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { DidYouKnowCard } from "@/components/home/did-you-know-card";
import { ClaimLine } from "@/components/myrtle/claim-line";
import { Disclosure } from "@/components/myrtle/disclosure";
import { DraftTag } from "@/components/myrtle/draft-tag";
import { DropCapParagraph, splitDropCap } from "@/components/myrtle/drop-cap";
import { EntityChip } from "@/components/myrtle/entity-chip";
import { PassageReader } from "@/components/myrtle/passage-reader";
import { QuoteBlock } from "@/components/myrtle/quote-block";
import { ReadingSurface } from "@/components/myrtle/reading-surface";
import { SourcesList } from "@/components/myrtle/sources-list";
import { ChippedText } from "@/components/myrtle/then-now-chip";
import { Quiz } from "@/components/progress/quiz";
import {
  ReadMark,
  ReadTracker,
  ViewRecorder,
} from "@/components/progress/reading";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { formatRef, isValidRef } from "@/lib/bible/reference";
import { claimSourceIds, neighbours } from "@/lib/content/read";
import {
  ideaQuiz,
  quizView,
  factView,
  sourcesById,
  taggedEntities,
  thenNowViews,
  visibleBook,
  visibleBooks,
  visibleFacts,
  visibleIdeas,
  visibleReference,
} from "@/lib/content/site-content";
import { factsForIdea } from "@/lib/did-you-know";
import { chipParagraphs } from "@/lib/then-now";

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
}: PageProps<"/read/[book]/[idea]">): Promise<Metadata> {
  const p = await params;
  const found = find(p.book, p.idea);
  return found
    ? {
        title: `${found.idea.title} · ${found.book.title}`,
        description: found.idea.body[0].slice(0, 180),
      }
    : {};
}

/**
 * The whole page depends on the URL, so there is no shared shell to prefetch; opting out
 * of instant-navigation validation lets `notFound()` return a real 404 status.
 */
export const instant = false;

export default async function Page({
  params,
}: PageProps<"/read/[book]/[idea]">) {
  const p = await params;
  const found = find(p.book, p.idea);
  if (!found) notFound();
  const { book, ideas, idea } = found;

  const arc = book.arcs.find((a) => a.id === idea.arc);
  const { prev, next } = neighbours(ideas, idea.id);
  const entities = taggedEntities(idea.tags);
  const sources = sourcesById(claimSourceIds(idea.claims));
  const base = `/read/${book.id}`;
  const quiz = ideaQuiz(book.id, idea.id);

  // Then & Now chips: each entry at its first mention in the body, then "Go deeper".
  // The drop-cap initial is not part of the chippable text. Quotes are never chipped.
  const views = thenNowViews();
  const prose = [
    splitDropCap(idea.body[0]).rest,
    ...idea.body.slice(1),
    ...idea.deeper,
  ];
  const chipped = chipParagraphs(prose, visibleReference());
  const chips = (i: number) => (
    <ChippedText segments={chipped[i]} views={views} idPrefix={idea.id} />
  );
  const deeperAt = idea.body.length;
  const facts = factsForIdea(visibleFacts(), idea).map(factView);

  return (
    <div className="pb-16">
      <Breadcrumb
        items={[
          { label: "Read", href: "/read" },
          { label: book.title, href: base },
          { label: idea.title },
        ]}
      />

      <ViewRecorder
        kind="idea"
        id={`${book.id}/${idea.id}`}
        title={idea.title}
        href={`${base}/${idea.id}`}
      />
      <article className="mt-6">
        <ReadTracker idea={idea.id} book={book.id}>
          <ReadingSurface>
            <header className="max-w-3xl">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-xs font-medium tracking-[0.14em] text-fg-muted uppercase">
                <span>
                  {book.title}
                  {arc && ` · ${arc.title}`}
                </span>
                {idea.status === "draft" && <DraftTag />}
                <ReadMark idea={idea.id} />
              </p>
              <h1 className="mt-2 font-read text-read-3 leading-read-tight font-medium text-balance">
                {idea.title}
              </h1>
            </header>

            <div className="prose-myrtle mt-6">
              {idea.body.map((text, i) =>
                i === 0 ? (
                  <DropCapParagraph key={i} rest={chips(0)}>
                    {text}
                  </DropCapParagraph>
                ) : (
                  <p key={i}>{chips(i)}</p>
                ),
              )}
            </div>

            <div className="mt-8 max-w-[var(--read-measure)] space-y-6">
              {idea.quotes.map((q) => (
                <QuoteBlock
                  key={q.ref}
                  quote={{
                    ref: isValidRef(q.ref) ? formatRef(q.ref) : q.ref,
                    translation: q.translation,
                    text: q.text,
                  }}
                />
              ))}
            </div>

            <section aria-labelledby="where-to-read" className="mt-10">
              <h2
                id="where-to-read"
                className="mb-3 font-sans text-xs font-semibold tracking-[0.14em] text-fg-muted uppercase"
              >
                Where to read
              </h2>
              <div className="max-w-3xl">
                <PassageReader refs={idea.whereToRead} idPrefix={idea.id} />
              </div>
            </section>
          </ReadingSurface>
        </ReadTracker>

        <div className="mt-10 max-w-3xl space-y-3">
          {idea.deeper.length > 0 && (
            <Disclosure title="Go deeper">
              <ReadingSurface>
                <div className="prose-myrtle">
                  {idea.deeper.map((_, i) => (
                    <p key={i}>{chips(deeperAt + i)}</p>
                  ))}
                </div>
              </ReadingSurface>
            </Disclosure>
          )}
          {idea.claims.length > 0 && (
            <Disclosure
              title="Evidence"
              hint={`${idea.claims.length} ${idea.claims.length === 1 ? "claim" : "claims"}`}
            >
              <div className="space-y-4">
                {idea.claims.map((c) => (
                  <ClaimLine key={c.text} claim={c} />
                ))}
              </div>
              {sources.length > 0 && (
                <div className="mt-5 border-t border-rule pt-4">
                  <SourcesList sources={sources} />
                </div>
              )}
            </Disclosure>
          )}
        </div>

        {entities.length > 0 && (
          <section aria-labelledby="tagged" className="mt-8 max-w-3xl">
            <h2
              id="tagged"
              className="mb-3 font-sans text-xs font-semibold tracking-[0.14em] text-fg-muted uppercase"
            >
              In this idea
            </h2>
            <ul className="flex flex-wrap gap-2">
              {entities.map((e) => (
                <li key={`${e.kind}:${e.id}`}>
                  <EntityChip entity={e} size="sm" />
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* The idea quiz: after the idea content, before the previous/next links. */}
        <div data-slot="idea-quiz" className="mt-12">
          {quiz && (
            <Quiz
              quiz={quizView(quiz)}
              title="Check your understanding"
              headingId="idea-quiz"
              refPanels={Object.fromEntries(
                quiz.questions.map((q) => [
                  q.id,
                  <PassageReader
                    key={q.id}
                    refs={[q.ref]}
                    idPrefix={`${quiz.id}-${q.id}`}
                  />,
                ]),
              )}
            />
          )}
        </div>
      </article>

      {facts.length > 0 && (
        <div className="mt-12 max-w-3xl">
          <DidYouKnowCard facts={facts} />
        </div>
      )}

      <nav
        aria-label="Ideas in this book"
        className="mt-12 grid max-w-3xl gap-4 border-t border-rule pt-6 sm:grid-cols-2"
      >
        {prev ? (
          <Link
            href={`${base}/${prev.id}`}
            rel="prev"
            className="group flex items-start gap-3 rounded-xl border border-rule bg-surface p-4 transition-colors hover:border-fg-muted"
          >
            <ArrowLeft aria-hidden className="mt-1 size-4 shrink-0" />
            <span>
              <span className="block font-sans text-xs tracking-[0.12em] text-fg-muted uppercase">
                Previous idea
              </span>
              <span className="mt-0.5 block font-serif text-lg leading-snug">
                {prev.title}
              </span>
            </span>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link
            href={`${base}/${next.id}`}
            rel="next"
            className="group flex items-start justify-end gap-3 rounded-xl border border-rule bg-surface p-4 text-right transition-colors hover:border-fg-muted"
          >
            <span>
              <span className="block font-sans text-xs tracking-[0.12em] text-fg-muted uppercase">
                Next idea
              </span>
              <span className="mt-0.5 block font-serif text-lg leading-snug">
                {next.title}
              </span>
            </span>
            <ArrowRight aria-hidden className="mt-1 size-4 shrink-0" />
          </Link>
        ) : (
          <Link
            href={base}
            className="flex items-start justify-end gap-3 rounded-xl border border-rule bg-surface p-4 text-right transition-colors hover:border-fg-muted"
          >
            <span>
              <span className="block font-sans text-xs tracking-[0.12em] text-fg-muted uppercase">
                The last idea in this book
              </span>
              <span className="mt-0.5 block font-serif text-lg leading-snug">
                Back to {book.title}
              </span>
            </span>
          </Link>
        )}
      </nav>
    </div>
  );
}
