/**
 * A book's people, places and voices by the numbers (Rob, 2026-12-12: "top
 * speakers by word, top places by mentions, that type of thing"): counted
 * from the tagged speech in content/speech and the name index's verse lists
 * in data/names, when the page is built. Counts only, no reading.
 */
import "server-only";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { chapterNames, nameEntry } from "@/lib/bible/names";

export type Tally = { name: string; count: number };

export type BookTally = {
  /** Who speaks most, in words of the BSB text. God counted as "God". */
  speakers: Tally[];
  /** People named in the most verses. */
  people: Tally[];
  /** Places named in the most verses. */
  places: Tally[];
};

type SpeechFile = {
  quotes: { text: string; who?: string; label?: string }[];
};

const wordCount = (text: string) =>
  text.match(/[\p{L}\p{N}’']+/gu)?.length ?? 0;

/** Counted by id, so two people who share a name stay apart. */
const top = (m: Map<string, number>, n: number): Tally[] =>
  [...m]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, n)
    .map(([key, count]) => ({ name: nameOf(key), count }));

const nameOf = (key: string) =>
  key.startsWith("label:")
    ? capital(key.slice(6))
    : key === "lord"
      ? "God"
      : (nameEntry(key)?.name ?? key);

const add = (m: Map<string, number>, k: string, n: number) =>
  m.set(k, (m.get(k) ?? 0) + n);

/** Labels read as a name in a list: "the woman" → "The woman". */
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function bookTally(
  bookId: string,
  osis: string,
  chapters: number,
  n = 8,
): BookTally {
  const speakers = new Map<string, number>();
  const dir = join(process.cwd(), "content/speech", bookId);
  if (existsSync(dir))
    for (const f of readdirSync(dir)) {
      if (!f.endsWith(".json")) continue;
      const file = JSON.parse(readFileSync(join(dir, f), "utf8")) as SpeechFile;
      for (const q of file.quotes) {
        const who = q.who ?? (q.label && `label:${q.label}`);
        if (who) add(speakers, who, wordCount(q.text));
      }
    }

  const people = new Map<string, number>();
  const places = new Map<string, number>();
  for (let c = 1; c <= chapters; c++)
    for (const ids of Object.values(chapterNames(osis, c)))
      for (const id of new Set(ids)) {
        const e = nameEntry(id);
        if (e?.kind === "person") add(people, id, 1);
        else if (e?.kind === "place") add(places, id, 1);
      }

  return {
    speakers: top(speakers, n),
    people: top(people, n),
    places: top(places, n),
  };
}
