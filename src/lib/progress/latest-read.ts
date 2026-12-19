/**
 * What the reader was in last outside a path, for the home page's continue
 * card (Rob, 2026-12-14): a Bible chapter (opened or marked read) or a key
 * idea (read for credit, or its page opened). A path step is the path
 * card's, so reads inside a session and views under /path/ are left out.
 */
import type { ProgressState } from "./model";
import { chaptersRead } from "./rules";

export type LatestRead =
  | {
      kind: "chapter";
      book: string;
      /** The chapter opened or marked last. */
      chapter: number;
      /** That last chapter is marked read. */
      read: boolean;
      at: number;
    }
  | {
      kind: "idea";
      book: string;
      /** The idea, or none when the book's ideas page was the last thing. */
      idea?: string;
      at: number;
    };

const OPENED = /^opened:([a-z0-9-]+):(\d+)$/;

export function latestRead(p: ProgressState): LatestRead | null {
  let best: LatestRead | null = null;
  const consider = (c: LatestRead) => {
    if (!best || c.at > best.at) best = c;
  };
  const read = chaptersRead(p);
  const isRead = (book: string, ch: number) => !!read.get(book)?.has(ch);
  for (const c of p.chapters)
    consider({
      kind: "chapter",
      book: c.book,
      chapter: c.chapter,
      read: isRead(c.book, c.chapter),
      at: c.at,
    });
  for (const [k, at] of Object.entries(p.seen)) {
    const m = OPENED.exec(k);
    if (m) {
      const chapter = Number(m[2]);
      consider({
        kind: "chapter",
        book: m[1],
        chapter,
        read: isRead(m[1], chapter),
        at,
      });
    }
  }
  for (const r of p.reads)
    if (!r.session)
      consider({ kind: "idea", book: r.book, idea: r.idea, at: r.at });
  const v = p.lastViewed;
  if (v && (v.kind === "idea" || v.kind === "book")) {
    const [, section, book, idea] = v.href.split(/[/#?]/);
    if (section === "read" && book)
      consider({
        kind: "idea",
        book,
        idea: v.kind === "idea" ? idea : undefined,
        at: v.at,
      });
  }
  return best;
}

/**
 * The idea the continue card points at (continue-card-wraparound): the one
 * opened last while it is unread; once it is read, the next unread after it,
 * wrapping to the start of the book; the one opened last only when every
 * idea is read. With no idea opened, the book's first unread idea.
 */
export function nextIdea<T extends { id: string }>(
  ideas: readonly T[],
  current: string | undefined,
  credited: ReadonlySet<string>,
): { idea: T | undefined; allRead: boolean } {
  const unread = (i: T) => !credited.has(i.id);
  const allRead = !ideas.some(unread);
  const at = current ? ideas.findIndex((i) => i.id === current) : -1;
  if (at < 0) return { idea: ideas.find(unread) ?? ideas[0], allRead };
  if (unread(ideas[at])) return { idea: ideas[at], allRead };
  const after = [...ideas.slice(at + 1), ...ideas.slice(0, at)].find(unread);
  return { idea: after ?? ideas[at], allRead };
}
