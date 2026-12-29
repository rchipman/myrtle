/**
 * The sources index: every source Myrtle cites, with the pages that cite it.
 * Citations are found by walking each visible item for `sources` lists and
 * `source` ids (claims, positions, quotes, timeline events, tradition views),
 * so a new kind of claim needs no change here. Server only; the page passes
 * the entries to the browser.
 */
import { ideaPageHref } from "@/lib/idea-href";
import "server-only";
import { basename } from "node:path";
import { glossaryListHref } from "@/lib/glossary-letters";
import { isVisible } from "@/lib/content/load";
import type { Source } from "@/lib/content/schema";
import {
  getContent,
  visibleBeyondIdeas,
  visibleBooks,
  visibleDives,
  visibleFacts,
  visibleIdeasByBook,
  visibleReference,
} from "@/lib/content/site-content";

export type Citation = {
  /** Where it is read; absent for asides with no page of their own. */
  href?: string;
  title: string;
  /** The filter it belongs to: a book's title, or "Glossary", "Beyond"… */
  where: string;
};

export type SourceEntry = Source & {
  /** Anchor on the page: `source-wikipedia-book-of-numbers`. */
  key: string;
  cited: Citation[];
};

export const SOURCE_KIND_LABEL: Record<Source["type"], string> = {
  primary: "Ancient texts and primary sources",
  scholarly: "Scholarship",
  museum: "Museums and collections",
  reference: "Reference works",
};

export const SOURCE_KINDS = [
  "primary",
  "scholarly",
  "museum",
  "reference",
] as const satisfies readonly Source["type"][];

/** Every source id an item cites, wherever in it the citation sits. */
function citedIds(item: unknown, ids: Set<string>, out = new Set<string>()) {
  if (Array.isArray(item)) {
    for (const v of item) citedIds(v, ids, out);
  } else if (item && typeof item === "object") {
    for (const [k, v] of Object.entries(item)) {
      if (k === "sources" && Array.isArray(v)) {
        for (const s of v) if (typeof s === "string" && ids.has(s)) out.add(s);
      } else if (k === "source" && typeof v === "string" && ids.has(v)) {
        out.add(v);
      } else citedIds(v, ids, out);
    }
  }
  return out;
}

export const sourceKey = (id: string) => `source-${id}`;

export function sourceEntries(): {
  entries: SourceEntry[];
  /** Filter names in reading order: the books, then the rest. */
  wheres: string[];
} {
  const content = getContent();
  const ids = new Set(content.sources.map((s) => s.id));
  const cited = new Map<string, Citation[]>();
  const cite = (item: unknown, c: Citation) => {
    for (const id of citedIds(item, ids)) {
      const list = cited.get(id) ?? [];
      if (!list.some((x) => x.title === c.title && x.where === c.where))
        list.push(c);
      cited.set(id, list);
    }
  };

  const books = visibleBooks();
  for (const { book, ideas } of visibleIdeasByBook()) {
    cite(book, {
      href: `/read/${book.id}`,
      title: `About ${book.title}`,
      where: book.title,
    });
    for (const idea of ideas)
      cite(idea, {
        href: ideaPageHref(book.id, idea.id),
        title: idea.title,
        where: book.title,
      });
  }

  const sessionOf = new Map<string, string>();
  for (const path of content.paths.filter(isVisible))
    for (const s of path.sessions)
      for (const i of s.ideas) if (!sessionOf.has(i)) sessionOf.set(i, s.id);
  for (const { idea } of visibleBeyondIdeas()) {
    const session = sessionOf.get(idea.id);
    cite(idea, {
      href: session ? `/path/${session}` : "/beyond",
      title: idea.title,
      where: "Beyond",
    });
  }

  for (const e of content.entities.filter(isVisible))
    cite(e, {
      href: glossaryListHref(e.name, `${e.kind}-${e.id}`),
      title: e.name,
      where: "Glossary",
    });
  for (const t of visibleReference())
    cite(t, {
      href: `/reference/${t.id}`,
      title: t.term.charAt(0).toUpperCase() + t.term.slice(1),
      where: "Then and Now",
    });
  const nameOf = new Map(
    content.entities.map((e) => [`${e.kind}:${e.id}`, e.name]),
  );
  for (const d of visibleDives())
    cite(d, {
      href: `/deep-dives/${d.id}`,
      title: nameOf.get(d.entity) ?? d.id,
      where: "Deep dives",
    });
  for (const f of visibleFacts())
    cite(f, {
      ...(f.reference ? { href: `/reference/${f.reference}` } : {}),
      title: f.title,
      where: "Did you know?",
    });
  for (const e of content.echoes.filter(isVisible))
    cite(e, { title: e.work.title, where: "Echoes" });

  // A batch source nothing cites is left out; the site-wide ones in
  // content/sources.json (the Bible texts, datasets) always show.
  const entries = content.sources
    .filter((s) => cited.has(s.id) || basename(s.file) === "sources.json")
    .map(({ file: _file, ...s }): SourceEntry => ({
      ...s,
      key: sourceKey(s.id),
      cited: cited.get(s.id) ?? [],
    }))
    .sort((a, b) =>
      a.title.localeCompare(b.title, "en", { sensitivity: "base" }),
    );

  const used = new Set(entries.flatMap((e) => e.cited.map((c) => c.where)));
  const wheres = [
    ...books.map((b) => b.title),
    "Beyond",
    "Glossary",
    "Then and Now",
    "Deep dives",
    "Did you know?",
    "Echoes",
  ].filter((w) => used.has(w));

  return { entries, wheres };
}
