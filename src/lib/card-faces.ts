/**
 * Collectible card faces (docs/plans/card-collection.md): what a card shows and
 * what a milestone review asks about it. Pure, so it can be tested without the
 * content loader; `cardFaces()` in lib/content/site-content builds them for
 * every visible idea.
 */
import { ideaHref } from "@/lib/idea-href";
import { formatRef, isValidRef } from "@/lib/bible/reference";
import type { QuizView } from "@/components/progress/quiz";
import type { KeyIdea, Quote, Translation } from "@/lib/content/schema";
import type { CardFace } from "@/lib/progress/milestone-review";
import type { CardImage, IdeaArt } from "./idea-cards";
import type { SpeechSegment } from "./speech";

export type CardFaceView = CardFace & {
  /** The arc's title, for "Ruth · At the threshing floor". */
  arcTitle?: string;
  translation: Translation;
  /** Tile 1 of the idea's sheet, else the first tagged portrait, else none. */
  image?: CardImage;
};

/** A face without its quiz questions: all the shelf and the card need. */
export type CardFaceDisplay = Omit<CardFaceView, "questions">;

/** The art a card face takes: the idea's first tile, else its fallback portrait. */
export const faceImage = (art: IdeaArt): CardImage | undefined =>
  art.tiles[0] ?? art.portrait;

const refLabel = (ref: string) => (isValidRef(ref) ? formatRef(ref) : ref);

/**
 * One idea's card face, or null when the idea has no `card` or no quiz (it
 * can't be collected). The verse is `quotes[card.quote]`, verbatim.
 */
export function buildCardFace({
  book,
  idea,
  quiz,
  art,
  speech,
}: {
  /** Splits the verse for the words of God and Jesus (`quoteSegments`, server-side). */
  speech?: (quote: Quote) => SpeechSegment[] | undefined;
  book: {
    id: string;
    title: string;
    arcs: Array<{ id: string; title: string }>;
  };
  idea: Pick<KeyIdea, "id" | "arc" | "title" | "quotes" | "card">;
  quiz: Pick<QuizView, "id" | "questions"> | undefined;
  art?: IdeaArt;
}): CardFaceView | null {
  if (!idea.card || !quiz || quiz.questions.length === 0) return null;
  const quote = idea.quotes[idea.card.quote] ?? idea.quotes[0];
  const image = art ? faceImage(art) : undefined;
  const segments = speech?.(quote);
  return {
    idea: idea.id,
    book: book.id,
    bookTitle: book.title,
    arcTitle: book.arcs.find((a) => a.id === idea.arc)?.title,
    title: idea.title,
    summary: idea.card.summary,
    verse: {
      text: quote.text,
      refLabel: refLabel(quote.ref),
      ref: quote.ref,
      ...(segments && { segments }),
    },
    translation: quote.translation,
    href: ideaHref(book.id, idea.id),
    questions: quiz.questions.map((q) => ({ ...q, quiz: quiz.id })),
    ...(image ? { image } : {}),
  };
}

/** Drops the quiz questions before faces go to a page that only shows them. */
export function displayFace(face: CardFaceView): CardFaceDisplay {
  const rest: Partial<CardFaceView> = { ...face };
  delete rest.questions;
  return rest as CardFaceDisplay;
}
