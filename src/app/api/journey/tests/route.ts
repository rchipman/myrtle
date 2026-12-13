/**
 * Each book's chapter questions, for the hub's "Ready for you" list: whether
 * a book test is open comes from these and the reader's own answers.
 * Prerendered; fetched once per tab by the hub.
 */
import { chapterQuizzes, visibleBooks } from "@/lib/content/site-content";
import type { ChapterQuizRef } from "@/lib/progress/chapters";

export type BookTestRefs = {
  book: string;
  title: string;
  chapters: ChapterQuizRef[];
};

export async function GET() {
  const out: BookTestRefs[] = visibleBooks().flatMap((b) => {
    const chapters = chapterQuizzes(b.id).map((q) => ({
      chapter: q.chapter!,
      quiz: q.id,
      questions: q.questions.map((x) => x.id),
    }));
    return chapters.length > 0
      ? [{ book: b.id, title: b.title, chapters }]
      : [];
  });
  return Response.json(out);
}
