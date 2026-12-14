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
 * Links where an Old Testament passage is read as a prophecy of Jesus (Rob,
 * 2026-12-13: "a prophecy tag as well for prophecy's related to Jesus"), in
 * the same files' "prophecy" list: the New Testament reads it as fulfilled in
 * Him, or Christians have long read it so.
 */
export function echoProphecies(book: string, other: string): Set<string> {
  const file = join(
    process.cwd(),
    "content/echo-notes",
    `${book}-${other}.json`,
  );
  if (!existsSync(file)) return new Set();
  return new Set(
    (JSON.parse(readFileSync(file, "utf8")) as { prophecy?: string[] })
      .prophecy ?? [],
  );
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
