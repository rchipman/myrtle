import type { Metadata } from "next";
import { canonical, describe } from "@/lib/seo";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { DropCapParagraph } from "@/components/myrtle/drop-cap";
import { IdeaCardFlow } from "@/components/myrtle/idea-card-flow";
import { IdeaPage, PagePicture } from "@/components/myrtle/idea-page-parts";
import { ideaProse } from "@/components/myrtle/idea-prose";
import { IdeaSourcesPage } from "@/components/myrtle/idea-sources-page";
import { QuoteStack } from "@/components/myrtle/quote-block";
import { ViewRecorder } from "@/components/progress/reading";
import { EscapeTo } from "@/components/shell/escape-to";
import { formatRef, isValidRef } from "@/lib/bible/reference";
import { quoteExtras } from "@/lib/content/quote-listen";
import { displayFace } from "@/lib/card-faces";
import { ideaCardArt } from "@/lib/card-art";
import { citedPages, ideaSources } from "@/lib/content/idea-sources";
import { neighbours } from "@/lib/content/read";
import {
  cardFaces,
  ideaQuiz,
  quizView,
  taggedEntities,
  visibleBook,
  visibleBooks,
  visibleIdeas,
} from "@/lib/content/site-content";
import { questionVoices } from "@/lib/content/question-clips";
import { stripEmphasis } from "@/lib/emphasis";
import { ideaPictures } from "@/lib/idea-art";
import { backdropOf } from "@/components/myrtle/art-swap";
import { quoteSlot } from "@/lib/idea-cards";
import { prerenderFew } from "@/lib/prerender";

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
}: PageProps<"/read/[book]/open/[idea]">): Promise<Metadata> {
  const p = await params;
  const found = find(p.book, p.idea);
  return found
    ? {
        title: `${found.idea.title} · ${found.book.title}`,
        description: describe(stripEmphasis(found.idea.body[0])),
        // the open-book test shows the same idea: the idea page is the one
        ...canonical(`/read/${found.book.id}/${found.idea.id}`),
      }
    : {};
}

/** Lets `notFound()` return a real 404 status (see /read/[book]). */
export const instant = false;

/**
 * One key idea read as a card, a page at a time (IdeaCardFlow): the opening
 * page, a page for each paragraph of the body and of "More to know", each with
 * its picture (content/art/ideas.json, else the idea's illustrated tiles,
 * else a placeholder) and the passages quoted beside it, a page of its
 * sources, then the idea's questions and the card to collect. X or Escape goes back to the book.
 */
export default async function Page({
  params,
}: PageProps<"/read/[book]/open/[idea]">) {
  const p = await params;
  const found = find(p.book, p.idea);
  if (!found) notFound();
  const { book, ideas, idea } = found;
  const { next } = neighbours(ideas, idea.id);
  const open = `/read/${book.id}/open`;
  // Back where the card was opened from (came-from.tsx); opened straight
  // from a link elsewhere, the idea's own page.
  const leave = `/read/${book.id}/${idea.id}`;
  const at = ideas.findIndex((i) => i.id === idea.id) + 1;

  const { notes, sources } = ideaSources(idea);
  const prose = ideaProse(idea, idea.id, notes);
  const slots = ideaPictures(book.id, idea.id, idea.whereToRead);
  const tiles = ideaCardArt(book.id, idea.id, taggedEntities(idea.tags)).tiles;
  const picture = (n: number, preload = false, wide = false) => {
    const slot = slots[n];
    // Without a manifest entry, the idea's own tiles stand in, in turn.
    const tile = slot?.image ? undefined : tiles[n % Math.max(tiles.length, 1)];
    // only a picture there is: the page closes up without one
    return slot?.image || tile ? (
      <PagePicture slot={slot} tile={tile} preload={preload} wide={wide} />
    ) : null;
  };

  // Passages that fall on the same page read as one (QuoteStack).
  const quotes = (page: number) => {
    const here = idea.quotes.flatMap((q, i) =>
      quoteSlot(i, idea.body.length) === page
        ? [
            {
              ref: isValidRef(q.ref) ? formatRef(q.ref) : q.ref,
              translation: q.translation,
              text: q.text,
              ...quoteExtras(q),
            },
          ]
        : [],
    );
    return here.length ? <QuoteStack className="mt-5" quotes={here} /> : null;
  };

  const pages: ReactNode[] = [
    ...prose.body.map((text, i) => (
      <IdeaPage key={`b${i}`} picture={picture(i + 1, i === 0)}>
        <div className="prose-myrtle">
          {i === 0 ? (
            <DropCapParagraph rest={text}>{idea.body[0]}</DropCapParagraph>
          ) : (
            <p>{text}</p>
          )}
        </div>
        {quotes(i)}
      </IdeaPage>
    )),
    ...prose.deeper.map((text, i) => (
      <IdeaPage key={`d${i}`} picture={picture(idea.body.length + i + 1)}>
        {i === 0 && <p className="mb-2 type-kicker text-ink">More to know</p>}
        <div className="prose-myrtle">
          <p>{text}</p>
        </div>
      </IdeaPage>
    )),
  ];
  // after the reading, before the questions (idea-inline-sources)
  const sourcesPage = sources.length > 0 ? pages.length + 1 : undefined;
  if (sourcesPage)
    pages.push(
      <IdeaSourcesPage
        key="sources"
        sources={sources}
        notes={notes}
        pages={citedPages(idea)}
        ideaHref={leave}
      />,
    );

  const quiz = ideaQuiz(book.id, idea.id);
  const face = cardFaces().find(
    (f) => f.idea === idea.id && f.book === book.id,
  );
  const overline = `${book.title} · idea ${at} of ${ideas.length}`;
  const questions = quiz?.questions.length ?? 0;

  const opening = (
    <IdeaPage picture={picture(0, true, true)} stacked>
      <p className="type-kicker text-ink">
        Idea {at} of {ideas.length} in {book.title}
      </p>
      <h1 className="mt-1 type-headline-l text-balance">{idea.title}</h1>
      <p className="mt-3 type-ui-caption text-ink-muted">
        {pages.length} short pages
        {questions > 0 &&
          `, then ${questions} ${questions === 1 ? "question" : "questions"}`}
        {face && " and a card to collect"}.
      </p>
    </IdeaPage>
  );

  return (
    <>
      <EscapeTo href={leave} back />
      <ViewRecorder
        kind="idea"
        id={`${book.id}/${idea.id}`}
        title={idea.title}
        href={`/read/${book.id}/${idea.id}`}
      />
      <IdeaCardFlow
        idea={idea.id}
        book={book.id}
        bookTitle={book.title}
        overline={overline}
        opening={opening}
        pages={pages}
        quiz={quiz && quizView(quiz)}
        voices={
          quiz &&
          questionVoices(
            quiz.questions.map((q) => ({ quiz: quiz.id, id: q.id })),
          )
        }
        face={face && displayFace(face)}
        leave={leave}
        next={next && { href: `${open}/${next.id}`, title: next.title }}
        finish={{
          href: `/read/${book.id}#idea-${idea.id}`,
          title: `Back to ${book.title}`,
        }}
        readMore={`/read/${book.id}/${idea.id}`}
        sources={sources}
        sourcesPage={sourcesPage}
        backdrops={Array.from({ length: pages.length + 1 }, (_, n) =>
          // the Sources page keeps the last reading page's picture
          backdropOf(slots[n === sourcesPage ? n - 1 : n]?.image),
        )}
      />
    </>
  );
}
