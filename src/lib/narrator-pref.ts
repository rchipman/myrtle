/**
 * The voice the listener picked for each version (narrators.ts), kept in
 * this browser. Read by the chapter's player and by the mini reader when it
 * goes on to the next chapter.
 */
import { narratorKey, type Version } from "@/lib/content/narrators";

export function readNarrator(version: Version): string | undefined {
  try {
    return localStorage.getItem(narratorKey(version)) ?? undefined;
  } catch {
    return undefined;
  }
}

export function saveNarrator(version: Version, id: string) {
  try {
    localStorage.setItem(narratorKey(version), id);
  } catch {
    /* private mode: the pick lasts for this page */
  }
}
