import { bookArt, eraSketchSrc } from "@/lib/book-art";
import { BOOKS, bookSlug } from "@/lib/bible/books";
import { swapPart } from "@/components/myrtle/art-swap";
import { displayFace } from "@/lib/card-faces";
import { pathIndex, visiblePaths } from "@/lib/content/paths";
import {
  cardFaces,
  quizView,
  visibleBooks,
  visibleIdeas,
  visibleQuizzes,
} from "@/lib/content/site-content";
import { questionKey } from "@/lib/progress/rules";
import type {
  BookCoverArt,
  DeckStandins,
  ReviewQuestion,
} from "./journey-view";

/**
 * Every question that could come up for review, by question key. Served by
 * /api/journey/review and fetched only by the sections that use it (about
 * 1.5 MB; the site audit, 2026-12-09).
 */
export function reviewQuestions(): Record<string, ReviewQuestion> {
  const review: Record<string, ReviewQuestion> = {};
  for (const book of visibleBooks()) {
    const ideas = new Map(visibleIdeas(book.id).map((i) => [i.id, i.title]));
    for (const quiz of visibleQuizzes(book.id)) {
      const view = quizView(quiz);
      const where = quiz.idea
        ? {
            title: ideas.get(quiz.idea) ?? book.title,
            href: `/read/${book.id}/${quiz.idea}`,
          }
        : { title: `${book.title} review`, href: `/read/${book.id}` };
      for (const question of view.questions)
        review[questionKey(quiz.id, question.id)] = {
          quiz: { id: view.id, book: view.book, idea: view.idea },
          question,
          bookTitle: book.title,
          where,
        };
    }
  }
  return review;
}

/** Every card's face, for /api/journey/faces (about 0.5 MB). */
export function journeyFaces() {
  return cardFaces().map(displayFace);
}

/**
 * What every My Journey page is given. The pages are static: every reader
 * gets the same content and the browser fills in their own progress from
 * localStorage. The journey data, the review questions and the card faces
 * come from /api/journey routes, fetched once per tab, so each page carries
 * only the small parts (the site audit: /journey was 2.9 MB).
 */
export function journeyProps() {
  return {
    // each book's painting, for the hub's Books fan (Rob, 2026-12-07)
    covers: Object.fromEntries(
      visibleBooks().flatMap((b) => {
        const img = bookArt(b.id, "hero")?.image;
        return img
          ? [
              [
                b.id,
                {
                  src: img.src,
                  focus: img.focus,
                  ...swapPart(img),
                },
              ],
            ]
          : [];
      }),
    ) as Record<string, BookCoverArt>,
    // every book's deck-back stand-ins, written up or not (Rob, 2026-12-08)
    backs: Object.fromEntries(
      BOOKS.map((info) => {
        const id = bookSlug(info);
        const img = bookArt(id, "hero")?.image;
        const src = img?.swap?.src ?? img?.src;
        return [
          id,
          {
            sketch: eraSketchSrc(id),
            cc:
              src && !src.includes("/art/covers/")
                ? { src, focus: (img?.focus?.[0] ?? 0.5) * 100 }
                : undefined,
          },
        ];
      }),
    ) as Record<string, DeckStandins>,
    paths: visiblePaths().flatMap((p) => pathIndex(p.id) ?? []),
  };
}
