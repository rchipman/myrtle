import { bookArt, eraSketchSrc } from "@/lib/book-art";
import { BOOKS, bookSlug } from "@/lib/bible/books";
import { swapPart } from "@/components/myrtle/art-swap";
import { displayFace } from "@/lib/card-faces";
import { visiblePaths } from "@/lib/content/paths";
import {
  cardFaces,
  cardTitles,
  journeyAwards,
  journeyCatalog,
  journeyStations,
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
 * What every My Journey page is given. The pages are static: every reader
 * gets the same content (stations, awards, the questions that could come up
 * for review) and the browser fills in their own progress from localStorage.
 */
export function journeyProps() {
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
  return {
    data: {
      catalog: journeyCatalog(),
      stations: journeyStations(),
      awards: journeyAwards(),
      cardTitles: cardTitles(),
    },
    review,
    faces: cardFaces().map(displayFace),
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
    pathCount: visiblePaths().length,
  };
}
