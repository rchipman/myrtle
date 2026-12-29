import { ideaHref } from "@/lib/idea-href";
import { parseRef } from "@/lib/bible/reference";
import { coverOf } from "./shelf";
import { ideaPageArt } from "@/lib/idea-art";
import { once, visibleBooks, visibleIdeas } from "./site-content";

export type ChapterIdea = {
  id: string;
  title: string;
  href: string;
  pic?: { src: string; focus?: [number, number] };
};

/**
 * The key idea that reads each chapter of a book, by its "where to read"
 * passages (the first idea in reading order wins a shared chapter), with
 * its card picture: for putting a story's medallion beside a verse.
 */
export function chapterIdeas(osis: string): Map<number, ChapterIdea> {
  return once(`chapterIdeas:${osis}`, () => {
    const out = new Map<number, ChapterIdea>();
    const book = visibleBooks().find((b) => b.osis === osis);
    if (!book) return out;
    // a story without its own picture yet wears its book's
    const cover = coverOf(book.id);
    for (const idea of visibleIdeas(book.id)) {
      const img = ideaPageArt(book.id, idea.id).find((s) => s.image)?.image;
      const view: ChapterIdea = {
        id: idea.id,
        title: idea.title,
        href: ideaHref(book.id, idea.id),
        pic: img
          ? { src: img.src, focus: img.focus }
          : cover && { src: cover.src, focus: cover.focus },
      };
      for (const ref of idea.whereToRead)
        for (const r of parseRef(ref)?.ranges ?? [])
          if (r.start.book === osis && r.end.book === osis)
            for (let c = r.start.chapter; c <= r.end.chapter; c++)
              if (!out.has(c)) out.set(c, view);
    }
    return out;
  });
}
