/**
 * Server-side access to the index of names in data/names/ (see
 * scripts/import-names.ts). Read from disk once and kept; never bundled.
 */
import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { namesOf, type NameEntry } from "./names-core";

export * from "./names-core";

const DIR = join(process.cwd(), "data/names");

let entries: Map<string, NameEntry> | undefined;
const forms = new Map<string, string[]>();
const books = new Map<string, Record<string, Record<string, string[]>>>();

export function nameEntries(): ReadonlyMap<string, NameEntry> {
  entries ??= new Map(
    (
      JSON.parse(
        readFileSync(join(DIR, "entities.json"), "utf8"),
      ) as NameEntry[]
    ).map((e) => [e.id, e]),
  );
  return entries;
}

export const nameEntry = (id: string) => nameEntries().get(id);

/** How an entry is written in the text, longest first (cached). */
export function nameForms(id: string): string[] {
  let f = forms.get(id);
  if (!f) {
    const e = nameEntry(id);
    f = e ? namesOf(e) : [];
    forms.set(id, f);
  }
  return f;
}

/** The entries each verse of a chapter mentions, keyed by verse number. */
export function chapterNames(
  book: string,
  chapter: number,
): Record<string, string[]> {
  let b = books.get(book);
  if (!b) {
    b = JSON.parse(
      readFileSync(join(DIR, "verses", `${book}.json`), "utf8"),
    ) as Record<string, Record<string, string[]>>;
    books.set(book, b);
  }
  return b[String(chapter)] ?? {};
}

/** Our own people and places, joined to the index: content id → index id. */
let links: Record<string, string> | undefined;
export function nameLinks(): Readonly<Record<string, string>> {
  links ??= JSON.parse(readFileSync(join(DIR, "links.json"), "utf8"));
  return links!;
}
