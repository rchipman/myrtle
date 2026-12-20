/**
 * Every key the checked routes accept (soft-404-keys), from the same lookups
 * each page's generateStaticParams and notFound() use, so a page that exists
 * is never turned away by the Proxy. Written to .snapshot/route-keys.json at
 * prebuild (scripts/content/route-keys.ts); src/lib/route-check.ts reads it.
 */
import "server-only";
import { BOOKS, bookSlug } from "@/lib/bible/books";
import { eraDoorIds } from "@/lib/content/era-door";
import { eventSheetKeys } from "@/lib/content/event-sheet";
import { isVisible } from "@/lib/content/load";
import { sessionIds, visiblePaths } from "@/lib/content/paths";
import {
  getContent,
  visibleBooks,
  visibleDives,
  visibleIdeas,
  visibleReference,
} from "@/lib/content/site-content";
import { glossaryKey } from "@/lib/glossary";
import type { RouteKeys } from "@/lib/route-check";

export function routeKeys(): RouteKeys {
  return {
    glossary: [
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
    ideas: Object.fromEntries(
      visibleBooks().map((b) => [b.id, visibleIdeas(b.id).map((i) => i.id)]),
    ),
    bookSlugs: BOOKS.map(bookSlug),
    paths: visiblePaths().map((p) => p.id),
    sessions: sessionIds(),
    chapters: Object.fromEntries(
      BOOKS.map((b) => [b.osis.toLowerCase(), b.chapters]),
    ),
  };
}
