/**
 * Server-side access to the index of names in data/names/ (see
 * scripts/import-names.ts). Read from disk once and kept; never bundled.
 */
import "server-only";
import { readdirSync, readFileSync } from "node:fs";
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

/** How many verses name each entry, across the whole Bible (built once). */
let versesNaming: Map<string, number> | undefined;
export function nameVerseCount(id: string): number {
  if (!versesNaming) {
    versesNaming = new Map();
    for (const file of readdirSync(join(DIR, "verses"))) {
      const chapters = JSON.parse(
        readFileSync(join(DIR, "verses", file), "utf8"),
      ) as Record<string, Record<string, string[]>>;
      for (const verses of Object.values(chapters))
        for (const ids of Object.values(verses))
          for (const n of new Set(ids))
            versesNaming.set(n, (versesNaming.get(n) ?? 0) + 1);
    }
  }
  return versesNaming.get(id) ?? 0;
}

/** The chapters that name each entry ("Exod.17"), from every book's verses (built once). */
let named: Map<string, Set<string>> | undefined;
export function nameChapters(id: string): ReadonlySet<string> {
  if (!named) {
    named = new Map();
    for (const file of readdirSync(join(DIR, "verses"))) {
      const book = file.replace(/\.json$/, "");
      const chapters = JSON.parse(
        readFileSync(join(DIR, "verses", file), "utf8"),
      ) as Record<string, Record<string, string[]>>;
      for (const [chapter, verses] of Object.entries(chapters))
        for (const ids of Object.values(verses))
          for (const n of ids) {
            const at = named.get(n) ?? new Set<string>();
            at.add(`${book}.${chapter}`);
            named.set(n, at);
          }
    }
  }
  return named.get(id) ?? new Set();
}

/**
 * Whether someone else of note in the Bible goes by `name` besides entry
 * `id` (Rob, 2026-12-12: "the same names repeated for different people"):
 * "Joseph" is Jacob's son and Mary's husband, "Joshua" Moses' helper and the
 * high priest. Of note: named at least five times, and at least a twelfth as
 * often as `id`. Tribes and peoples don't count; their own rules cover them.
 */
let byName: Map<string, NameEntry[]> | undefined;
export function nameIsShared(name: string, id: string): boolean {
  if (!byName) {
    byName = new Map();
    for (const e of nameEntries().values())
      if (e.kind !== "group")
        byName.set(e.name, [...(byName.get(e.name) ?? []), e]);
  }
  const own = nameEntry(id)?.count ?? 0;
  return (byName.get(name) ?? []).some(
    (e) => e.id !== id && e.count >= 5 && e.count * 12 >= own,
  );
}
