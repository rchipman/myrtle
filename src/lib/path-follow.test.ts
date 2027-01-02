import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { unrespell } from "@/lib/pronounce";
import {
  alignTimed,
  alignWords,
  blockStarts,
  joinPieces,
  joinText,
  litAt,
  litKey,
  partLength,
  plain,
  samePlace,
  sameStretch,
  SHOWN_WORD,
  wordAt,
} from "./path-follow";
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

describe("an idea's title, lit as its clip says it (narration-title-word-light)", () => {
  // the Whole Story's idea clips as voiced, and each idea as the deck shows
  // it: the title's h3 and the body paragraphs, both `data-said="idea"`
  const manifest = JSON.parse(
    readFileSync("data/audio/narration/whole-story.json", "utf8"),
  ) as Record<string, { text: string }>;
  const timings = JSON.parse(
    readFileSync("data/audio/narration/whole-story.words.json", "utf8"),
  ) as Record<string, Array<[number, number, number, number]>>;
  const ideaDirs = [
    ...readdirSync("content/books").map((b) => `content/books/${b}/ideas`),
    ...readdirSync("content/beyond").map((t) => `content/beyond/${t}/ideas`),
  ];
  const idea = (id: string) => {
    const dir = ideaDirs.find((d) => existsSync(`${d}/${id}.json`));
    return JSON.parse(readFileSync(`${dir}/${id}.json`, "utf8")) as {
      title: string;
      body: string[];
    };
  };
  const words = (t: string) => t.match(/[\p{L}\p{N}'’]+/gu) ?? [];
  const keys = Object.keys(manifest).filter(
    (k) => k.startsWith("_idea/") && timings[k]?.length,
  );

  it("covers the Whole Story's idea clips", () => {
    expect(keys.length).toBeGreaterThan(50);
  });

  it.each(keys)("%s: every title word maps to the title, in order", (key) => {
    const { title, body } = idea(key.slice("_idea/".length));
    const { text } = manifest[key];
    expect(unrespell(text).startsWith(title)).toBe(true);
    const said = timings[key].map(([from, to]) => text.slice(from, to));
    const heading = words(title);
    const map = alignWords(said, [...heading, ...words(body.join(" "))]);
    // the title is the clip's first words: each lights its own word in the
    // h3, then the body begins where the title ends, none skipped between
    const titled = timings[key].slice(0, heading.length);
    expect(map.slice(0, titled.length)).toEqual(heading.map((_, i) => i));
    expect(map[titled.length]).toBe(heading.length);
  });
});

describe("SHOWN_WORD", () => {
  const words = (t: string) => t.match(SHOWN_WORD) ?? [];
  it("keeps hyphenated words whole", () => {
    expect(words("Abram was seventy-five, a go-between.")).toEqual([
      "Abram",
      "was",
      "seventy-five",
      "a",
      "go-between",
    ]);
    expect(words("a son-in-law\u2011ish\u00ADx")).toEqual([
      "a",
      "son-in-law\u2011ish\u00ADx",
    ]);
  });
  it("still splits at en and em dashes and a loose hyphen", () => {
    expect(words("Gen 1\u20133 so\u2014then a - b")).toEqual([
      "Gen",
      "1",
      "3",
      "so",
      "then",
      "a",
      "b",
    ]);
  });
  it("lines a hyphenated said word up with the shown one", () => {
    const shown = words("he was seventy-five then");
    expect(alignWords(["he", "was", "seventy-five", "then"], shown)).toEqual([
      0, 1, 2, 3,
    ]);
  });
});

describe("a Go further's Evidence lights every word (word-light-possessives-hyphens)", () => {
  type Claim = {
    text: string;
    certainty: string;
    refs?: string[];
    positions?: { label: string; text: string }[];
  };
  // where each idea's file is, by its id
  const ideaFile = new Map<string, string>();
  for (const book of readdirSync("content/books"))
    if (existsSync(`content/books/${book}/ideas`))
      for (const f of readdirSync(`content/books/${book}/ideas`))
        ideaFile.set(
          f.replace(/\.json$/, ""),
          `content/books/${book}/ideas/${f}`,
        );
  /** A claim as ClaimLine lays it out: the badge and refs, the claim, then
   * each position's label above its view, each in a block of its own. */
  const laidOut = (c: Claim) => [
    { data: c.certainty, block: 1 },
    ...(c.refs?.length ? [{ data: c.refs.join("; "), block: 1 }] : []),
    { data: c.text, block: 2 },
    ...(c.positions ?? []).flatMap((p, i) => [
      { data: p.label, block: 3 + 2 * i },
      { data: p.text, block: 4 + 2 * i },
    ]),
  ];
  const words = (s: string) => [...s.matchAll(SHOWN_WORD)].map((m) => m[0]);

  for (const path of ["christmas", "whole-story"]) {
    it(`on ${path}, the first word of each line too`, () => {
      const dir = "data/audio/narration";
      const manifest = JSON.parse(readFileSync(`${dir}/${path}.json`, "utf8"));
      const timed = JSON.parse(
        readFileSync(`${dir}/${path}.words.json`, "utf8"),
      );
      const dark: string[] = [];
      let checked = 0;
      for (const key of Object.keys(manifest)) {
        const m = /^_further\/([^/]+)\/claim-\d+$/.exec(key);
        const file = m && ideaFile.get(m[1]);
        if (!file || !timed[key]) continue;
        const text: string = manifest[key].text;
        const claims: Claim[] = JSON.parse(readFileSync(file, "utf8")).claims;
        const claim = claims.find((c) => text.includes(c.text));
        if (!claim) continue;
        const { all } = joinText(laidOut(claim));
        const shown = words(all);
        const lit = new Set(alignTimed(text, timed[key], shown));
        // every word of the claim and its positions the clip says is lit
        // (a ref in parentheses is left out, as the voice leaves it)
        const told = [
          claim.text,
          ...(claim.positions ?? []).flatMap((p) => [p.label, p.text]),
        ]
          .join(" ")
          .replace(/\([^)]*\)/g, "");
        // the badge and refs above the claim are not said
        const above = words(
          joinText(laidOut(claim).filter((n) => n.block === 1)).all,
        ).length;
        // each told word, as often as it is told, has a lit word on the page
        // (numbers and numerals are said as words, "two hundred")
        const litCount = new Map<string, number>();
        shown.forEach((w, k) => {
          if (k >= above && lit.has(k))
            litCount.set(plain(w), (litCount.get(plain(w)) ?? 0) + 1);
        });
        for (const w of words(told)) {
          if (/\d|^[IVXL]+$/.test(w)) continue;
          const n = litCount.get(plain(w)) ?? 0;
          if (n > 0) litCount.set(plain(w), n - 1);
          else dark.push(`${key}: ${w}`);
        }
        checked++;
      }
      expect(dark).toEqual([]);
      expect(checked).toBeGreaterThan(path === "christmas" ? 10 : 50);
    });
  }

  it("keeps a drop cap's letter with the rest of its word", () => {
    const p = {};
    const { all, starts } = joinText([
      { data: "I", block: p },
      { data: "n the beginning", block: p },
    ]);
    expect(words(all)).toEqual(["In", "the", "beginning"]);
    expect(starts).toEqual([0, 1]);
  });

  it("parts a label from the line under it", () => {
    const { all, starts } = joinText([
      { data: "Both Joseph's", block: 1 },
      { data: "Both trace Joseph's line", block: 2 },
    ]);
    expect(words(all)).toEqual([
      "Both",
      "Joseph's",
      "Both",
      "trace",
      "Joseph's",
      "line",
    ]);
    expect(starts).toEqual([0, 14]);
  });
});

describe("when each answer is read (question-choices-lit-as-read)", () => {
  // the words of `text`, 100 ms apart, each in the block its sentence names
  const timedWords = (text: string) =>
    [...text.matchAll(/[\p{L}\p{N}'’:]+(?:,\d+)?/gu)].map(
      (m, i) =>
        [m.index, m.index + m[0].length, i * 100, i * 100 + 80] as const,
    );
  const starts = (text: string, blocks: string[]) => {
    const words = timedWords(text);
    const shown = blocks.flatMap((b, block) =>
      b.split(" ").map((w) => ({ w, block })),
    );
    const map = alignTimed(
      text,
      words,
      shown.map((s) => s.w),
    );
    return blockStarts(
      text,
      words,
      map.map((k) => shown[k]?.block),
      blocks.length,
    );
  };

  it("starts each answer at its first word", () => {
    expect(
      starts("Where did he go? Tyre. Joppa. Far off.", [
        "Where did he go?",
        "Tyre",
        "Joppa",
        "Far off",
      ]),
    ).toEqual([0, 400, 500, 600]);
  });

  it("starts with the sentence where its first words are shown another way", () => {
    expect(
      starts("Which verse? Chapter 1, verse 12, the factions. The race.", [
        "Which verse?",
        "1:12, the factions",
        "The race",
      ]),
    ).toEqual([0, 200, 800]);
  });

  it("gives an answer with no word matched the next sentence said", () => {
    expect(
      starts("How many men? Thirty thousand. Six. Ten.", [
        "How many men?",
        "30,000",
        "Six",
        "Ten",
      ]),
    ).toEqual([0, 300, 500, 600]);
  });

  it("leaves out an answer that is not said", () => {
    expect(starts("Who? Ann.", ["Who?", "Bo", "Ann"])).toEqual([
      0,
      undefined,
      100,
    ]);
  });
});

// The aligner times only A to Z, so "Doré" comes as "Dor" and "Étienne" as
// "tienne" (path-slide-pictures-exodus).
describe("a name that opens or ends on an accented letter", () => {
  it("lights whole, beside the words around it", () => {
    const text = "By Gustave Doré, then Étienne and Derviš.";
    const timed = [..."By|Gustave|Dor|then|tienne|and|Dervi".split("|")].map(
      (w) => [text.indexOf(w), text.indexOf(w) + w.length, 0, 0],
    );
    const shown = text.match(SHOWN_WORD) ?? [];
    expect(alignTimed(text, timed, shown)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });
});

// picture-told-after-its-own-slide: an idea's clip in two pieces, its first
// slide's picture told between them
describe("an idea's clip in pieces", () => {
  const whole: NarrationPart = {
    kind: "clip",
    src: "/audio/idea.mp3",
    ms: 10_000,
    text: "One two. Three four.",
    at: "idea",
    words: [
      [0, 3, 0, 1000],
      [4, 7, 1000, 4000],
      [9, 14, 5000, 7000],
      [15, 19, 7000, 9800],
    ],
  };
  const one: NarrationPart = { ...whole, end: 4500, cards: [0, 0] };
  const two: NarrationPart = { ...whole, start: 4500, cards: [1, 1] };
  const pic: NarrationPart = {
    kind: "clip",
    src: "/audio/pic.mp3",
    ms: 3000,
    text: "A picture.",
    picture: "/art/x.webp",
    card: 0,
  };
  const breath: NarrationPart = { kind: "pause", ms: 600, breath: true };
  const told = [one, breath, pic, breath, two];

  it("plays each piece for its own length, the whole clip between them", () => {
    expect(partLength(one) + partLength(two)).toBe(partLength(whole));
  });

  it("lights a later piece's words by the file's own time", () => {
    expect(litAt(one, 1200)).toEqual({ at: "idea", word: 1 });
    // the silence at its head is not the slide before's last word
    expect(litAt(two, 100)).toEqual({ at: "idea" });
    expect(litAt(two, 600)).toEqual({ at: "idea", word: 2 });
    expect(litAt(two, 3000)).toEqual({ at: "idea", word: 3 });
  });

  it("is one part again with no picture told between", () => {
    const [p, ...rest] = joinPieces([one, two]);
    expect(rest).toEqual([]);
    expect(p).toEqual({ ...whole, cards: [0, 1] });
    expect(partLength(p)).toBe(10_000);
    expect(joinPieces(told)).toEqual(told);
  });

  it("is another stretch once joined, though it starts at the same place", () => {
    const [joined] = joinPieces([one, two]);
    expect(sameStretch(one, joined)).toBe(false);
    expect(sameStretch(joined, one)).toBe(false);
    expect(sameStretch(one, { ...one })).toBe(true);
    expect(sameStretch(breath, breath)).toBe(true);
  });

  it("keeps the voice's place when the pictures are left out, and back", () => {
    const joined = joinPieces([one, two]);
    // in the first slide, and in the second
    expect(samePlace(told, 0, 2000, joined)).toEqual({ part: 0, into: 2000 });
    expect(samePlace(told, 4, 500, joined)).toEqual({ part: 0, into: 5000 });
    // while the picture is told: on to the slide after it
    expect(samePlace(told, 2, 900, joined)).toEqual({ part: 0, into: 4500 });
    expect(samePlace(joined, 0, 5000, told)).toEqual({ part: 4, into: 500 });
    // at the very cut: the slide about to be read
    expect(samePlace(told, 4, 0, told)).toEqual({ part: 4, into: 0 });
    // nothing kept after it: the step is done
    expect(samePlace([one, breath, pic], 2, 0, [one])).toEqual({
      part: 1,
      into: 0,
    });
  });
});
