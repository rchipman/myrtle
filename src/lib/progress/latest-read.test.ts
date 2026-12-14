import { describe, expect, it } from "vitest";
import { latestRead } from "./latest-read";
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
