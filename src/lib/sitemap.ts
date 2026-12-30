import { ideaPageHref } from "@/lib/idea-href";
import "server-only";
import { modifiedOn } from "@/lib/content-dates";
import { bibleHref } from "@/lib/bible/bible-href";
import { BOOKS, bookSlug } from "@/lib/bible/books";
import { ECHO_PAIR_MIN, echoVerseCounts } from "@/lib/bible/xrefs";
import { eventSheetHref, eventSheetIds } from "@/lib/content/event-sheet";
import { bibleTimeline, eraDoorIds } from "@/lib/content/era-door";
import {
  FOUR_GOSPELS_HREF,
  gospelQuestionHref,
  gospelQuestions,
  visibleFourGospels,
} from "@/lib/content/four-gospels";
import { isVisible } from "@/lib/content/load";
import { MAIN_PATH, pathHref } from "@/lib/path-href";
import { visiblePaths } from "@/lib/content/paths";
import {
  getContent,
  visibleBooks,
  visibleDives,
  visibleIdeas,
  visibleReference,
} from "@/lib/content/site-content";
import { glossaryKey, glossaryLetters } from "@/lib/glossary";
import { letterHref } from "@/lib/glossary-letters";
import { SITE_URL } from "@/lib/site";

/**
 * The sitemap, one file per page kind under a sitemap index
 * (seo-sitemap-split, 2026-12-18), so Search Console reports indexing per
 * kind. Each page's lastmod is the last commit day of the content files it
 * is made from (data/lastmod.json, refreshed by build:main); a page with no
 * content file of its own (the section pages) has none rather than a made-up
 * one. Public reading pages only: no journey (personal), status, design or
 * test pages, no redirects (/scenes, /credits) and no back-office pages
 * (/report, /generated-art).
 */
export const SITEMAP_KINDS = [
  "pages",
  "books",
  "ideas",
  "chapters",
  "sheets",
  "reference",
  "dives",
  "paths",
  "echoes",
] as const;
export type SitemapKind = (typeof SITEMAP_KINDS)[number];
/** Served from the root (a rewrite in next.config.ts), since a sitemap may
 * only list pages at or below its own folder. */
export const sitemapHref = (kind: SitemapKind) => `/sitemap-${kind}.xml`;

type Entry = { path: string; files: string[] };

const SECTIONS = [
  "/",
  "/bible",
  "/read",
  "/deep-dives",
  "/glossary",
  "/reference",
  "/paths",
  "/path",
  "/atlas",
  "/sounds",
  "/sources",
  "/beyond",
  "/roadmap",
  "/support",
  "/about",
  "/how-we-built-this",
  "/privacy",
  "/terms",
];

const ENTITY_DIR: Record<string, string> = {
  person: "people",
  place: "places",
  object: "objects",
  theme: "themes",
};

