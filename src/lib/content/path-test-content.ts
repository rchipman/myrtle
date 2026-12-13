/**
 * What a path test page needs from the content: the path's progress shape
 * (pathIndex) and the quiz for every card along it.
 */
import type { QuizView } from "@/components/progress/quiz";
import { pathIndex } from "./paths";
import { cardFaces, ideaQuiz, quizView } from "./site-content";

export function pathTestContent(id: string) {
  const path = pathIndex(id);
  if (!path) return null;
  const faces = new Map(cardFaces().map((f) => [f.idea, f]));
  const quizzes: Record<string, QuizView> = {};
  for (const s of path.sessions)
    for (const c of s.cards) {
      const f = faces.get(c.idea);
      const quiz = f && ideaQuiz(f.book, c.idea);
      if (quiz) quizzes[c.quiz] = quizView(quiz);
    }
  return Object.keys(quizzes).length > 0 ? { path, quizzes } : null;
}
