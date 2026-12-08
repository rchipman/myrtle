import { bookArt, eraSketchSrc } from "@/lib/book-art";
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
import type { BookCoverArt, ReviewQuestion } from "./journey-view";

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
                  sketch: eraSketchSrc(b.id),
                },
              ],
            ]
          : [];
      }),
    ) as Record<string, BookCoverArt>,
    pathCount: visiblePaths().length,
  };
}
