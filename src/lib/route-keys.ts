/**
 * Every key the checked routes accept (soft-404-keys), from the same lookups
 * each page's generateStaticParams and notFound() use, so a page that exists
 * is never turned away by the Proxy. Written to .snapshot/route-keys.json at
 * prebuild (scripts/content/route-keys.ts); src/lib/route-check.ts reads it.
 */
import "server-only";
import { BOOKS, bookSlug } from "@/lib/bible/books";
import { pairEchoes } from "@/lib/bible/xrefs";
import { eraDoorIds } from "@/lib/content/era-door";
import { eventSheetKeys } from "@/lib/content/event-sheet";
import { gospelQuestions } from "@/lib/content/four-gospels";
import { isVisible } from "@/lib/content/load";
import { MAIN_PATH } from "@/lib/path-href";
import { sessionIds, visiblePaths } from "@/lib/content/paths";
import { pathTestContent } from "@/lib/content/path-test-content";
import {
  chapterQuizzes,
  getContent,
  visibleBooks,
  visibleDives,
  visibleIdeas,
  visibleReference,
} from "@/lib/content/site-content";
import { glossaryKey, glossaryLetters } from "@/lib/glossary";
import type { RouteKeys } from "@/lib/route-check";

export function routeKeys(): RouteKeys {
  return {
    glossary: [
      // the letter pages, /glossary/b to z; A is /glossary itself
      ...glossaryLetters()
        .filter((l) => l !== "A")
        .map((l) => l.toLowerCase()),
      ...getContent()
        .entities.filter(isVisible)
        .map((e) => glossaryKey(e.kind, e.id)),
      ...eventSheetKeys(),
    ],
    reference: visibleReference().map((t) => t.id),
    dives: Object.fromEntries(
      visibleDives().map((d) => [d.id, (d.sittings ?? []).map((s) => s.id)]),
    ),
    eras: eraDoorIds(),
    gospels: gospelQuestions().map((d) => d.id),
    ideas: Object.fromEntries(
      visibleBooks().map((b) => [b.id, visibleIdeas(b.id).map((i) => i.id)]),
    ),
    // as the echoes page's find(): another book, with at least one echo
    echoes: Object.fromEntries(
      visibleBooks().map((b) => [
        b.id,
        BOOKS.filter(
          (o) => o.osis !== b.osis && pairEchoes(b.osis, o.osis).length > 0,
        ).map(bookSlug),
      ]),
    ),
    // as the book test page: a known book with chapter quizzes
    bookTests: visibleBooks()
      .filter(
        (b) =>
          BOOKS.some((i) => bookSlug(i) === b.id) &&
          chapterQuizzes(b.id).length > 0,
      )
      .map((b) => b.id),
    paths: visiblePaths().map((p) => p.id),
    pathTests: visiblePaths()
      .map((p) => p.id)
      // as PathTestPage: only a path with a test to draw
      .filter((id) => id !== MAIN_PATH && pathTestContent(id) !== null),
    sessions: sessionIds(),
    chapters: Object.fromEntries(
      BOOKS.map((b) => [b.osis.toLowerCase(), b.chapters]),
    ),
  };
}
