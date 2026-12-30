import { ideaHref, ideaPageHref } from "@/lib/idea-href";
import type { Metadata } from "next";
import {
  article,
  breadcrumbs,
  canonical,
  describe,
  ideaTitle,
} from "@/lib/seo";
import { contentDates } from "@/lib/content-dates";
import { Fragment, type ReactNode } from "react";
import Link from "@/components/myrtle/link";
import { notFound } from "next/navigation";
import { Disclosure } from "@/components/myrtle/disclosure";
import { DraftBadge } from "@/components/myrtle/draft-badge";
import { DropCapParagraph } from "@/components/myrtle/drop-cap";
import { EntityRow } from "@/components/myrtle/entity-chip";
import { PagePicture } from "@/components/myrtle/idea-page-parts";
import { ClaimLine } from "@/components/myrtle/claim-line";
import { SourcesList } from "@/components/myrtle/sources-list";
import { ideaSources } from "@/lib/content/idea-sources";
import { evidenceOrder } from "@/lib/content/footnotes";
import { ideaProse } from "@/components/myrtle/idea-prose";
import {
  OVER_RUNNING_LINE,
  PrintedFoot,
  PrintedQuestions,
  PrintedRunningLine,
  PrintedSources,
  sentence,
} from "@/components/myrtle/idea-print";
import { PrintButton, PrintInParchment } from "@/components/myrtle/print-page";
import { QuoteStack } from "@/components/myrtle/quote-block";
import { ReadItInScripture } from "@/components/myrtle/read-it-in-scripture";
import { PathBridge } from "@/components/path/path-bridge";
import { ReturnFrame } from "@/components/path/return-bar";
import { IdeaStart } from "@/components/progress/idea-start";
import { ViewRecorder } from "@/components/progress/reading";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { chapterLabel, formatRef, isValidRef } from "@/lib/bible/reference";
import { quoteExtras } from "@/lib/content/quote-listen";
import { ideaCardArt } from "@/lib/card-art";
import { neighbours } from "@/lib/content/read";
import {
  ideaQuiz,
  journeyCatalog,
  quizView,
  taggedEntities,
  visibleBook,
  visibleBooks,
  visibleIdeas,
} from "@/lib/content/site-content";
import { curl } from "@/lib/curly";
import { MORE_TO_KNOW } from "@/lib/idea-deck";
import { stripEmphasis } from "@/lib/emphasis";
import { quotesTogether } from "@/lib/idea-quotes";
import { ideaPageArt } from "@/lib/idea-art";
import { IdeaNeighbour } from "@/components/myrtle/idea-neighbour";
import { bookArt } from "@/lib/book-art";
import { prerenderFew } from "@/lib/prerender";
import { cn } from "@/lib/cn";

/** The names under The idea's label, in this order; the heading names only
 * the kinds this idea has ("People and places", "Places and objects"). */
const KINDS = [
  ["person", "people"],
  ["place", "places"],
  ["object", "objects"],
] as const;

/** Claims shown before "Show N more claims", and sources before theirs. */
const CLAIMS_SHOWN = 3;
const SOURCES_SHOWN = 5;
/** A claim's row. On paper none splits, and none stands alone at the end of
 * one sheet or the top of the next (first: and last: below). */
const CLAIM = "py-4 handout:break-inside-avoid handout:pt-0 handout:pb-[5pt]";

/** With Cache Components a dynamic route needs at least one param; a placeholder 404s. */
export function generateStaticParams() {
  const params = visibleBooks().flatMap((b) =>
    visibleIdeas(b.id).map((i) => ({ book: b.id, idea: i.id })),
  );
  return params.length > 0
    ? prerenderFew(params)
    : [{ book: "__none__", idea: "__none__" }];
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
        title: ideaTitle(
          found.idea.title,
          found.idea.whereToRead[0] && chapterLabel(found.idea.whereToRead[0]),
        ),
        description: describe(
          stripEmphasis(found.idea.opening ?? found.idea.body[0]),
        ),
        ...canonical(ideaPageHref(found.book.id, found.idea.id)),
      }
    : {};
}

