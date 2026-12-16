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

/**
 * Whether a verse names a place as a place, for counting where a book's
 * story stands (place-matcher-false-hits). The index tags a place by its
 * Greek or Hebrew word, so a person's by-name tags it too: "Mary
 * Magdalene" as Magadan, "a Roman citizen" as Rome, "Jesus of Nazareth"
 * as Nazareth. Those say who someone is, not where the story is. A
 * people's name ("the Egyptians", "the Philistines") still counts, and so
 * does a place said on its own beside a by-name.
 */
const BY_NAMES: Record<string, readonly string[]> = {
  cyrene: ["Simon of Cyrene", "Lucius of Cyrene", "man from Cyrene"],
  magadan: ["Magdalene"],
  // the index files Arimathea under Ramathaim (Mizpah); the New Testament
  // names it only as Joseph's home
  mizpah: ["Arimathea"],
  nazareth: [
    "Jesus Christ of Nazareth",
    "Jesus of Nazareth",
    "Jesus the Nazarene",
    "Nazarene",
  ],
  rome: ["Roman"],
};

// case aside: the cross's notice is written "JESUS OF NAZARETH"
const wholeWord = (form: string) =>
  new RegExp(`(?<![\\p{L}\\p{N}])${escape(form)}(?![\\p{L}\\p{N}])`, "giu");

export function namesPlace(
  text: string,
  placeId: string,
  placeForms: readonly string[],
): boolean {
  const byNames = BY_NAMES[placeId];
  if (!byNames) return true;
  const rest = byNames.reduce((t, n) => t.replace(wholeWord(n), " "), text);
  // No by-name here: the tag stands as the index has it.
  if (rest === text) return true;
  return placeForms.some((f) => wholeWord(f).test(rest));
}

/**
 * Who and what a chapter only speaks of (Rob, 2026-12-07: "a distinction
 * between who is actually present in the story and who they are talking
 * about"). For each entry, the verses where it is named only inside quoted
 * speech, or, for a place, not written as its name at all ("an Egyptian
 * maidservant" is indexed under Egypt; "the Pharisees" are still there). A name spoken to ("“Hagar, servant of Sarai,” he
 * said") is there. Quotes run from “ to ” and carry over from one verse to
 * the next; poetry without quotation marks reads as told, so this only ever
 * moves a name out of the scene where the text marks it as speech.
 */
/**
 * Is the name at [from, to) spoken to, not of? It opens the quote or follows
 * "O " ("“Hagar, …”", "O Israel!"), or a few words after "you, " ("Woe to
 * you, scribes and Pharisees, you hypocrites!"), and a comma, "!", "?" or the
 * quote's end comes right after it.
 */
function addressed(text: string, from: number, to: number): boolean {
  if (!/^[,!?”]/.test(text.slice(to))) return false;
  const before = text.slice(0, from);
  return /(“|O )$/.test(before) || /\byou, (?:[a-z]+ ){0,3}$/.test(before);
}

export function spokenOf(
  verses: readonly { v: number; text: string }[],
  named: Readonly<Record<string, readonly string[]>>,
  formsOf: (id: string) => readonly string[],
  isPlace: (id: string) => boolean = () => false,
): Map<string, Set<number>> {
  const out = new Map<string, Set<number>>();
  let open = false;
  for (const { v, text } of verses) {
    // where speech runs in this verse
    const inside: boolean[] = [];
    for (const ch of text) {
      if (ch === "“") open = true;
      inside.push(open);
      if (ch === "”") open = false;
    }
    // inside[] counts code points; names are found by UTF-16 index
    const at = [...text].flatMap((ch, i) =>
      ch.length === 2 ? [inside[i], inside[i]] : [inside[i]],
    );
    for (const id of named[String(v)] ?? []) {
      let told = false;
      let written = false;
      for (const form of formsOf(id)) {
        const re = new RegExp(
          `(?<![\\p{L}\\p{N}])${escape(form)}(?![\\p{L}\\p{N}])`,
          "gu",
        );
        for (const m of text.matchAll(re)) {
          written = true;
          const spokenTo = addressed(text, m.index, m.index + form.length);
          if (!at[m.index] || spokenTo) told = true;
        }
        if (told) break;
      }
      // a people written as a plural ("the Amorites", "the Pharisees"):
      // found that way, and placed in or out of speech the same
      if (!written && !isPlace(id))
        for (const form of formsOf(id)) {
          const re = new RegExp(
            `(?<![\\p{L}\\p{N}])${escape(form)}(?:s|es|ites?)(?![\\p{L}\\p{N}])`,
            "gu",
          );
          for (const m of text.matchAll(re)) {
            written = true;
            if (!at[m.index] || addressed(text, m.index, m.index + m[0].length))
              told = true;
          }
          if (told) break;
        }
      if (!told && (written || isPlace(id))) {
        let s = out.get(id);
        if (!s) out.set(id, (s = new Set()));
        s.add(v);
      }
    }
  }
  return out;
}
