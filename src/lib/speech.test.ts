import { describe, expect, it } from "vitest";
import { getPassage } from "./bible/text-core";
import {
  alignQuote,
  findSpeechRanges,
  hasSpeech,
  speechSegments,
  wjQuoteRanges,
  type SpeechRange,
} from "./speech";

const spoken = (text: string, ranges: SpeechRange[]) =>
  speechSegments(text, ranges)
    .filter((s) => s.who)
    .map((s) => `${s.who}:${s.text}`);

describe("findSpeechRanges", () => {
  const text = "And God said, “Let there be light,” and there was light.";
  it("finds authored excerpts", () => {
    expect(
      findSpeechRanges(text, [{ who: "god", text: "“Let there be light,”" }]),
    ).toEqual([{ who: "god", start: 14, end: 35 }]);
  });
  it("drops spans that aren't in the text", () => {
    expect(
      findSpeechRanges(text, [{ who: "god", text: "Let there be dark" }]),
    ).toEqual([]);
  });
  it("finds a repeated phrase in order", () => {
    const t = "“Holy,” he said. “Holy,” they said.";
    const r = findSpeechRanges(t, [
      { who: "god", text: "“Holy,”" },
      { who: "jesus", text: "“Holy,”" },
    ]);
    expect(r.map((x) => x.start)).toEqual([0, 17]);
  });
});

describe("speechSegments", () => {
  it("splits text into plain and spoken runs", () => {
    expect(
      speechSegments("He said, “Come.” They came.", [
        { who: "jesus", start: 9, end: 16 },
      ]),
    ).toEqual([
      { text: "He said, " },
      { text: "“Come.”", who: "jesus" },
      { text: " They came." },
    ]);
  });
  it("lets the first range keep characters where ranges overlap", () => {
    const segs = speechSegments("abcdefgh", [
      { who: "god", start: 0, end: 4 },
      { who: "jesus", start: 2, end: 6 },
    ]);
    expect(segs).toEqual([
      { text: "abcd", who: "god" },
      { text: "ef", who: "jesus" },
      { text: "gh" },
    ]);
  });
  it("merges touching ranges by one speaker and clamps out-of-range ones", () => {
    expect(
      speechSegments("abcdef", [
        { who: "god", start: 0, end: 2 },
        { who: "god", start: 2, end: 3 },
        { who: "jesus", start: 5, end: 99 },
        { who: "jesus", start: -4, end: -1 },
      ]),
    ).toEqual([
      { text: "abc", who: "god" },
      { text: "de" },
      { text: "f", who: "jesus" },
    ]);
  });
  it("returns the text whole with no ranges, and nothing for no text", () => {
    expect(speechSegments("plain", [])).toEqual([{ text: "plain" }]);
    expect(speechSegments("", [{ who: "god", start: 0, end: 3 }])).toEqual([]);
    expect(hasSpeech(speechSegments("plain", []))).toBe(false);
    expect(hasSpeech(undefined)).toBe(false);
  });
});

describe("alignQuote", () => {
  it("maps quote characters to the passage through quote marks, spaces and ellipses", () => {
    const passage = "He said, “Go now.” She went. Then “Stay,” he said.";
    const quote = 'He said, "Go now."  …  "Stay,"';
    const map = alignQuote(quote, passage)!;
    expect(map[0]).toBe(0);
    expect(map[quote.indexOf('"Stay')]).toBe(passage.indexOf("“Stay"));
    expect(map[quote.indexOf("…")]).toBeUndefined();
  });
  it("returns null when the quote isn't in the passage", () => {
    expect(alignQuote("not here", "some passage")).toBeNull();
  });
});

describe("wjQuoteRanges", () => {
  const verses = [
    {
      text: "Then He said, “Follow Me.”",
      wj: [[14, 26]] as [number, number][],
    },
    {
      text: "“I will make you fishers of men.”",
      wj: [[0, 33]] as [number, number][],
    },
    { text: "And they left their nets." },
  ];
  it("maps ranges from several verses into a quote, joining across the verse break", () => {
    const quote = verses.map((v) => v.text).join(" ");
    expect(spoken(quote, wjQuoteRanges(quote, verses))).toEqual([
      "jesus:“Follow Me.” “I will make you fishers of men.”",
    ]);
  });
  it("follows an excerpt and an ellipsis", () => {
    const quote = "He said, “Follow Me.” … fishers of men.” And they left";
    expect(spoken(quote, wjQuoteRanges(quote, verses))).toEqual([
      "jesus:“Follow Me.” … fishers of men.”",
    ]);
  });
  it("gives nothing when no verse has ranges or the quote doesn't align", () => {
    expect(wjQuoteRanges("And they left", [verses[2]])).toEqual([]);
    expect(wjQuoteRanges("Not in it", verses)).toEqual([]);
  });
  it("works on the imported text (Mark 2:8-9)", () => {
    const passage = getPassage("BSB", "Mark 2:8-9");
    const quote =
      "“Why are you thinking these things in your hearts?” He asked. “Which is easier";
    expect(spoken(quote, wjQuoteRanges(quote, passage))).toEqual([
      "jesus:“Why are you thinking these things in your hearts?”",
      "jesus:“Which is easier",
    ]);
  });
});
