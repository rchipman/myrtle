import type { Metadata } from "next";
import Link from "next/link";
import { RuledHeading } from "@/components/myrtle/ornament";
import { PathChoiceCard, pathAward } from "@/components/path/path-choice-card";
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
  const paths = visiblePaths();
  const awards = journeyAwards();
  return (
    <JourneyView
      paths={
        paths.length > 0 && (
          <section aria-labelledby="paths">
            <RuledHeading id="paths">Paths</RuledHeading>
            <p className="mt-3 max-w-2xl font-ui text-ink-muted">
              Guided sessions, a few minutes each. Everything you read on one
              counts on every other.{" "}
              <Link
                href="/paths"
                className="text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
              >
                All paths
              </Link>
            </p>
            <ul className="mt-6 grid gap-(--space-5) md:grid-cols-2 lg:grid-cols-3">
              {paths.map((p) => (
                <li key={p.id}>
                  <PathChoiceCard
                    path={p}
                    award={pathAward(awards, p.id)}
                    sizes="(min-width: 64rem) 20rem, (min-width: 48rem) 30rem, 100vw"
                    headingLevel={3}
                  />
                </li>
              ))}
            </ul>
          </section>
        )
      }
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
