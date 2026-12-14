import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * A plain line on how each echo connects (Rob, 2026-12-13), written per pair
 * of books in content/echo-notes/{book}-{other}.json, keyed
 * "Genesis 15:6 > Romans 4:3–6". A pair without a file shows its echoes bare.
 */
export function echoNotes(book: string, other: string): Record<string, string> {
  const file = join(
    process.cwd(),
    "content/echo-notes",
    `${book}-${other}.json`,
  );
  if (!existsSync(file)) return {};
  return (
    JSON.parse(readFileSync(file, "utf8")) as { notes: Record<string, string> }
  ).notes;
}

export type EchoStrength = "quote" | "direct" | "theme" | "word";

/**
 * How strong each link is (Rob, 2026-12-13), in the same files: "quote" and
 * "direct" are real calls between books and show by default; "theme" and
 * "word" only share a topic or a word, so they wait behind the page's filter,
 * with no note. A link not yet rated shows.
 */
export function echoStrengths(
  book: string,
  other: string,
): Record<string, EchoStrength> {
  const file = join(
    process.cwd(),
    "content/echo-notes",
    `${book}-${other}.json`,
  );
  if (!existsSync(file)) return {};
  return (
    (
      JSON.parse(readFileSync(file, "utf8")) as {
        strength?: Record<string, EchoStrength>;
      }
    ).strength ?? {}
  );
}

/**
 * What else a link is (Rob, 2026-12-13), in the same files, judged by which
 * passage was written first: an Old Testament passage read as a prophecy of
 * Jesus ("prophecy", a list of keys); God keeping a promise or carrying out a
 * warning ("promise": key > blessing | judgment); a law of Moses kept or
 * broken ("law": key > kept | broken); a picture of Jesus ("foreshadow"); the
 * same event told twice ("same"); a later passage turning an earlier one
 * around ("reversal").
 */
export type EchoTags = {
  prophecy: Set<string>;
  promise: Record<string, "blessing" | "judgment">;
  law: Record<string, "kept" | "broken">;
  foreshadow: Set<string>;
  same: Set<string>;
  reversal: Set<string>;
};

export function echoTags(book: string, other: string): EchoTags {
  const file = join(
    process.cwd(),
    "content/echo-notes",
    `${book}-${other}.json`,
  );
  const doc = existsSync(file)
    ? (JSON.parse(readFileSync(file, "utf8")) as Partial<{
        prophecy: string[];
        promise: EchoTags["promise"];
        law: EchoTags["law"];
        foreshadow: string[];
        same: string[];
        reversal: string[];
      }>)
    : {};
  return {
    prophecy: new Set(doc.prophecy ?? []),
    promise: doc.promise ?? {},
    law: doc.law ?? {},
    foreshadow: new Set(doc.foreshadow ?? []),
    same: new Set(doc.same ?? []),
    reversal: new Set(doc.reversal ?? []),
  };
}

/** A link that only shares a topic or a word. */
export const isLoose = (s?: EchoStrength) => s === "theme" || s === "word";

/** The badge each kind of link wears. */
export const STRENGTH_LABEL: Record<EchoStrength, string> = {
  quote: "Quote",
  direct: "Allusion",
  theme: "Same theme",
  word: "Shared word",
};

/** One link's tags, as a badge row reads them. */
export type LinkTags = {
  prophecy: boolean;
  promise?: "blessing" | "judgment";
  law?: "kept" | "broken";
  foreshadow: boolean;
  same: boolean;
  reversal: boolean;
};

export function linkTags(tagged: EchoTags | null, key: string): LinkTags {
  return {
    prophecy: !!tagged?.prophecy.has(key),
    promise: tagged?.promise[key],
    law: tagged?.law[key],
    foreshadow: !!tagged?.foreshadow.has(key),
    same: !!tagged?.same.has(key),
    reversal: !!tagged?.reversal.has(key),
  };
}

const tagCount = (t: LinkTags) =>
  [t.prophecy, t.promise, t.law, t.foreshadow, t.same, t.reversal].filter(
    Boolean,
  ).length;

/** A link from one chapter to another book, with its note and tags. */
export type ChapterEcho = {
  verse: number;
  from: string;
  to: string;
  /** The other book's id, for its echoes page. */
  other: string;
  note: string;
  strength?: EchoStrength;
  tags: LinkTags;
};

/**
 * The chapter's real calls to other books (Rob, 2026-12-13): every quote or
 * direct link with a note, from each of the book's pair files; tagged links
 * first, then quotes, then by verse. Loose links stay on the echoes pages.
 */
export function chapterEchoes(book: string, chapter: number): ChapterEcho[] {
  const dir = join(process.cwd(), "content/echo-notes");
  const books = new Set(readdirSync(join(process.cwd(), "content/books")));
  const out: ChapterEcho[] = [];
  for (const f of readdirSync(dir)) {
    if (!f.startsWith(`${book}-`) || !f.endsWith(".json")) continue;
    const other = f.slice(book.length + 1, -5);
    if (!books.has(other)) continue;
    const doc = JSON.parse(readFileSync(join(dir, f), "utf8")) as {
      notes: Record<string, string>;
      strength?: Record<string, EchoStrength>;
    };
    const tagged = echoTags(book, other);
    for (const [key, note] of Object.entries(doc.notes)) {
      const strength = doc.strength?.[key];
      if (isLoose(strength)) continue;
      const [from, to] = key.split(" > ");
      const m = /\s(\d+):(\d+)/.exec(from);
      if (!m || Number(m[1]) !== chapter) continue;
      out.push({
        verse: Number(m[2]),
        from,
        to,
        other,
        note,
        strength,
        tags: linkTags(tagged, key),
      });
    }
  }
  return out.sort(
    (a, b) =>
      tagCount(b.tags) - tagCount(a.tags) ||
      Number(b.strength === "quote") - Number(a.strength === "quote") ||
      a.verse - b.verse,
  );
}
