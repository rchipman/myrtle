import { ideaHref, ideaPageHref } from "@/lib/idea-href";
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
import { ChapterInvitation } from "@/components/myrtle/read-it-in-scripture";
import { SourcesSheet } from "@/components/myrtle/sources-sheet";
import { ViewRecorder } from "@/components/progress/reading";
import { EscapeTo } from "@/components/shell/escape-to";
import { chapterLabel, formatRef, isValidRef } from "@/lib/bible/reference";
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
import { curl } from "@/lib/curly";
import { deckPlaces, readingTitles } from "@/lib/idea-deck";
import { quotesTogether } from "@/lib/idea-quotes";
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
        ...canonical(ideaPageHref(found.book.id, found.idea.id)),
      }
    : {};
}

/** Lets `notFound()` return a real 404 status (see /read/[book]). */
export const instant = false;

/**
 * One key idea read as a card, a page at a time (IdeaCardFlow): the opening
 * page, a page for each paragraph of the body and of `deeper`, each with its
 * title (readingTitles) and its picture (content/art/ideas.json, else the idea's illustrated tiles, else
 * none), all its verses together, the invitation to read the chapter, a page
 * of its sources (the order in lib/idea-deck.ts), then the idea's card and
 * the questions that level it up. X or Escape goes back to the book.
 */
export default async function Page({
  params,
}: PageProps<"/read/[book]/open/[idea]">) {
  const p = await params;
  const found = find(p.book, p.idea);
  if (!found) notFound();
  const { book, ideas, idea } = found;
  const { next } = neighbours(ideas, idea.id);
  // Back where the card was opened from (came-from.tsx); opened straight
  // from a link elsewhere, the idea's own page.
  const leave = ideaPageHref(book.id, idea.id);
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

  // All its verses, on one page once the idea is told.
  const quotes = quotesTogether(idea.quotes).map((q) => ({
    ref: isValidRef(q.ref) ? formatRef(q.ref) : q.ref,
    translation: q.translation,
    text: q.text,
    ...quoteExtras(q),
  }));
  const passages = idea.whereToRead.map((ref) =>
    isValidRef(ref) ? formatRef(ref) : ref,
  );
  const chapter = idea.whereToRead[0] && chapterLabel(idea.whereToRead[0]);
  const line = idea.opening ?? idea.card?.summary;

  const titles = readingTitles(idea);
  const reading = [
    ...prose.body.map((text, i) => (
      <Reading key={`b${i}`} picture={picture(i + 1, i === 0)}>
        <Head>{titles[i]}</Head>
        <div className="prose-myrtle">
          {i === 0 ? (
            <DropCapParagraph rest={text}>{idea.body[0]}</DropCapParagraph>
          ) : (
            <p>{text}</p>
          )}
        </div>
      </Reading>
    )),
    ...prose.deeper.map((text, i) => (
      <Reading key={`d${i}`} picture={picture(idea.body.length + i + 1)}>
        <Head>{titles[idea.body.length + i]}</Head>
        <div className="prose-myrtle">
          <p>{text}</p>
        </div>
      </Reading>
    )),
  ];
  const places = deckPlaces(idea.id, {
    reading: reading.length,
    verses: quotes.length > 0,
    chapter: !!chapter,
    sources: sources.length > 0,
  });
  const versesTitle = quotes.length === 1 ? "The verse" : "The verses";
  const after: Record<string, ReactNode> = {
    verses: (
      <IdeaPage middle>
        <Head>{versesTitle}</Head>
        <QuoteStack plain className="mt-(--space-4)" quotes={quotes} />
      </IdeaPage>
    ),
    chapter: chapter && <ChapterInvitation refs={passages} chapter={chapter} />,
    // before the questions (idea-inline-sources)
    sources: (
      <IdeaSourcesPage
        sources={sources}
        notes={notes}
        pages={citedPages(idea)}
        ideaHref={leave}
      />
    ),
  };
  const afterTitles: Record<string, string> = {
    verses: versesTitle,
    chapter: "Read the chapter",
    sources: "Sources",
  };
  const pages = places.map((p, i) => ({
    ...p,
    title: titles[i] ?? afterTitles[p.id],
    content: reading[i] ?? after[p.id],
    ...(p.id === "chapter" && { invites: true }),
  }));
  const sourcesPage = places.findIndex((p) => p.id === "sources") + 1;

  const quiz = ideaQuiz(book.id, idea.id);
  const face = cardFaces().find(
    (f) => f.idea === idea.id && f.book === book.id,
  );
  const overline = `${book.title} · idea ${at} of ${ideas.length}`;

  const opening = (
    <IdeaPage picture={picture(0, true, true)} stacked>
      <p className="type-kicker text-ink">{passages[0] ?? book.title}</p>
      <h1 className="mt-1 type-headline-l text-balance">{curl(idea.title)}</h1>
      {line && (
        <p className="mx-auto mt-(--space-3) max-w-[30rem] type-lead text-pretty text-ink-muted">
          {curl(stripEmphasis(line))}
        </p>
      )}
      <SourcesSheet sources={sources} />
    </IdeaPage>
  );

  return (
    <>
      <EscapeTo href={leave} back />
      <ViewRecorder
        kind="idea"
        id={`${book.id}/${idea.id}`}
        title={idea.title}
        href={leave}
      />
      <IdeaCardFlow
        idea={idea.id}
        book={book.id}
        bookTitle={book.title}
        title={idea.title}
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
        next={
          next && {
            href: ideaHref(book.id, next.id),
            title: curl(next.title),
          }
        }
        finish={{
          href: `/read/${book.id}#idea-${idea.id}`,
          title: `Back to ${book.title}`,
        }}
        readMore={leave}
        sourcesPage={sourcesPage || undefined}
        backdrops={Array.from({ length: pages.length + 1 }, (_, n) =>
          // the pages after the reading keep its last picture
          backdropOf(slots[Math.min(n, reading.length)]?.image),
        )}
      />
    </>
  );
}

/** A page's heading, over its words. */
const Head = ({ children }: { children: ReactNode }) => (
  <h3 className="mb-(--space-3) type-headline-m text-balance">{children}</h3>
);

/** A page of the idea: beside its picture, or in the middle without one. */
const Reading = ({
  picture,
  children,
}: {
  picture: ReactNode;
  children: ReactNode;
}) => (
  <IdeaPage picture={picture} middle={!picture}>
    {children}
  </IdeaPage>
);
