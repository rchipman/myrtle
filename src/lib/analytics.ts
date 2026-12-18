/**
 * The reader counts (reader-analytics, Rob 2026-12-16: yes to custom events).
 * Bare counts with fixed labels through Vercel Analytics: no reader ID, nothing
 * the reader wrote, only rare moments. This file is the whole list; the
 * privacy page names each one. An event that is not here is not counted.
 */
import { track } from "@vercel/analytics";
import { BOOKS } from "@/lib/bible/books";

export type CountEvents = {
  /** A chapter finished: how it was done and in which text. */
  chapter_finished: {
    how: "read" | "listened" | "marked";
    text: "BSB" | "KJV";
  };
  /** A reading started playing: which testament it is in. */
  listen_started: { testament: "OT" | "NT" | "other" };
  /** A sound layer turned off with its switch. */
  sound_off: { layer: "music" | "sound" };
  /** A progress file exported, or one imported (added to or replacing). */
  progress_exported: Record<string, never>;
  progress_imported: { how: "combine" | "replace" };
  /** The last part of a Path step shown. */
  path_step_done: { path: string; step: string };
  /** The site-wide text switched. */
  translation_switched: { to: "BSB" | "KJV" };
  /** Atlas Watch mode started playing. */
  watch_started: Record<string, never>;
  /** An echo saved: just the count, never its note. */
  echo_saved: Record<string, never>;
  /** A book test taken: passed or not. */
  book_test_taken: { passed: boolean };
  /** The Ko-fi button pressed, and where from. */
  kofi_click: { from: "support" | "book-end" | "path-end" };
};

export function count<K extends keyof CountEvents>(
  name: K,
  props?: CountEvents[K],
) {
  try {
    if (typeof window === "undefined") return;
    track(name, props && Object.keys(props).length ? props : undefined);
  } catch {
    /* counting never breaks reading */
  }
}

/** The text now showing, for events that name it. */
export function currentText(): "BSB" | "KJV" {
  return typeof document !== "undefined" &&
    document.documentElement.dataset.bible === "KJV"
    ? "KJV"
    : "BSB";
}

/** Which testament the page open is in (a /bible/<book>/ page), else "other". */
export function pageTestament(): "OT" | "NT" | "other" {
  const slug = window.location.pathname.match(/^\/bible\/([^/]+)/)?.[1];
  return (
    BOOKS.find((b) => b.osis.toLowerCase() === slug?.toLowerCase())
      ?.testament ?? "other"
  );
}
