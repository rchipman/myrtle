/**
 * Footnotes in one-sheet prose (Rob, 2026-12-08: "can you do superscript
 * footnote style links in the text?"). A paragraph cites a source inline as
 * `[^source-id]`, right after the words it supports. The page numbers each
 * source the first time it is cited, in reading order, and the Sources list
 * at the foot carries the same numbers, so a superscript jumps to its source.
 */
import type { IdeaCites, Source } from "./schema";

const CITE = /\[\^([a-z0-9-]+)\]/g;
/** A citation with the space before it, as `stripCites` takes it out. */
const CITE_SPACED = /\s*\[\^([a-z0-9-]+)\]/g;

/** The prose with its citations taken out, for hover cards and search. */
export const stripCites = (s: string) => s.replace(CITE_SPACED, "");

/**
 * Key ideas cite in their prose too (idea-inline-sources): the loader lifts
 * the footnotes out of `body` and `deeper`, so the many readers of an idea's
 * text see plain prose, and keeps the text as written on `cited`, for the
 * pages that number its sources. An idea with no footnotes is returned as is.
 */
export function liftCites<
  T extends { body: string[]; deeper: string[]; cited?: IdeaCites },
>(k: T): T {
  if (![...k.body, ...k.deeper].some((p) => /\[\^[a-z0-9-]+\]/.test(p)))
    return k;
  return {
    ...k,
    body: k.body.map(stripCites),
    deeper: k.deeper.map(stripCites),
    cited: { body: k.body, deeper: k.deeper },
  };
}

/**
 * Where each citation sits in the stripped text: its offset there and its
 * id, in order. Lets a page find its marks (chips, key phrases) on the plain
 * text, as every other page does, and put the footnotes back afterwards.
 */
export function citeOffsets(cited: string): { at: number; id: string }[] {
  const out: { at: number; id: string }[] = [];
  let removed = 0;
  for (const m of cited.matchAll(CITE_SPACED)) {
    out.push({ at: m.index - removed, id: m[1] });
    removed += m[0].length;
  }
  return out;
}

/**
 * Put a paragraph's citations back into its segments (plain runs and
 * chips, found on the stripped text) as `[^id]` marks in the plain runs, for
 * `Cited` to number. A citation that falls inside a chip goes after it.
 */
export function restoreCites<S>(
  segments: (string | S)[],
  textOf: (s: S) => string,
  cited: string,
): (string | S)[] {
  const cites = citeOffsets(cited);
  if (cites.length === 0) return segments;
  const out: (string | S)[] = [];
  let pos = 0;
  let next = 0;
  const marks = (upTo: number) => {
    let s = "";
    while (next < cites.length && cites[next].at <= upTo)
      s += `[^${cites[next++].id}]`;
    return s;
  };
  for (const seg of segments) {
    if (typeof seg === "string") {
      let s = "";
      let from = 0;
      while (next < cites.length && cites[next].at <= pos + seg.length) {
        const cut = cites[next].at - pos;
        s += seg.slice(from, cut) + `[^${cites[next++].id}]`;
        from = cut;
      }
      out.push(s + seg.slice(from));
      pos += seg.length;
    } else {
      out.push(seg);
      pos += textOf(seg).length;
      const after = marks(pos);
      if (after) out.push(after);
    }
  }
  const rest = marks(Infinity);
  if (rest) out.push(rest);
  return out;
}

/** The source ids a paragraph cites, in order. */
export const citedIds = (s: string) => [...s.matchAll(CITE)].map((m) => m[1]);

/** The paragraph split into text and the ids cited between it. */
export function citeParts(s: string): (string | { id: string })[] {
  const out: (string | { id: string })[] = [];
  let at = 0;
  for (const m of s.matchAll(CITE)) {
    if (m.index > at) out.push(s.slice(at, m.index));
    out.push({ id: m[1] });
    at = m.index + m[0].length;
  }
  if (at < s.length) out.push(s.slice(at));
  return out;
}

/** A footnote: its number, its source for the hover card, and the id of its
 * row in the Sources list when that isn't `noteAnchor(id)`. */
export type Note = { n: number; source?: Source; anchor?: string };

/** Source id → its footnote, numbered by first appearance. */
export type Notes = Record<string, Note>;

/**
 * `prefix` keeps the rows' ids apart when one page lists several sets of
 * sources (a Path step with two ideas that share a source).
 */
export function numberNotes(
  idsInOrder: string[],
  lookup: (id: string) => Source | undefined = () => undefined,
  prefix?: string,
): Notes {
  const notes: Notes = {};
  let n = 0;
  for (const id of idsInOrder)
    notes[id] ??= {
      n: ++n,
      source: lookup(id),
      ...(prefix ? { anchor: `${prefix}-${noteAnchor(id)}` } : {}),
    };
  return notes;
}

/**
 * Cites that sit side by side, as their superscripts show them: known ones
 * only, each once, in number order, and a run of three or more numbers in a
 * row (7, 8, 9 ... 12) as one group, so a phone gets one tappable "7-12"
 * rather than six tiny targets (inline-sources-phone-fixes). Shorter runs
 * stay one per group.
 */
export function citeRuns(ids: string[], notes: Notes): string[][] {
  const sorted = [...new Set(ids)]
    .filter((id) => notes[id])
    .sort((a, b) => notes[a].n - notes[b].n);
  const runs: string[][] = [];
  for (const id of sorted) {
    const last = runs.at(-1);
    if (last && notes[last.at(-1)!].n + 1 === notes[id].n) last.push(id);
    else runs.push([id]);
  }
  return runs.flatMap((r) => (r.length >= 3 ? [r] : r.map((id) => [id])));
}

/** The id that names a source's row in the list, the footnotes' target. */
export const noteAnchor = (id: string) => `source-${id}`;

/** Where a footnote jumps: its row's id. */
export const anchorOf = (id: string, notes: Notes) =>
  notes[id]?.anchor ?? noteAnchor(id);

/**
 * An idea's claims in the order its Evidence shows them: the ones that name
 * sources (their own or a debated position's) first, so the cite numbers
 * are in view before "Show N more claims", then the rest; each group keeps
 * its written order (idea-inline-sources design review).
 */
export function evidenceOrder<
  C extends { sources: string[]; positions: { sources: string[] }[] },
>(claims: C[]): C[] {
  const sourced = (c: C) =>
    c.sources.length > 0 || c.positions.some((p) => p.sources.length > 0);
  return [...claims.filter(sourced), ...claims.filter((c) => !sourced(c))];
}

/**
 * An idea's source ids in the order its footnotes number them: the ones its
 * prose cites, reading down the body and then "Go deeper", then the ones its
 * claims cite in Evidence order (each claim, then its debated positions). The same order on
 * every page that shows the idea, so "Source 3" is one source everywhere.
 */
export function ideaSourceIds(idea: {
  body: string[];
  deeper: string[];
  cited?: IdeaCites;
  claims: { sources: string[]; positions: { sources: string[] }[] }[];
}): string[] {
  const prose = idea.cited ?? idea;
  return [
    ...new Set([
      ...[...prose.body, ...prose.deeper].flatMap(citedIds),
      ...evidenceOrder(idea.claims).flatMap((c) => [
        ...c.sources,
        ...c.positions.flatMap((p) => p.sources),
      ]),
    ]),
  ];
}
