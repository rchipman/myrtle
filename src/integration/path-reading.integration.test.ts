/**
 * A reader walks the first session of the Whole Story through the real
 * progress store, against the real content: reads every idea, answers every
 * card's questions, and the path moves on. Then the progress goes out as an
 * export file and back into a fresh browser, and nothing is lost.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { pathIndex } from "@/lib/content/paths";
import { localDay } from "@/lib/progress/dates";
import { parseImportFile } from "@/lib/progress/model";
import { pathProgress } from "@/lib/progress/path";
import {
  _resetStoreForTests,
  exportProgress,
  getProgress,
  recordIdeaRead,
  recordQuizAnswer,
  replaceProgress,
} from "@/lib/progress/store";
import { installBrowser } from "./browser-shim";

let browser: ReturnType<typeof installBrowser>;
beforeEach(() => {
  browser = installBrowser();
  _resetStoreForTests();
});
afterEach(() => browser.remove());

const path = pathIndex();
const AT = Date.UTC(2026, 11, 14, 12);

describe("reading a Whole Story session", () => {
  it("has a path with sessions to read", () => {
    expect(path).not.toBeNull();
    expect(path!.sessions.length).toBeGreaterThan(1);
    expect(path!.sessions[0].ideas.length).toBeGreaterThan(0);
  });

  it("completes the session once every idea is read and every card won", () => {
    const first = path!.sessions[0];
    const book = path!.id;
    expect(pathProgress(getProgress(), path!).started).toBe(false);

    first.ideas.forEach((idea, i) =>
      recordIdeaRead(idea, book, AT + i, first.id),
    );
    let p = pathProgress(getProgress(), path!);
    expect(p.sessions[0].toRead).toEqual([]);
    expect(p.started).toBe(true);
    // Cards still to win keep the session open.
    expect(first.cards.length).toBeGreaterThan(0);
    expect(p.sessions[0].complete).toBe(false);

    let t = AT + 1000;
    for (const card of first.cards)
      for (const q of card.questions)
        recordQuizAnswer({
          quiz: card.quiz,
          q,
          idea: card.idea,
          session: first.id,
          choice: 0,
          correct: true,
          at: t++,
        });
    p = pathProgress(getProgress(), path!);
    expect(p.sessions[0].complete).toBe(true);
    expect(p.sessions[0].questionsLeft).toBe(0);
    expect(p.completed).toBe(1);
    expect(p.current?.id).toBe(path!.sessions[1].id);
    expect(p.percent).toBeGreaterThan(0);
  });

  it("keeps a session's reads apart from the book's own", () => {
    const first = path!.sessions[0];
    for (const idea of first.ideas) recordIdeaRead(idea, "genesis", AT);
    expect(pathProgress(getProgress(), path!).started).toBe(false);
  });

  it("counts a second read the same day once", () => {
    const idea = path!.sessions[0].ideas[0];
    expect(recordIdeaRead(idea, path!.id, AT, path!.sessions[0].id)).toBe(true);
    expect(
      recordIdeaRead(idea, path!.id, AT + 60_000, path!.sessions[0].id),
    ).toBe(false);
    expect(getProgress().reads).toHaveLength(1);
    expect(getProgress().reads[0].day).toBe(localDay(AT));
  });

  it("survives an export into a fresh browser", () => {
    const first = path!.sessions[0];
    for (const idea of first.ideas)
      recordIdeaRead(idea, path!.id, AT, first.id);
    const before = pathProgress(getProgress(), path!);
    const file = exportProgress(AT);

    browser.remove();
    browser = installBrowser();
    _resetStoreForTests();
    expect(pathProgress(getProgress(), path!).started).toBe(false);

    const parsed = parseImportFile(file);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) replaceProgress(parsed.state);
    expect(pathProgress(getProgress(), path!)).toEqual(before);
  });
});
