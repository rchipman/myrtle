import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  addHeadings,
  addWordsOfJesus,
  parseBsbHeadings,
  parseBsbWj,
  type Chapter,
  type Verse,
} from "./import-bible";

const USFM = String.raw`\id MRK test
\c 2
\s1 Jesus Heals a Paralytic
\r (\ref Matthew 9:1–8|MAT 9:1-8\ref*)
\p \v 5 When Jesus saw their faith, He said to the paralytic, \wj “Son, your sins are forgiven.”\wj*
\p \v 8 At once Jesus knew \add this\add*. \wj “Why?”\wj* He asked.\f + \fr 2:8 \ft A note.\f* \v 9 \wj “Which
\q1 is easier?”\wj*
\p \v 10 Plain words — no markup.`;

describe("parseBsbWj", () => {
  const verses = parseBsbWj(USFM, "Mark");
  it("rebuilds plain text: markup unwrapped, notes dropped, lines joined", () => {
    expect(verses.get("2:8")?.text).toBe(
      "At once Jesus knew this. “Why?” He asked.",
    );
    expect(verses.get("2:9")?.text).toBe("“Which is easier?”");
    expect(verses.get("2:10")).toEqual({
      text: "Plain words — no markup.",
      wj: [],
    });
  });
  it("marks the words of Jesus, quotation marks included", () => {
    const v5 = verses.get("2:5")!;
    expect(v5.wj).toHaveLength(1);
    const [[s, e]] = v5.wj;
    expect(v5.text.slice(s, e)).toBe("“Son, your sins are forgiven.”");
    const v8 = verses.get("2:8")!;
    expect(v8.wj.map(([a, b]) => v8.text.slice(a, b))).toEqual(["“Why?”"]);
    // A span that runs over a line break stays one range.
    expect(verses.get("2:9")!.wj).toEqual([[0, 18]]);
  });
  it("rejects markers it doesn't know", () => {
    expect(() => parseBsbWj("\\c 1\n\\zz \\v 1 x", "Mark")).toThrow(
      /unhandled marker/,
    );
  });
});

describe("addWordsOfJesus", () => {
  const chapter = (verses: Verse[]): Chapter[] => [
    { translation: "BSB", book: "Mark", chapter: 2, verses },
  ];
  it("adds ranges only where the texts are identical, and counts the rest", () => {
    const usfm = parseBsbWj(USFM, "Mark");
    const chs = chapter([
      {
        v: 5,
        text: "When Jesus saw their faith, He said to the paralytic, “Son, your sins are forgiven.”",
      },
      { v: 8, text: "At once Jesus knew this. “Why?” he asked." }, // differs
      { v: 10, text: "Plain words — no markup." },
    ]);
    const r = addWordsOfJesus(chs, new Map([["Mark", usfm]]));
    expect(r).toEqual({ withWj: 1, mismatched: ["Mark 2:8"] });
    expect(chs[0].verses[0].wj).toEqual([[54, 84]]);
    expect(chs[0].verses[1].wj).toBeUndefined();
    expect(chs[0].verses[2].wj).toBeUndefined();
  });
});

describe("imported words of Jesus", () => {
  const dir = join(process.cwd(), "data/bible/bsb");
  const index = JSON.parse(readFileSync(join(dir, "index.json"), "utf8"));
  it("records the USFM source and how many verses were marked", () => {
    expect(index.wjFile).toBe("data/third-party/bsb/bsb_usfm.zip");
    expect(index.wjSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(index.wjVerses).toBeGreaterThan(1900);
    expect(index.wjSkipped).toBeLessThan(100);
  });
  it("keeps every range inside its verse, ordered, never on a space", () => {
    let n = 0;
    for (const book of readdirSync(dir)) {
      if (book.endsWith(".json")) continue;
      for (const file of readdirSync(join(dir, book))) {
        const ch = JSON.parse(readFileSync(join(dir, book, file), "utf8"));
        for (const v of ch.verses as Verse[]) {
          if (!v.wj) continue;
          n++;
          let last = 0;
          for (const [s, e] of v.wj) {
            expect(s).toBeGreaterThanOrEqual(last);
            expect(e).toBeGreaterThan(s);
            expect(e).toBeLessThanOrEqual(v.text.length);
            expect(v.text.slice(s, e)).toBe(v.text.slice(s, e).trim());
            last = e;
          }
        }
      }
    }
    expect(n).toBe(index.wjVerses);
  });
});

describe("BSB section headings", () => {
  const usfm = String.raw`\c 1
\s1 The Creation
\r (\ref John 1:1–5|JHN 1:1-5\ref*)
\p \v 1 In the beginning \v 2 Now the earth
\s2 The First Day
\p \v 3 And God said
\c 2
\ms BOOK I
\s1 The Seventh Day
\s2 Rest
\p \v 1 Thus the heavens`;

  it("places each heading before the verse that follows it", () => {
    const h = parseBsbHeadings(usfm);
    expect(h.get(1)).toEqual([
      { before: 1, text: "The Creation" },
      { before: 3, text: "The First Day" },
    ]);
    // Two before one verse: the larger is kept; book divisions are not headings.
    expect(h.get(2)).toEqual([{ before: 1, text: "The Seventh Day" }]);
  });

  it("keeps a chapter's own headings", () => {
    const own = { before: 1, text: "ALEPH" };
    const chapters = [
      {
        translation: "KJV",
        book: "Gen",
        chapter: 1,
        verses: [
          { v: 1, text: "a" },
          { v: 2, text: "b" },
          { v: 3, text: "c" },
        ],
      },
      {
        translation: "KJV",
        book: "Gen",
        chapter: 2,
        headings: [own],
        verses: [{ v: 1, text: "a" }],
      },
    ] as Chapter[];
    expect(
      addHeadings(chapters, new Map([["Gen", parseBsbHeadings(usfm)]])),
    ).toBe(2);
    expect(chapters[1].headings).toEqual([own]);
  });

  it("gives the imported chapters the BSB's headings", () => {
    const luke2 = JSON.parse(
      readFileSync(join(process.cwd(), "data/bible/bsb/Luke/2.json"), "utf8"),
    );
    expect(luke2.headings[1]).toEqual({
      before: 8,
      text: "The Shepherds and the Angels",
    });
  });
});
