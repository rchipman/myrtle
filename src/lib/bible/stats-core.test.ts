import { describe, expect, it } from "vitest";
import type { ChapterData } from "./text-core";
import { bibleStats, bookStats, countText } from "./stats-core";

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

  it("tallies tone, questions and the verse leaning furthest", () => {
    const c = countText([
      ch(1, ["They sang with joy and praise.", "Where are you?"]),
      ch(2, ["The sword and famine will destroy them."]),
    ]);
    expect(c.tone).toEqual({ warm: 1, neutral: 1, hard: 1 });
    expect(c.chapterTone).toEqual([
      { n: 1, warm: 1, neutral: 1, hard: 0 },
      { n: 2, warm: 0, neutral: 0, hard: 1 },
    ]);
    expect(c.questions).toBe(1);
    expect(c.sentences).toBe(3);
    expect(c.warmest?.ref).toBe("1:1");
    expect(c.hardest?.ref).toBe("2:1");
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

describe("bibleStats", () => {
  it("adds every book together", () => {
    const a = countText([ch(1, ["Boaz said to Ruth, the LORD bless you."])]);
    const b = countText([
      ch(1, ["Ruth went out."]),
      ch(2, ["And Boaz saw Ruth glean in the field of God."]),
    ]);
    const s = bibleStats(
      new Map([
        ["A", a],
        ["B", b],
      ]),
    );
    expect(s.words).toBe(a.total + b.total);
    expect(s.chapters).toBe(3);
    expect(s.longest.osis).toBe("B");
    expect(s.shortest.osis).toBe("A");
    expect(s.divine.lord).toBe(1);
    expect(s.divine.god).toBe(1);
    expect(s.names[0].name).toBe("Ruth");
  });
});
