import type { Metadata } from "next";
import { displayFace } from "@/lib/card-faces";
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
import { JourneyView, type ReviewQuestion } from "./journey-view";

export const metadata: Metadata = { title: "My Journey" };

/**
 * The page itself is static: every reader gets the same content (stations,
 * awards, the questions that could come up for review) and the browser fills
 * in their own progress from localStorage.
 */
export default function Page() {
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
  return (
    <JourneyView
      data={{
        catalog: journeyCatalog(),
        stations: journeyStations(),
        awards: journeyAwards(),
        cardTitles: cardTitles(),
      }}
      review={review}
      faces={cardFaces().map(displayFace)}
    />
  );
}
