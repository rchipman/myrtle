import type { Metadata } from "next";
import {
  article,
  breadcrumbs,
  canonical,
  describe,
  ideaTitle,
} from "@/lib/seo";
import { contentDates } from "@/lib/content-dates";
import Image from "@/components/myrtle/media-image";
import Link from "@/components/myrtle/link";
import { notFound } from "next/navigation";
import { DidYouKnowCard } from "@/components/home/did-you-know-card";
import { EntityRow } from "@/components/myrtle/entity-chip";
import { PagePicture } from "@/components/myrtle/idea-page-parts";
import { ClaimLine } from "@/components/myrtle/claim-line";
import { SourcesList } from "@/components/myrtle/sources-list";
import { ideaSources } from "@/lib/content/idea-sources";
import { evidenceOrder } from "@/lib/content/footnotes";
import { QuoteBlock } from "@/components/myrtle/quote-block";
import { ReadItInScripture } from "@/components/myrtle/read-it-in-scripture";
import { PathBridge } from "@/components/path/path-bridge";
import { IdeaStart } from "@/components/progress/idea-start";
import { ViewRecorder } from "@/components/progress/reading";
import { ArrowLeft, ChevronDown, Library } from "lucide-react";
import { BookJump } from "@/components/myrtle/book-jump";
import { verseLink } from "@/lib/bible/verse-link";
import { chapterLabel, formatRef, isValidRef } from "@/lib/bible/reference";
import { quoteExtras } from "@/lib/content/quote-listen";
import { ideaCardArt } from "@/lib/card-art";
import { arcsWithIdeas, neighbours } from "@/lib/content/read";
import {
  factView,
  ideaQuiz,
  journeyCatalog,
  taggedEntities,
  visibleBook,
  visibleBooks,
  visibleFacts,
  visibleIdeas,
} from "@/lib/content/site-content";
import { factsForIdea } from "@/lib/did-you-know";
import { stripEmphasis } from "@/lib/emphasis";
import { ideaPageArt } from "@/lib/idea-art";
import { IdeaNeighbour } from "@/components/myrtle/idea-neighbour";
import { bookArt } from "@/lib/book-art";
import { bookSketchSrc } from "@/components/myrtle/era-sketch";
import { prerenderFew } from "@/lib/prerender";
import { PANEL_FLOATING } from "@/lib/ui";
import { cn } from "@/lib/cn";

/** "In this idea", grouped as on the opened book's people-and-places page. */
const GROUPS = [
  ["person", "Key players"],
  ["place", "Places"],
  ["object", "Objects"],
  ["theme", "Key concepts"],
] as const;

/** Claims shown before "Show N more claims", and sources before theirs. */
const CLAIMS_SHOWN = 3;
const SOURCES_SHOWN = 5;

/** Rough reading pace for "about N minutes". */
const WORDS_PER_MINUTE = 200;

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
        ...canonical(`/read/${found.book.id}/${found.idea.id}`),
      }
    : {};
}

