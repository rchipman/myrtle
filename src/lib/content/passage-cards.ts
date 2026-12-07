/**
 * Each key idea with a card, and the chapters of its own book its passages
 * cover (where to read, and its tagged passages), for offering the card as
 * the reader finishes those chapters (lib/progress/passage-cards.ts).
 */
import { parseRef } from "@/lib/bible/reference";
import type { PassageCard } from "@/lib/progress/passage-cards";
import { ideaQuiz, visibleBook, visibleIdeas } from "./site-content";

export function passageCards(bookId: string): PassageCard[] {
  const book = visibleBook(bookId);
  if (!book) return [];
  return visibleIdeas(book.id).flatMap((idea) => {
    if (!ideaQuiz(book.id, idea.id)?.questions.length) return [];
    const chapters = new Set<number>();
    for (const ref of [...idea.whereToRead, ...idea.tags.passages])
      for (const r of parseRef(ref)?.ranges ?? [])
        for (let c = r.start.chapter; c <= r.end.chapter; c++)
          if (r.start.book === book.osis && r.end.book === book.osis)
            chapters.add(c);
    return chapters.size
      ? [
          {
            idea: idea.id,
            title: idea.title,
            chapters: [...chapters].sort((a, b) => a - b),
          },
        ]
      : [];
  });
}