function entries(kind: SitemapKind): Entry[] {
  switch (kind) {
    case "pages": {
      // The main path's page (/path) is listed with the paths when visible.
      const paths = new Set(visiblePaths().map((p) => pathHref(p.id)));
      const out: Entry[] = SECTIONS.filter((path) => !paths.has(path)).map(
        (path) => ({ path, files: [] }),
      );
      // the glossary's other letters (A is /glossary, above)
      for (const l of glossaryLetters().slice(1))
        out.push({ path: letterHref(l), files: [] });
      // The group page walks the main path, so it is listed with it.
      if (paths.has(pathHref(MAIN_PATH)))
        out.push({
          path: "/groups",
          files: ["content/paths/whole-story.json"],
        });
      out.push({
        path: "/about/hard-stories",
        files: ["content/hard-chapters.json"],
      });
      if (bibleTimeline())
        out.push({ path: "/eras", files: ["content/era-doors.json"] });
      for (const e of eraDoorIds())
        out.push({ path: `/eras/${e}`, files: ["content/era-doors.json"] });
      if (visibleFourGospels())
        out.push({
          path: FOUR_GOSPELS_HREF,
          files: ["content/four-gospels.json"],
        });
      for (const d of gospelQuestions())
        out.push({
          path: gospelQuestionHref(d.id),
          files: ["content/four-gospels.json"],
        });
      return out;
    }
    case "books":
      return visibleBooks().map((b) => ({
        path: `/read/${b.id}`,
        files: [`content/books/${b.id}/book.json`],
      }));
    case "ideas":
      return visibleBooks().flatMap((b) =>
        visibleIdeas(b.id).map((i) => ({
          path: ideaPageHref(b.id, i.id),
          files: [`content/books/${b.id}/ideas/${i.id}.json`],
        })),
      );
    case "chapters": {
      const idOf = new Map(visibleBooks().map((b) => [b.osis, b.id]));
      return BOOKS.flatMap((b) =>
        Array.from({ length: b.chapters }, (_, n) => {
          const c = n + 1;
          const id = idOf.get(b.osis);
          return {
            path: bibleHref(b.osis, c),
            files: id
              ? [
                  `content/books/${id}/chapters/${id}-chapter-${c}.json`,
                  `content/books/${id}/cues/${c}.json`,
                ]
              : [],
          };
        }),
      );
    }
    case "sheets":
      return [
        ...getContent()
          .entities.filter(isVisible)
          .map((e) => ({
            path: `/glossary/${glossaryKey(e.kind, e.id)}`,
            files: [`content/${ENTITY_DIR[e.kind]}/${e.id}.json`],
          })),
        // the world events' sheets, beside them under /glossary
        ...[...eventSheetIds()].map((id) => ({
          path: eventSheetHref(id),
          files: [`content/event-sheets/${id}.json`],
        })),
      ];
    case "echoes":
      // the book pairs with enough linked verses to stand as a page; the
      // thin ones are noindex (ECHO_PAIR_MIN)
      return visibleBooks().flatMap((b) =>
        Object.entries(echoVerseCounts(b.osis)).flatMap(([osis, n]) => {
          const other = BOOKS.find((o) => o.osis === osis);
          return other && n >= ECHO_PAIR_MIN
            ? [{ path: `/read/${b.id}/echoes/${bookSlug(other)}`, files: [] }]
            : [];
        }),
      );
    case "reference":
      return visibleReference().map((t) => ({
        path: `/reference/${t.id}`,
        files: [`content/reference/${t.id}.json`],
      }));
    case "dives":
      return visibleDives().flatMap((d) => {
        const files = [`content/deep-dives/${d.id}.json`];
        return [
          { path: `/deep-dives/${d.id}`, files },
          ...(d.sittings ?? []).map((s) => ({
            path: `/deep-dives/${d.id}/${s.id}`,
            files,
          })),
        ];
      });
    case "paths":
      return visiblePaths().flatMap((p) => {
        const files = [`content/paths/${p.id}.json`];
        return [
          { path: pathHref(p.id), files },
          ...[...p.sessions, ...p.sideStops].map((s) => ({
            path: `/path/${s.id}`,
            files,
          })),
        ];
      });
  }
}

/** One kind's pages with their dates, each path once, in a stable order. */
export function sitemapPages(kind: SitemapKind) {
  const seen = new Set<string>();
  const out: { url: string; lastmod?: string }[] = [];
  for (const e of entries(kind)) {
    if (seen.has(e.path)) continue;
    seen.add(e.path);
    out.push({ url: `${SITE_URL}${e.path}`, lastmod: modifiedOn(e.files) });
  }
  return out;
}

const xmlEscape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const XML = { "Content-Type": "application/xml; charset=utf-8" };

export function sitemapXml(kind: SitemapKind): Response {
  const urls = sitemapPages(kind)
    .map(
      (p) =>
        `<url><loc>${xmlEscape(p.url)}</loc>${p.lastmod ? `<lastmod>${p.lastmod}</lastmod>` : ""}</url>`,
    )
    .join("\n");
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    { headers: XML },
  );
}

/** The index: each kind's sitemap. Undated: an index lastmod means the
 * sitemap file changed, which a dropped page changes without a new date. */
export function sitemapIndexXml(): Response {
  const maps = SITEMAP_KINDS.map(
    (kind) => `<sitemap><loc>${SITE_URL}${sitemapHref(kind)}</loc></sitemap>`,
  ).join("\n");
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${maps}\n</sitemapindex>\n`,
    { headers: XML },
  );
}
