/**
 * A testament's chapter quizzes in full, for its test's sitting
 * (/api/journey/tests/new-testament). Prerendered; fetched when a reader
 * begins the test, as the questions are too many to ride in its page.
 */
import { bookSlug } from "@/lib/bible/books";
import { chapterQuizzes, quizView } from "@/lib/content/site-content";
import {
  TESTAMENTS,
  TESTAMENT_SLUG,
  testamentBooks,
} from "@/lib/progress/testament-test";
import type { QuizView } from "@/components/progress/quiz";

export type TestamentChapterQuiz = {
  book: string;
  chapter: number;
  quiz: QuizView;
};

export function generateStaticParams() {
  return TESTAMENTS.map((t) => ({ testament: TESTAMENT_SLUG[t] }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ testament: string }> },
) {
  const slug = (await params).testament;
  const testament = TESTAMENTS.find((t) => TESTAMENT_SLUG[t] === slug);
  if (!testament) return new Response("Not found", { status: 404 });
  const out: TestamentChapterQuiz[] = testamentBooks(testament).flatMap((b) => {
    const book = bookSlug(b);
    return chapterQuizzes(book).map((q) => ({
      book,
      chapter: q.chapter!,
      quiz: quizView(q),
    }));
  });
  return Response.json(out);
}