/**
 * An idea's front page (Rob, 2026-12-08: "these pages should not have the
 * entire idea in them"): what it covers, what to expect, the reader's
 * progress and a large button into the focus reading
 * (/read/[book]/open/[idea]), which holds the idea itself, its questions and
 * its card.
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
  const at = ideas.findIndex((i) => i.id === idea.id) + 1;
  const arc = book.arcs.find((a) => a.id === idea.arc);

  // what the focus reading holds: a page per paragraph, a page of its
  // sources, then the questions
  const { notes, sources } = ideaSources(idea);
  const claims = evidenceOrder(idea.claims);
  const pages =
    idea.body.length + idea.deeper.length + (sources.length > 0 ? 1 : 0);
  const words = [...idea.body, ...idea.deeper].join(" ").split(/\s+/).length;
  const minutes = Math.max(2, Math.round(words / WORDS_PER_MINUTE));
  const quiz = ideaQuiz(book.id, idea.id);
  const questions = quiz?.questions.length ?? 0;
  const catalog = journeyCatalog().books.find((b) => b.id === book.id);
  const hasCard = !!idea.card && !!quiz;

  // the highlights: the headings of its pages after the first
  const highlights = [idea.title, ...(idea.heads ?? [])].slice(
    idea.heads?.length ? 1 : 0,
  );
  const key = idea.quotes[idea.card?.quote ?? 0] ?? idea.quotes[0];
  const entities = taggedEntities(idea.tags);
  const facts = factsForIdea(visibleFacts(), idea).map(factView);

  // its first picture; else one of its tiles; else the book's own painting,
  // so the front page never shows an empty frame
  const own = ideaPageArt(book.id, idea.id).find((s) => s.image);
  const tile = own
    ? undefined
    : ideaCardArt(book.id, idea.id, entities).tiles[0];
  const slot = own ?? (tile ? undefined : bookArt(book.id, "hero"));

  return (
    <div className="relative isolate pb-16">
      <script
        {...article({
          headline: ideaTitle(
            idea.title,
            idea.whereToRead[0] && chapterLabel(idea.whereToRead[0]),
          ),
          description: describe(stripEmphasis(idea.opening ?? idea.body[0])),
          path: `${base}/${idea.id}`,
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
          [idea.title, `${base}/${idea.id}`],
        ])}
      />
      {/* the book's sketch across the whole width from under the era bar,
          faint, fading out before the highlights; gone with AI art off */}
      <div
        aria-hidden
        className="pointer-events-none absolute top-0 left-1/2 -z-10 -mt-(--space-6) h-[30rem] w-screen -translate-x-1/2 opacity-30 mask-b-from-30% mask-b-to-100% lg:-mt-(--space-7) dark:opacity-15 [html[data-ai-art=off]_&]:hidden"
      >
        {/* cropped to cover 30rem of height, so wider than a phone */}
        <Image
          src={bookSketchSrc(book.id)}
          alt=""
          fill
          sizes="max(100vw, 54rem)"
          className="object-cover object-[center_40%]"
        />
      </div>
      {/* No breadcrumb, as on the book's page: one way back, to this idea's
          place in the book, and the book's chapters and ideas to jump to */}
      <div className="flex flex-wrap items-center justify-between gap-x-(--space-4) gap-y-(--space-2) pt-(--space-5)">
        <Link
          href={`${base}#idea-${idea.id}`}
          className="group inline-flex items-center gap-1.5 font-sans text-sm text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <ArrowLeft
            aria-hidden
            className="size-4 transition-transform group-hover:-translate-x-0.5 motion-reduce:transition-none"
          />
          {book.title}
        </Link>
        <BookJump
          book={book.id}
          osis={book.osis}
          name={book.title}
          parts={arcsWithIdeas(book, ideas)
            .filter((g) => g.ideas.length > 0)
            .map((g) => ({
              title: g.arc.title,
              ideas: g.ideas.map((i) => ({
                id: i.id,
                title: i.title,
                href: `${base}/${i.id}`,
              })),
            }))}
        />
      </div>

      <ViewRecorder
        kind="idea"
        id={`${book.id}/${idea.id}`}
        title={idea.title}
        href={`${base}/${idea.id}`}
      />
      <article className="mt-6">
        <div className="grid grid-cols-1 gap-(--space-6) lg:grid-cols-[minmax(0,1fr)_22rem] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-(--space-7)">
          <div className="min-w-0">
            <p className="type-kicker text-ink">
              {book.title}
              {arc && ` · ${arc.title}`} · idea {at} of {ideas.length}
            </p>
            <h1 className="mt-2 font-read text-read-3 leading-read-tight font-medium text-balance">
              {idea.title}
            </h1>
            {idea.card?.summary && (
              <p className="mt-(--space-3) max-w-2xl font-read text-lg leading-relaxed text-pretty text-ink-muted">
                {idea.card.summary}
              </p>
            )}
            <PathBridge idea={idea.id} />
          </div>

          <div className="grid grid-cols-1 min-w-0 gap-(--space-5) md:grid-cols-2 md:gap-x-(--space-6) lg:col-start-1">
            {highlights.length > 0 && (
              <section aria-labelledby="highlights">
                <h2 id="highlights" className="type-ui-heading text-ink">
                  Highlights
                </h2>
                <ol className="mt-(--space-2) space-y-(--space-1) font-read text-lg leading-snug">
                  {highlights.map((h) => (
                    <li key={h} className="flex items-baseline gap-3">
                      <span
                        aria-hidden
                        className="size-1.5 shrink-0 translate-y-[-0.2em] rotate-45 rounded-[1px] bg-gilt"
                      />
                      {h}
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {key && (
              <section aria-labelledby="key-verse">
                <h2 id="key-verse" className="type-ui-heading text-ink">
                  The key verse
                </h2>
                <QuoteBlock
                  className="mt-(--space-2)"
                  quote={{
                    ref: isValidRef(key.ref) ? formatRef(key.ref) : key.ref,
                    translation: key.translation,
                    text: key.text,
                    ...quoteExtras(key),
                  }}
                />
              </section>
            )}

            <section aria-labelledby="where">
              <h2 id="where" className="type-ui-heading text-ink">
                Read it in the Bible
              </h2>
              {book.id === "ruth" && (
                <div className="mt-(--space-3)">
                  <ReadItInScripture refs={idea.whereToRead} />
                </div>
              )}
              <ul className="mt-(--space-2) flex flex-wrap gap-2 font-ui text-sm">
                {idea.whereToRead.map((ref) => {
                  const to = verseLink(ref);
                  const label = isValidRef(ref) ? formatRef(ref) : ref;
                  return (
                    <li key={ref}>
                      {to ? (
                        <Link
                          href={to.href}
                          className="inline-flex min-h-9 items-center rounded-full border border-rule px-3 hover:border-ink focus-visible:outline-2 focus-visible:outline-focus"
                        >
                          {label}
                        </Link>
                      ) : (
                        <span className="inline-flex min-h-9 items-center px-3">
                          {label}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>

          {/* the way in, floated right beside the summary (Rob, 2026-12-08) */}
          <aside
            aria-label="Start this idea"
            className={cn(
              PANEL_FLOATING,
              "overflow-hidden bg-surface-raised/90 backdrop-blur-[2px] max-lg:row-start-2 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1",
            )}
          >
            {(slot?.image || tile) && (
              <PagePicture
                slot={slot}
                tile={tile}
                preload
                className="[&>div]:aspect-[16/9] [&>div]:rounded-none [&_figcaption]:px-4 [&_figcaption]:pt-2"
              />
            )}
            <div className="p-4 pt-3">
              <h2 className="type-ui-heading text-ink">What to expect</h2>
              <dl className="mt-2 grid grid-cols-4 gap-1.5 font-ui">
                <Stat n={pages} label={pages === 1 ? "page" : "pages"} />
                <Stat n={minutes} label="minutes" />
                {questions > 0 && (
                  <Stat
                    n={questions}
                    label={questions === 1 ? "question" : "questions"}
                  />
                )}
                {hasCard && <Stat n={1} label="card" />}
              </dl>
              <div className="mt-3">
                <IdeaStart
                  idea={idea.id}
                  href={`${base}/open/${idea.id}`}
                  catalog={catalog}
                  full
                  quiz={
                    quiz && {
                      id: quiz.id,
                      questions: quiz.questions.map((q) => q.id),
                    }
                  }
                />
              </div>
              {(claims.length > 0 || sources.length > 0) && (
                <p className="mt-2 text-center">
                  <a
                    href={claims.length > 0 ? "#evidence" : "#sources"}
                    className="inline-flex min-h-9 items-center gap-1.5 type-ui-caption text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  >
                    <Library aria-hidden className="size-3.5" />
                    <span className="link-underline">
                      {[
                        claims.length > 0 &&
                          count(claims.length, "claim", "claims"),
                        sources.length > 0 &&
                          count(sources.length, "source", "sources"),
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </span>
                  </a>
                </p>
              )}
            </div>
          </aside>
        </div>

        <div className="mt-(--space-7) grid max-w-3xl gap-(--space-6)">
          {entities.length > 0 && (
            <section aria-labelledby="tagged">
              <h2 id="tagged" className="type-ui-heading text-ink">
                In this idea
              </h2>
              <div className="mt-(--space-3) grid grid-cols-1 gap-x-(--space-6) gap-y-(--space-5) sm:grid-cols-2">
                {GROUPS.map(([kind, label]) => {
                  const here = entities.filter((e) => e.kind === kind);
                  if (here.length === 0) return null;
                  return (
                    <section key={kind} aria-label={label}>
                      <h3 className="type-ui-caption text-ink-muted">
                        {label}
                      </h3>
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

          {claims.length > 0 && (
            <section aria-labelledby="evidence" className="scroll-mt-24">
              <div className="flex items-baseline justify-between gap-4">
                <h2 id="evidence" className="type-ui-heading text-ink">
                  Evidence
                </h2>
                <span className="type-ui-caption text-ink-muted">
                  {count(claims.length, "claim", "claims")}
                </span>
              </div>
              <p className="mt-1 type-ui-caption text-ink-muted">
                Each claim says how sure we can be. The small numbers are its
                sources, listed below, and match the numbers in the idea’s own
                pages.
              </p>
              <ul className="mt-(--space-3) divide-y divide-rule">
                {claims.slice(0, CLAIMS_SHOWN).map((c) => (
                  <li key={c.text} className="py-4 first:pt-0">
                    <ClaimLine claim={c} notes={notes} />
                  </li>
                ))}
              </ul>
              {claims.length > CLAIMS_SHOWN && (
                <details className="group border-t border-rule">
                  <summary className="inline-flex min-h-9 cursor-pointer list-none items-center gap-1 type-ui-label text-ink-muted hover:text-ink group-open:hidden">
                    Show {claims.length - CLAIMS_SHOWN} more{" "}
                    {claims.length - CLAIMS_SHOWN === 1 ? "claim" : "claims"}
                    <ChevronDown aria-hidden className="size-4" />
                  </summary>
                  <ul className="divide-y divide-rule">
                    {claims.slice(CLAIMS_SHOWN).map((c) => (
                      <li key={c.text} className="py-4">
                        <ClaimLine claim={c} notes={notes} />
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </section>
          )}

          {sources.length > 0 && (
            <section
              id="sources"
              aria-labelledby="sources-heading"
              className="scroll-mt-24 border-t border-rule pt-(--space-5)"
            >
              <div className="mb-2 flex items-baseline justify-between gap-4">
                <h2 id="sources-heading" className="type-ui-heading text-ink">
                  Sources
                </h2>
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

          {facts.length > 0 && <DidYouKnowCard facts={facts} />}
        </div>
      </article>

      <nav
        aria-label="Ideas in this book"
        className="mt-(--space-8) grid grid-cols-1 gap-(--space-3) border-t border-rule pt-(--space-5) sm:grid-cols-2"
      >
        {prev ? (
          <IdeaNeighbour
            dir="prev"
            href={`${base}/${prev.id}`}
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
            href={`${base}/${next.id}`}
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

const count = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <div className="rounded-lg bg-surface-sunken/60 px-2 py-1.5 text-center">
      <dt className="sr-only">{label}</dt>
      <dd>
        <span className="block font-read text-xl leading-none text-ink">
          {n}
        </span>
        <span className="mt-1 block text-xs text-ink-muted">{label}</span>
      </dd>
    </div>
  );
}

/** A neighbouring idea's own painting, or the book's. */
function neighbourArt(book: string, idea: string) {
  return (
    ideaPageArt(book, idea).find((x) => x.image)?.image ??
    bookArt(book, "hero")?.image
  );
}