/**
 * A key idea whole on one page, laid out as a study page (idea-one-page; Rob,
 * 2026-12-28: "a non deck version of the key idea as well for revewing?
 * basically a print version but also accessible on the web"): the idea's text,
 * its verses, the way into the passage, its claims and sources, and its
 * questions with each answer folded. Section labels stand in the left column
 * on wide screens and above on a phone. Reading here never earns the card;
 * that stays in the deck (/read/[book]/open/[idea]), which Start this idea
 * opens.
 *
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

  const { prev, next } = neighbours(ideas, idea.id);
  const base = `/read/${book.id}`;
  const here = ideaPageHref(book.id, idea.id);
  const at = ideas.findIndex((i) => i.id === idea.id) + 1;

  const { notes, sources } = ideaSources(idea);
  const prose = ideaProse(idea, idea.id, notes);
  const claims = evidenceOrder(idea.claims);
  const quiz = ideaQuiz(book.id, idea.id);
  const questions = quiz ? quizView(quiz).questions : [];
  const catalog = journeyCatalog().books.find((b) => b.id === book.id);
  const passages = idea.whereToRead.map((ref) =>
    isValidRef(ref) ? formatRef(ref) : ref,
  );
  const chapter = idea.whereToRead[0] && chapterLabel(idea.whereToRead[0]);
  const opening = idea.opening ?? idea.card?.summary;

  const quotes = quotesTogether(idea.quotes).map((q) => ({
    ref: isValidRef(q.ref) ? formatRef(q.ref) : q.ref,
    translation: q.translation,
    text: q.text,
    ...quoteExtras(q),
  }));

  const entities = taggedEntities(idea.tags);
  const kinds = KINDS.filter(([k]) => entities.some((e) => e.kind === k));
  const names = kinds.flatMap(([k]) => entities.filter((e) => e.kind === k));
  // beside the idea's text on wide screens; its own section on a phone
  const peopleName = listed(kinds.map(([, word]) => word));
  const people = names.length > 0 && (
    <ul className="space-y-(--space-1) handout:space-y-[7pt]">
      {names.map((e) => (
        <li key={e.id}>
          <EntityRow entity={e} />
        </li>
      ))}
    </ul>
  );

  // its first picture; else one of its tiles; else the book's own painting,
  // so the page never shows an empty frame
  const own = ideaPageArt(book.id, idea.id).find((s) => s.image);
  const tile = own
    ? undefined
    : ideaCardArt(book.id, idea.id, entities).tiles[0];
  const slot = own ?? (tile ? undefined : bookArt(book.id, "hero"));

  return (
    <div className="pb-16 print:pb-0">
      <script
        {...article({
          headline: ideaTitle(
            idea.title,
            idea.whereToRead[0] && chapterLabel(idea.whereToRead[0]),
          ),
          description: describe(stripEmphasis(idea.opening ?? idea.body[0])),
          path: here,
          image: neighbourArt(book.id, idea.id),
          dates: contentDates([
            `content/books/${book.id}/ideas/${idea.id}.json`,
          ]),
        })}
      />
      <script
        {...breadcrumbs([
          ["Books", "/read"],
          [book.title, base],
          [idea.title, here],
        ])}
      />
      {/* No breadcrumb, as on the book's page: one way back, to this idea's
          place in the book */}
      <Link
        href={`${base}#idea-${idea.id}`}
        className="group mt-(--space-3) inline-flex min-h-11 items-center gap-1.5 type-ui-label text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus print:hidden"
      >
        <ArrowLeft
          aria-hidden
          className="size-4 transition-transform group-hover:-translate-x-0.5 motion-reduce:transition-none"
        />
        {book.title}
      </Link>

      <ViewRecorder
        kind="idea"
        id={`${book.id}/${idea.id}`}
        title={idea.title}
        href={here}
      />
      <PrintInParchment />
      <ReturnFrame page={here} title={idea.title}>
        <article
          data-handout="idea"
          className="print:table print:w-full print:table-fixed"
        >
          <PrintedRunningLine
            title={idea.title}
            passage={passages[0] ?? book.title}
          />
          <div className="print:table-row-group">
            <div
              className={cn(
                OVER_RUNNING_LINE,
                "grid grid-cols-1 gap-(--space-5) pt-(--space-3) pb-(--space-6) lg:items-center lg:gap-x-(--space-7) lg:pt-(--space-5) lg:pb-(--space-7) handout:items-center handout:gap-[20pt] handout:pt-0 handout:pb-[14pt]",
                (slot?.image || tile) &&
                  "lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] handout:grid-cols-[minmax(0,1fr)_165pt]",
              )}
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="type-kicker text-ink">
                    {passages[0] ?? book.title}
                    <span className="print:hidden">
                      {" "}
                      · idea {at} of {ideas.length}
                    </span>
                  </p>
                  {idea.status === "draft" && (
                    <DraftBadge className="print:hidden" />
                  )}
                </div>
                <h1 className="mt-(--space-2) type-headline-l text-balance lg:type-headline-xl handout:mt-[4pt] handout:text-[28pt] handout:leading-[1.08]">
                  {idea.title}
                </h1>
                {opening && (
                  <p className="mt-(--space-3) max-w-[34rem] type-lead text-pretty text-ink-muted handout:mt-[6pt] handout:text-[12.5pt] handout:leading-[1.35]">
                    {curl(stripEmphasis(opening))}
                  </p>
                )}
                <div className="mt-(--space-5) print:hidden">
                  <IdeaStart
                    idea={idea.id}
                    href={ideaHref(book.id, idea.id)}
                    catalog={catalog}
                    quiz={
                      quiz && {
                        id: quiz.id,
                        questions: quiz.questions.map((q) => q.id),
                      }
                    }
                  >
                    <PrintButton />
                  </IdeaStart>
                </div>
              </div>
              {/* a row of its own: it arrives after the page, and in the centred
                column it moved Start this idea from under the pointer */}
              <div className="contents print:hidden">
                <PathBridge idea={idea.id} />
              </div>
              {(slot?.image || tile) && (
                <PagePicture
                  slot={slot}
                  tile={tile}
                  preload
                  sizes="(min-width: 64rem) 30rem, 100vw"
                  className="lg:col-start-2 lg:row-start-1 handout:col-start-2 handout:row-start-1 handout:[&_button]:hidden handout:[&_figcaption]:text-[7.5pt] handout:[&_figcaption]:leading-[1.35] [&>div]:aspect-[3/2]"
                />
              )}
            </div>

            <Part
              id="idea"
              name="The idea"
              long
              side={
                people && (
                  <>
                    <h3 className="mb-(--space-2) type-ui-heading text-ink print:hidden">
                      {peopleName}
                    </h3>
                    {people}
                  </>
                )
              }
            >
              <div className="prose-myrtle">
                {prose.body.map((text, i) => (
                  <Fragment key={i}>
                    {i > 0 && idea.heads?.[i - 1] && (
                      <Head>{idea.heads[i - 1]}</Head>
                    )}
                    {i === 0 ? (
                      <DropCapParagraph rest={text}>
                        {idea.body[0]}
                      </DropCapParagraph>
                    ) : (
                      <p>{text}</p>
                    )}
                  </Fragment>
                ))}
                {prose.deeper.length > 0 && (
                  <>
                    {!idea.deeperHeads && <Head>{MORE_TO_KNOW}</Head>}
                    {prose.deeper.map((text, i) => (
                      <Fragment key={i}>
                        {idea.deeperHeads?.[i] && (
                          <Head>{curl(idea.deeperHeads[i])}</Head>
                        )}
                        <p>{text}</p>
                      </Fragment>
                    ))}
                  </>
                )}
              </div>
            </Part>

            {quotes.length > 0 && (
              <Part
                id="verses"
                name={quotes.length === 1 ? "The verse" : "The verses"}
              >
                <QuoteStack plain quotes={quotes} />
              </Part>
            )}

            {chapter && (
              <Part id="passage" name="Read the passage">
                <div className="print:hidden">
                  <ReadItInScripture refs={passages} chapter={chapter} />
                </div>
                <p className="hidden font-reading text-[11pt] print:block">
                  {listed(passages)}
                </p>
              </Part>
            )}

            {people && (
              <Part
                id="people"
                name={peopleName}
                className="lg:hidden print:hidden!"
              >
                {people}
              </Part>
            )}

            {(claims.length > 0 || sources.length > 0) && (
              <Part
                id="evidence"
                name="How sure we are"
                long
                className={claims.length === 0 ? "print:hidden!" : undefined}
              >
                {claims.length > 0 && (
                  <>
                    <ul className="divide-y divide-rule handout:divide-y-0">
                      {claims.slice(0, CLAIMS_SHOWN).map((c) => (
                        <li
                          key={c.text}
                          className={cn(
                            CLAIM,
                            "first:pt-0 handout:first:break-after-avoid",
                          )}
                        >
                          <ClaimLine claim={c} notes={notes} />
                        </li>
                      ))}
                    </ul>
                    {claims.length > CLAIMS_SHOWN && (
                      <details className="group border-t border-rule handout:border-t-0">
                        <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1 type-ui-label text-ink-muted group-open:hidden hover:text-ink [&::-webkit-details-marker]:hidden">
                          Show {claims.length - CLAIMS_SHOWN} more{" "}
                          {claims.length - CLAIMS_SHOWN === 1
                            ? "claim"
                            : "claims"}
                          <ChevronDown aria-hidden className="size-4" />
                        </summary>
                        <ul className="divide-y divide-rule handout:divide-y-0">
                          {claims.slice(CLAIMS_SHOWN).map((c) => (
                            <li
                              key={c.text}
                              className={cn(
                                CLAIM,
                                "handout:last:break-before-avoid",
                              )}
                            >
                              <ClaimLine claim={c} notes={notes} />
                            </li>
                          ))}
                        </ul>
                      </details>
                    )}
                  </>
                )}
                {sources.length > 0 && (
                  <section
                    id="sources"
                    aria-labelledby="sources-heading"
                    className="mt-(--space-4) scroll-mt-24 print:hidden"
                  >
                    <div className="mb-2 flex items-baseline justify-between gap-4">
                      <h3
                        id="sources-heading"
                        className="type-ui-heading text-ink"
                      >
                        Sources
                      </h3>
                      <Link
                        href="/sources"
                        className="type-ui-caption text-ink-muted link-underline hover:text-ink"
                      >
                        How we choose them
                      </Link>
                    </div>
                    <SourcesList
                      sources={sources}
                      notes={notes}
                      heading={null}
                      limit={SOURCES_SHOWN}
                    />
                  </section>
                )}
              </Part>
            )}

            {sources.length > 0 && (
              <Part
                id="printed-sources"
                name="Sources"
                className="hidden print:block"
              >
                <PrintedSources sources={sources} notes={notes} />
              </Part>
            )}

            {questions.length > 0 && (
              <Part id="questions" name="Questions">
                <div className="hidden print:block">
                  <PrintedQuestions questions={questions} />
                </div>
                <div className="-mt-(--space-3) print:hidden">
                  {questions.map((q) => (
                    <Disclosure key={q.id} row title={q.prompt}>
                      <p className="max-w-measure-reading type-body-reading">
                        <strong className="font-semibold">
                          {sentence(q.choices[q.answer])}
                        </strong>{" "}
                        {q.explanation}
                      </p>
                    </Disclosure>
                  ))}
                </div>
              </Part>
            )}
            <PrintedFoot questions={questions} href={here} />
          </div>
        </article>
      </ReturnFrame>

      <nav
        aria-label="Ideas in this book"
        className="mt-(--space-5) grid grid-cols-1 gap-(--space-3) border-t border-rule pt-(--space-5) sm:grid-cols-2 print:hidden"
      >
        {prev ? (
          <IdeaNeighbour
            dir="prev"
            href={ideaHref(book.id, prev.id)}
            overline={`Previous · idea ${at - 1} of ${ideas.length}`}
            title={prev.title}
            summary={prev.card?.summary}
            art={neighbourArt(book.id, prev.id)}
          />
        ) : (
          <span className="max-sm:hidden" />
        )}
        {next ? (
          <IdeaNeighbour
            dir="next"
            href={ideaHref(book.id, next.id)}
            overline={`Next · idea ${at + 1} of ${ideas.length}`}
            title={next.title}
            summary={next.card?.summary}
            art={neighbourArt(book.id, next.id)}
          />
        ) : (
          <IdeaNeighbour
            dir="next"
            href={base}
            overline="The last idea in this book"
            title={`Back to ${book.title}`}
            summary={book.bigIdea}
            art={bookArt(book.id, "hero")?.image}
          />
        )}
      </nav>
    </div>
  );
}

