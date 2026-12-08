/**
 * Footnotes in one-sheet prose (Rob, 2026-12-08: "can you do superscript
 * footnote style links in the text?"). A paragraph cites a source inline as
 * `[^source-id]`, right after the words it supports. The page numbers each
 * source the first time it is cited, in reading order, and the Sources list
 * at the foot carries the same numbers, so a superscript jumps to its source.
 */
import type { Source } from "./schema";

const CITE = /\[\^([a-z0-9-]+)\]/g;

/** The prose with its citations taken out, for hover cards and search. */
export const stripCites = (s: string) => s.replace(/\s*\[\^[a-z0-9-]+\]/g, "");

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

/** A footnote: its number, and its source for the hover card. */
export type Note = { n: number; source?: Source };

/** Source id → its footnote, numbered by first appearance. */
export type Notes = Record<string, Note>;

export function numberNotes(
  idsInOrder: string[],
  lookup: (id: string) => Source | undefined = () => undefined,
): Notes {
  const notes: Notes = {};
  let n = 0;
  for (const id of idsInOrder) notes[id] ??= { n: ++n, source: lookup(id) };
  return notes;
}

/** The id that names a source's row in the list, the footnotes' target. */
export const noteAnchor = (id: string) => `source-${id}`;
