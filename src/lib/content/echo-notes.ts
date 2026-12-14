import { existsSync, readFileSync } from "node:fs";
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
