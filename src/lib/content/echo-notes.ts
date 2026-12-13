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
