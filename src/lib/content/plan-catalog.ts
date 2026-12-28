/**
 * What a reading plan can hold, with its minutes, from the content
 * (reading-plans-engine): every chapter of the Bible and every visible key
 * idea by its words, every visible path by its stops' own minutes. The rules
 * that share it out are in lib/progress/plans.ts.
 */
import { BOOKS, bookSlug } from "@/lib/bible/books";
import { getChapter } from "@/lib/bible/text";
import { WORDS_A_MINUTE, type PlanCatalog } from "@/lib/progress/plans";
import { wordCount } from "@/lib/progress/slide-reads";
import { pathIndex, visiblePaths } from "./paths";
import { once, visibleIdeasByBook } from "./site-content";

/** To a tenth of a minute, and never none: a psalm of two verses is a part too. */
const minutes = (texts: string[]) =>
  Math.max(
    0.1,
    Math.round((wordCount(texts.join(" ")) / WORDS_A_MINUTE) * 10) / 10,
  );

export function planCatalog(): PlanCatalog {
  return once("planCatalog", () => ({
    books: BOOKS.map((b) => ({
      id: bookSlug(b),
      testament: b.testament,
      chapters: Array.from({ length: b.chapters }, (_, i) =>
        minutes(getChapter("BSB", b.osis, i + 1).verses.map((v) => v.text)),
      ),
    })),
    // What the page opens with; "Go deeper" is the reader's choice.
    ideas: visibleIdeasByBook().flatMap(({ book, ideas }) =>
      ideas.map((i) => ({
        id: i.id,
        book: book.id,
        minutes: minutes([i.opening ?? "", ...i.body]),
      })),
    ),
    paths: visiblePaths().flatMap((p) => pathIndex(p.id) ?? []),
  }));
}
