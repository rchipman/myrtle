import "server-only";
import { citedIds, ideaSourceIds, numberNotes, type Notes } from "./footnotes";
import type { KeyIdea, Source } from "./schema";
import { sourcesById } from "./site-content";

type Cited = Pick<KeyIdea, "body" | "deeper" | "cited" | "claims">;

/**
 * An idea's sources, numbered as its footnotes number them
 * (idea-inline-sources): the ones its prose cites, then the ones only its
 * claims cite. `prefix` keeps the rows' ids apart on a page with two ideas.
 * Unknown ids are dropped (validate reports them).
 */
export function ideaSources(
  idea: Cited,
  prefix?: string,
): { notes: Notes; sources: Source[] } {
  const sources = sourcesById(ideaSourceIds(idea));
  const known = new Map(sources.map((s) => [s.id, s]));
  const notes = numberNotes(
    sources.map((s) => s.id),
    (id) => known.get(id),
    prefix,
  );
  return { notes, sources };
}

/**
 * The card reader's page for each source its prose cites: body paragraph
 * `i` is page `i + 1`, Go deeper's follow. A source only the claims cite has
 * none ("In the Evidence").
 */
export function citedPages(idea: Cited): Map<string, number[]> {
  const prose = idea.cited ?? idea;
  const pages = new Map<string, number[]>();
  [...prose.body, ...prose.deeper].forEach((p, i) => {
    for (const id of new Set(citedIds(p))) {
      const list = pages.get(id) ?? [];
      list.push(i + 1);
      pages.set(id, list);
    }
  });
  return pages;
}
