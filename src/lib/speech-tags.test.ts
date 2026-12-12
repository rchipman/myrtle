import { describe, expect, it } from "vitest";
import { speechByVerse, type TaggedQuote } from "./speech-tags";

const q = (over: Partial<TaggedQuote>): TaggedQuote => ({
  id: "q1",
  from: [1, 0],
  to: [1, 5],
  text: "",
  checked: true,
  ...over,
});
const names = (id: string) => ({ abraham: "Abraham" })[id];

describe("speechByVerse", () => {
  it("splits a quote across verses, gold for God", () => {
    const out = speechByVerse(
      [q({ who: "lord", from: [6, 19], to: [7, 10] })],
      new Map([
        [6, 40],
        [7, 30],
      ]),
      () => "God",
    );
    expect(out.get(6)).toEqual([
      {
        start: 19,
        end: 40,
        speaker: "God",
        who: "lord",
        divine: "god",
        god: true,
      },
    ]);
    expect(out.get(7)).toEqual([
      {
        start: 0,
        end: 10,
        speaker: "God",
        who: "lord",
        divine: "god",
        god: true,
      },
    ]);
  });

  it("marks God's speakers, by id or by a label with no id", () => {
    const lengths = new Map([[1, 30]]);
    const god = (label: string) =>
      speechByVerse([q({ label, to: [1, 20] })], lengths, names).get(1)?.[0]
        ?.god;
    expect(god("the Spirit")).toBe(true);
    expect(god("God, as Moses puts it")).toBe(true);
    expect(god("God's people")).toBeUndefined();
    expect(god("the LORD’s angel")).toBeUndefined();
  });

  it("puts a quote within a quote first, so its speaker wins", () => {
    const out = speechByVerse(
      [
        q({ id: "q1", who: "abraham", from: [2, 0], to: [2, 50] }),
        q({ id: "q2", who: "lord", within: "q1", from: [2, 10], to: [2, 20] }),
      ],
      new Map([[2, 60]]),
      names,
    );
    expect(out.get(2)?.map((r) => r.divine ?? r.speaker)).toEqual([
      "god",
      "Abraham",
    ]);
  });

  it("uses the label where there is no single speaker", () => {
    const out = speechByVerse(
      [q({ label: "the builders" })],
      new Map([[1, 9]]),
      names,
    );
    expect(out.get(1)).toEqual([{ start: 0, end: 5, speaker: "the builders" }]);
  });
});