/** "People", "People and places", "People, places and objects". */
function listed(words: string[]) {
  const last = words.at(-1) ?? "";
  const all =
    words.length > 1 ? `${words.slice(0, -1).join(", ")} and ${last}` : last;
  return all.charAt(0).toUpperCase() + all.slice(1);
}

/** A heading inside the idea's text. */
const Head = ({ children }: { children: ReactNode }) => (
  <h3 className="mt-(--space-5) mb-(--space-1) type-headline-s text-balance handout:mt-[9pt] handout:mb-0 handout:break-after-avoid handout:text-[12.5pt] handout:leading-[1.3] handout:font-semibold">
    {children}
  </h3>
);

/**
 * One section of the page under its own line: its label in the left column on
 * wide screens, with `side` under it there, and above the section on a phone.
 */
function Part({
  id,
  name,
  side,
  long = false,
  className,
  children,
}: {
  id: string;
  name: string;
  side?: ReactNode;
  /** On paper it may run over to the next sheet, between paragraphs or
   * claims; any other section moves there whole. */
  long?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn(
        "grid scroll-mt-24 grid-cols-1 gap-(--space-4) border-t border-rule py-(--space-5) lg:grid-cols-[18rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-(--space-8) lg:py-(--space-6)",
        // on paper the label column is the mock's, and all of it is one row:
        // over two, Chrome prints the next section on top of a run-over
        "handout:grid-cols-[118pt_minmax(0,1fr)] handout:grid-rows-[auto] handout:gap-x-[16pt] handout:gap-y-0 handout:border-t-[0.5pt] handout:py-[9pt]",
        // with a label alone it is no grid: a grid pushed to the next sheet
        // leaves its line behind on this one
        !side && "handout:relative handout:block handout:pl-[134pt]",
        !long && "handout:break-inside-avoid",
        className,
      )}
    >
      <h2
        id={id}
        className={cn(
          "scroll-mt-24 type-headline-m lg:type-headline-s handout:col-start-1 handout:row-start-1 handout:text-[14pt] handout:leading-[1.2]",
          !side && "handout:absolute handout:left-0 handout:w-[118pt]",
        )}
      >
        {name}
      </h2>
      <div className="max-w-[44rem] min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1 handout:col-start-2 handout:row-span-1 handout:row-start-1 handout:max-w-none">
        {children}
      </div>
      {side && (
        <div className="max-lg:hidden handout:col-start-1 handout:row-start-1 handout:mt-[30pt] handout:block">
          {side}
        </div>
      )}
    </section>
  );
}

/** A neighbouring idea's own painting, or the book's. */
function neighbourArt(book: string, idea: string) {
  return (
    ideaPageArt(book, idea).find((x) => x.image)?.image ??
    bookArt(book, "hero")?.image
  );
}
