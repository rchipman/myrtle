import { describe, expect, it } from "vitest";
import { alignWords, litAt, litKey, wordAt } from "./path-follow";
import type { NarrationPart } from "@/lib/content/stop-narration";

const clip: NarrationPart = {
  kind: "clip",
  src: "/audio/x.mp3",
  ms: 9000,
  text: "In Genesis chapter 1…",
  at: "verse:Gen 1:1-3",
};

const window: NarrationPart = {
  kind: "verses",
  src: "/audio/gen-1.mp3",
  start: 10_000,
  end: 25_000,
  ref: "Gen 1:1-3",
  at: "verse:Gen 1:1-3",
  times: [
    { v: 1, start: 10_000, end: 15_000 },
    { v: 2, start: 15_000, end: 21_000 },
    { v: 3, start: 21_000, end: 25_000 },
  ],
};

describe("litAt", () => {
  it("lights a clip's block for the whole clip", () => {
    expect(litAt(clip, 0)).toEqual({ at: "verse:Gen 1:1-3" });
    expect(litAt(clip, 8999)).toEqual({ at: "verse:Gen 1:1-3" });
  });

  it("lights the verse being read in a verse window", () => {
    expect(litAt(window, 0)?.verse).toBe(1);
    expect(litAt(window, 4999)?.verse).toBe(1);
    expect(litAt(window, 5000)?.verse).toBe(2);
    expect(litAt(window, 12_000)?.verse).toBe(3);
    expect(litAt(window, 99_000)?.verse).toBe(3);
  });

  it("lights the first verse before its time and the whole quote without times", () => {
    const late = {
      ...window,
      times: window.times!.map((t) => ({ ...t, start: t.start + 500 })),
    };
    expect(litAt(late, 0)?.verse).toBe(1);
    expect(litAt({ ...window, times: undefined }, 3000)).toEqual({
      at: "verse:Gen 1:1-3",
    });
  });

  it("moves to the next card's quote for a window read across two", () => {
    const split = {
      ...window,
      times: window.times!.map((t) =>
        t.v > 1 ? { ...t, at: "verse:Gen 1:2-3" as const } : t,
      ),
    };
    expect(litAt(split, 0)).toEqual({ at: "verse:Gen 1:1-3", verse: 1 });
    expect(litAt(split, 6000)).toEqual({ at: "verse:Gen 1:2-3", verse: 2 });
  });

  it("lights nothing while a verse no quote shows is read", () => {
    const part = {
      ...window,
      times: window.times!.map((t) => (t.v > 1 ? { ...t, at: null } : t)),
    };
    expect(litAt(part, 0)).toEqual({ at: "verse:Gen 1:1-3", verse: 1 });
    expect(litAt(part, 6000)).toBeNull();
  });

  it("lights nothing for a pause, a part with no block, or no part", () => {
    expect(litAt({ kind: "pause", ms: 4000 }, 100)).toBeNull();
    expect(litAt({ ...clip, at: undefined }, 100)).toBeNull();
    expect(litAt(undefined, 0)).toBeNull();
  });

  it("keys a change of block or verse, not of time", () => {
    expect(litKey(litAt(window, 100))).toBe(litKey(litAt(window, 4000)));
    expect(litKey(litAt(window, 100))).not.toBe(litKey(litAt(window, 6000)));
    expect(litKey(null)).toBe("");
  });
});

// "Let there be light." said as four timed words, a gap after "be"
const spoken: NarrationPart = {
  ...clip,
  text: "Let there be light.",
  words: [
    [0, 3, 200, 400],
    [4, 9, 420, 700],
    [10, 12, 720, 900],
    [13, 18, 1500, 1900],
  ],
};

describe("the word being said (path-narration-word-light)", () => {
  it("names a clip's word as it is heard", () => {
    expect(litAt(spoken, 0)).toEqual({ at: "verse:Gen 1:1-3" });
    expect(litAt(spoken, 200)?.word).toBe(0);
    expect(litAt(spoken, 500)?.word).toBe(1);
  });

  it("keeps the word just said through a pause between words", () => {
    expect(litAt(spoken, 1000)?.word).toBe(2);
    expect(litAt(spoken, 1499)?.word).toBe(2);
  });

  it("holds the last word to the clip's end and past it", () => {
    expect(litAt(spoken, 1500)?.word).toBe(3);
    expect(litAt(spoken, 9000)?.word).toBe(3);
  });

  it("names the word within the verse being read", () => {
    const timed = {
      ...window,
      times: window.times!.map((t) =>
        t.v === 2
          ? {
              ...t,
              words: [
                [0, 3, 15_100, 15_400],
                [4, 9, 15_500, 15_900],
              ] as Array<[number, number, number, number]>,
            }
          : t,
      ),
    };
    expect(litAt(timed, 2000)).toEqual({ at: "verse:Gen 1:1-3", verse: 1 });
    expect(litAt(timed, 5000)).toEqual({ at: "verse:Gen 1:1-3", verse: 2 });
    expect(litAt(timed, 5100)?.word).toBe(0);
    expect(litAt(timed, 5600)?.word).toBe(1);
  });

  it("finds the last word begun with a binary search", () => {
    const w = spoken.kind === "clip" ? spoken.words! : [];
    expect(wordAt(w, 199)).toBe(-1);
    expect(wordAt(w, 720)).toBe(2);
    expect(wordAt([], 500)).toBe(-1);
  });

  it("keys the same while only the word moves", () => {
    expect(litKey(litAt(spoken, 200))).toBe(litKey(litAt(spoken, 1600)));
  });
});

describe("alignWords", () => {
  it("maps said words onto the page's, skipping what the page leaves out", () => {
    // the clip reads the title first, and the page shows a ref it doesn't say
    const said = "A new heaven. John sees a new heaven and a new earth".split(
      " ",
    );
    const shown = "John sees a new heaven ( Rev 21:1 ) and a new earth".split(
      " ",
    );
    const map = alignWords(said, shown);
    // the title's "A new heaven." is not caught on the page's "a new heaven"
    expect(map.slice(0, 3)).toEqual([-1, -1, -1]);
    expect(map.slice(3)).toEqual([0, 1, 2, 3, 4, 9, 10, 11, 12]);
  });

  it("passes over a title that opens with the text's first word", () => {
    const said = "The valley of dry bones. The hand of the LORD".split(" ");
    const shown = "The hand of the LORD".split(" ");
    expect(alignWords(said, shown)).toEqual([
      -1, -1, -1, -1, -1, 0, 1, 2, 3, 4,
    ]);
  });

  it("matches across case, curly quotes and punctuation", () => {
    expect(alignWords(["God's", "“Behold,"], ["God’s", "Behold"])).toEqual([
      0, 1,
    ]);
  });

  it("never goes back, and passes over a word the page lacks", () => {
    expect(
      alignWords(["one", "twelve", "gates"], ["one", "12", "gates"]),
    ).toEqual([0, -1, 2]);
  });
});
