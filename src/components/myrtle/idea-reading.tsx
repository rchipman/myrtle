import type { ReactNode } from "react";
import { DidYouKnowCard } from "@/components/home/did-you-know-card";
import { DraftTag } from "./draft-tag";
import { splitDropCap } from "./drop-cap";
import { EntityRow } from "./entity-chip";
import { IdeaCards } from "./idea-cards";
import { PassageReader } from "./passage-reader";
import { ProseText } from "./prose-text";
import { ReadingSurface } from "./reading-surface";
import { Quiz } from "@/components/progress/quiz";
import { ReadMark, ReadTracker } from "@/components/progress/reading";
import { ideaCardArt } from "@/lib/card-art";
import { claimSourceIds } from "@/lib/content/read";
import type { Book, KeyIdea } from "@/lib/content/schema";
import {
  factView,
  ideaQuiz,
  quizView,
  sourcesById,
  taggedEntities,
  thenNowViews,
  visibleFacts,
  visibleReference,
} from "@/lib/content/site-content";
import { factsForIdea } from "@/lib/did-you-know";
import { chipParagraphs } from "@/lib/then-now";

/**
 * One key idea, read: its header, the cards (with Then & Now chips and
 * "Go deeper"), who and what it mentions, its quiz and a Did You Know.
 * Shared by the idea page (/read/[book]/[idea]) and focus reading
 * (/read/[book]/open/[idea]) so the two never drift apart.
 */
/** "In this idea", grouped as on the opened book's people-and-places page. */
const GROUPS = [
  ["person", "Key players"],
  ["place", "Places"],
  ["object", "Objects"],
  ["theme", "Key concepts"],
] as const;

export function IdeaReading({
  book,
  idea,
  afterTitle,
  withQuiz = true,
}: {
  book: Book;
  idea: KeyIdea;
  /** Under the title, e.g. the Path bridge on the idea page. */
  afterTitle?: ReactNode;
  /** Show the quiz after the cards. Focus reading asks it one question at a
   * time as its own step instead (FocusIdeaFlow). */
  withQuiz?: boolean;
}) {
  const arc = book.arcs.find((a) => a.id === idea.arc);
  const entities = taggedEntities(idea.tags);
  const sources = sourcesById(claimSourceIds(idea.claims));
  const quiz = withQuiz ? ideaQuiz(book.id, idea.id) : undefined;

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
    <ProseText key={i} segments={chipped[i]} views={views} idPrefix={idea.id} />
  );
  const deeperAt = idea.body.length;
  const facts = factsForIdea(visibleFacts(), idea).map(factView);

  return (
    <>
      <article className="mt-6">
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
            {afterTitle}
          </header>
        </ReadingSurface>

        {/* Reading credit counts while the cards are on screen. */}
        <ReadTracker idea={idea.id} book={book.id}>
          <IdeaCards
            className="mt-6 max-w-3xl"
            idea={idea}
            chips={{
              body: idea.body.map((_, i) => chips(i)),
              deeper: idea.deeper.map((_, i) => chips(deeperAt + i)),
            }}
            art={ideaCardArt(book.id, idea.id, entities)}
            sources={sources}
            preloadFirst
          />
        </ReadTracker>

        {entities.length > 0 && (
          <section aria-labelledby="tagged" className="mt-10 max-w-3xl">
            <h2
              id="tagged"
              className="font-sans text-xs font-semibold tracking-[0.14em] text-fg-muted uppercase"
            >
              In this idea
            </h2>
            <div className="mt-(--space-3) grid gap-x-(--space-6) gap-y-(--space-5) sm:grid-cols-2">
              {GROUPS.map(([kind, label]) => {
                const here = entities.filter((e) => e.kind === kind);
                if (here.length === 0) return null;
                return (
                  <section key={kind} aria-label={label}>
                    <h3 className="type-ui-overline text-ink-muted">{label}</h3>
                    <ul className="mt-(--space-2) space-y-(--space-1)">
                      {here.map((e) => (
                        <li key={e.id}>
                          <EntityRow entity={e} />
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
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
    </>
  );
}
