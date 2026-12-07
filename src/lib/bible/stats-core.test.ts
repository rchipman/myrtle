import { describe, expect, it } from "vitest";
import type { ChapterData } from "./text-core";
import { bookStats, countText } from "./stats-core";

const ch = (chapter: number, texts: string[]): ChapterData => ({
  translation: "BSB",
  book: "X",
  chapter,
  verses: texts.map((text, i) => ({ v: i + 1, text })),
});

describe("countText", () => {
  it("counts words, not numbers, and breaks phrases at numbers", () => {
    const c = countText([
      ch(1, ["When Adam was 130 years old, he had a son."]),
    ]);
    expect(c.total).toBe(9);
    expect([...c.phrases.keys()]).not.toContain("was years old he");
    expect(c.phrases.get("years old he had")).toBe(1);
  });

  it("tells the names of God apart", () => {
    const c = countText([
      ch(1, ["The LORD God said, “Lord GOD, my Lord, God of gods.”"]),
    ]);
    expect(c.divine).toEqual({ lord: 1, god: 2, lordGod: 1, lordTitle: 1 });
  });
});

describe("bookStats", () => {
  it("finds names, longest chapters and words used more here", () => {
    const a = countText([
      ch(1, ["Then Boaz said to Ruth, glean in the field and glean more."]),
      ch(2, ["And Ruth went to glean, and Boaz saw her glean."]),
      ch(3, ["Boaz rose."]),
    ]);
    const b = countText([
      ch(1, [
        "And the king said to Joab, go to the field and the city and the king.",
      ]),
    ]);
    const s = bookStats(
      "A",
      new Map([
        ["A", a],
        ["B", b],
      ]),
    )!;
    expect(s.longest.n).toBe(1);
    expect(s.shortest.n).toBe(3);
    expect(s.names.map((x) => x.name)).toEqual(["Boaz", "Ruth"]);
    expect(s.distinctive[0].word).toBe("glean");
    expect(s.rank).toBe(1);
  });
});
