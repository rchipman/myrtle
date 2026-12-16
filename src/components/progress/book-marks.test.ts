import { describe, expect, it } from "vitest";
import { EMPTY_PROGRESS, type ProgressState } from "@/lib/progress/model";
import { bookMarks } from "./book-button";
import { chaptersReflected } from "./book-pages";

const note = (session: string, text = "A real thought.") => ({
  session,
  text,
  at: Date.UTC(2026, 11, 16),
  day: "2026-12-16",
});
const wrote = (...sessions: string[]): ProgressState =>
  ({
    ...EMPTY_PROGRESS,
    reflections: sessions.map((s) => note(s)),
  }) as ProgressState;

const parts = [
  { title: "Beginnings", from: 1, to: 11 },
  { title: "Abraham", from: 12, to: 25 },
];

describe("a chapter's reflected mark", () => {
  it("comes from its arc's reflection", () => {
    const on = chaptersReflected(wrote("book-genesis-12"), "genesis", parts);
    expect(on(11)).toBe(false);
    expect(on(12)).toBe(true);
    expect(on(25)).toBe(true);
    expect(on(26)).toBe(false);
  });
  it("counts a guided question under the arc", () => {
    const on = chaptersReflected(wrote("book-genesis-1-q2"), "genesis", parts);
    expect(on(5)).toBe(true);
  });
  it("takes the book's own reflection outside every arc", () => {
    const on = chaptersReflected(wrote("book-genesis"), "genesis", parts);
    expect(on(30)).toBe(true);
    expect(on(5)).toBe(false);
  });
  it("in a book with no arcs, is the book's reflection", () => {
    const on = chaptersReflected(wrote("book-ruth"), "ruth", []);
    expect([1, 2, 3, 4].map(on)).toEqual([true, true, true, true]);
  });
  it("keeps guided arcs to their own chapters (Ruth's four)", () => {
    const ruth = [1, 2, 3, 4].map((c) => ({ from: c, to: c }));
    const on = chaptersReflected(wrote("book-ruth-1"), "ruth", [], ruth);
    expect([1, 2, 3, 4].map(on)).toEqual([true, false, false, false]);
  });
  it("joins a guided arc to the part ending on the same chapter", () => {
    const guided = [{ from: 3, to: 11 }];
    const on = chaptersReflected(
      wrote("book-genesis-1"),
      "genesis",
      parts,
      guided,
    );
    expect(on(5)).toBe(true);
  });
  it("ignores another book and empty notes", () => {
    const s = {
      ...wrote("book-exodus-1"),
      reflections: [note("book-exodus-1"), note("book-genesis-1", "  ")],
    } as ProgressState;
    expect(chaptersReflected(s, "genesis", parts)(1)).toBe(false);
  });
});

describe("the book's donut", () => {
  it("counts read, quiz taken and reflected, two marks where there is no quiz", () => {
    expect(
      bookMarks([
        { chapter: 1, read: true, quiz: [true, false], reflected: true },
        { chapter: 2, read: true, quiz: [true, null] },
        { chapter: 3, read: false },
      ]),
    ).toEqual({ got: 4, of: 8 });
  });
});
