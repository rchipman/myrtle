import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  addWordsOfJesus,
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
