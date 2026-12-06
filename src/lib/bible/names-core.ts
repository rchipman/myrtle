/**
 * The index of names (data/names/, from scripts/import-names.ts): who and
 * where each verse mentions, and where in the verse's words each name is.
 * Pure, so the matching is testable; ./names reads the files.
 */

export type NameKind = "person" | "place" | "group" | "being" | "other";

export type NameEntry = {
  id: string;
  kind: NameKind;
  name: string;
  aliases: string[];
  count: number;
  first?: string;
  about?: string;
  brief?: string;
  gender?: "male" | "female";
  /** Nation or tribe, as the index gives it ("Egypt", "Tribe of Judah"). */
  tribe?: string;
  location?: {
    lat: number;
    lon: number;
    confidence: "certain" | "likely" | "uncertain" | "unknown";
  };
};

/** A run of a verse's text: plain words, or a name and the entry it names. */
export type NamePiece = string | { text: string; id: string };

/** Named in nearly every verse, so never underlined. */
export const NEVER_UNDERLINED = new Set(["lord"]);

/**
 * The forms a name is written in, longest first. Aliases in lower case
 * ("worthless" for Belial) and descriptive names ("a wife of Eliphaz") are
 * translations of a word, not names, so they are not matched.
 */
export function namesOf(e: Pick<NameEntry, "name" | "aliases">): string[] {
  const forms = [e.name, ...e.aliases].filter(
    (f) => f.length > 1 && /^\p{Lu}/u.test(f),
  );
  return [...new Set(forms)].sort((a, b) => b.length - a.length);
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Marks the names in a verse. `ids` are the entries the index says the verse
 * mentions; each is marked at its first whole-word match not already taken
 * by a longer name, and only if it isn't in `seen` (names already marked in
 * this section), which it is then added to. Names the text doesn't spell as
 * the index does (another translation's spelling) are simply not marked.
 */
export function markNames(
  text: string,
  ids: readonly string[],
  formsOf: (id: string) => readonly string[],
  seen: Set<string>,
): NamePiece[] {
  const spans: Array<{ start: number; end: number; id: string }> = [];
  const free = (start: number, end: number) =>
    spans.every((s) => end <= s.start || start >= s.end);
  // Longest forms first across all ids, so "Mount Moriah" wins over "Moriah".
  const wanted = ids
    .filter((id) => !seen.has(id) && !NEVER_UNDERLINED.has(id))
    .flatMap((id) => formsOf(id).map((form) => ({ id, form })))
    .sort((a, b) => b.form.length - a.form.length);
  for (const { id, form } of wanted) {
    if (spans.some((s) => s.id === id)) continue;
    const re = new RegExp(
      `(?<![\\p{L}\\p{N}])${escape(form)}(?![\\p{L}\\p{N}])`,
      "gu",
    );
    for (const m of text.matchAll(re)) {
      const start = m.index;
      const end = start + form.length;
      if (!free(start, end)) continue;
      spans.push({ start, end, id });
      seen.add(id);
      break;
    }
  }
  spans.sort((a, b) => a.start - b.start);
  const out: NamePiece[] = [];
  let at = 0;
  for (const s of spans) {
    if (s.start > at) out.push(text.slice(at, s.start));
    out.push({ text: text.slice(s.start, s.end), id: s.id });
    at = s.end;
  }
  if (at < text.length) out.push(text.slice(at));
  return out;
}
