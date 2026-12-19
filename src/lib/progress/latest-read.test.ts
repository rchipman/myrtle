import { describe, expect, it } from "vitest";
import { latestRead, nextIdea } from "./latest-read";
import { EMPTY_PROGRESS, type ProgressState } from "./model";

const state = (s: Partial<ProgressState>): ProgressState => ({
  ...EMPTY_PROGRESS,
  ...s,
});

describe("latestRead", () => {
  it("is null for a fresh reader", () => {
    expect(latestRead(EMPTY_PROGRESS)).toBeNull();
  });

  it("takes the chapter opened last over an older idea", () => {
    const r = latestRead(
      state({
        reads: [
          { idea: "first-promise", book: "genesis", at: 10, day: "2026-12-14" },
        ],
        seen: { "opened:ruth:2": 20 },
        chapters: [
          { book: "ruth", chapter: 1, read: true, at: 15, day: "2026-12-14" },
        ],
      }),
    );
    expect(r).toEqual({
      kind: "chapter",
      book: "ruth",
      chapter: 2,
      read: false,
      at: 20,
    });
  });

  it("says when the last chapter is marked read", () => {
    const r = latestRead(
      state({
        seen: { "opened:ruth:1": 5 },
        chapters: [
          { book: "ruth", chapter: 1, read: true, at: 9, day: "2026-12-14" },
        ],
      }),
    );
    expect(r).toMatchObject({ kind: "chapter", chapter: 1, read: true });
  });

  it("takes an idea page opened last, but not a path step", () => {
    const r = latestRead(
      state({
        reads: [
          {
            idea: "boaz",
            book: "ruth",
            session: "s1",
            at: 50,
            day: "2026-12-14",
          },
        ],
        seen: { "opened:ruth:1": 5 },
        lastViewed: {
          kind: "idea",
          id: "genesis/first-promise",
          title: "The first promise",
          href: "/read/genesis/first-promise",
          at: 30,
        },
      }),
    );
    expect(r).toEqual({
      kind: "idea",
      book: "genesis",
      idea: "first-promise",
      at: 30,
    });
  });

  it("ignores a path page as the last view", () => {
    const r = latestRead(
      state({
        reads: [{ idea: "boaz", book: "ruth", at: 4, day: "2026-12-14" }],
        lastViewed: {
          kind: "page",
          id: "path/s1",
          title: "Step 1",
          href: "/path/s1",
          at: 99,
        },
      }),
    );
    expect(r).toEqual({ kind: "idea", book: "ruth", idea: "boaz", at: 4 });
  });
});

describe("nextIdea", () => {
  const ideas = [1, 2, 3, 4, 5, 6, 7].map((n) => ({ id: `i${n}` }));
  const read = (...n: number[]) => new Set(n.map((x) => `i${x}`));

  it("keeps the idea opened last while it is unread", () => {
    expect(nextIdea(ideas, "i5", read(1, 2))).toEqual({
      idea: { id: "i5" },
      allRead: false,
    });
  });

  it("goes on to the next unread after the one opened last", () => {
    expect(nextIdea(ideas, "i5", read(5, 6)).idea).toEqual({ id: "i7" });
    expect(nextIdea(ideas, "i2", read(2, 3)).idea).toEqual({ id: "i4" });
  });

  it("wraps to an unread idea earlier in the book", () => {
    expect(nextIdea(ideas, "i5", read(1, 5, 6, 7))).toEqual({
      idea: { id: "i2" },
      allRead: false,
    });
  });

  it("stays on the idea opened last when every idea is read", () => {
    expect(nextIdea(ideas, "i5", read(1, 2, 3, 4, 5, 6, 7))).toEqual({
      idea: { id: "i5" },
      allRead: true,
    });
  });

  it("starts at the first unread idea when none was opened", () => {
    expect(nextIdea(ideas, undefined, read(1, 2)).idea).toEqual({ id: "i3" });
    expect(nextIdea(ideas, "gone", read()).idea).toEqual({ id: "i1" });
  });
});
