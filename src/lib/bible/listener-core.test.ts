import { describe, expect, it } from "vitest";
import {
  addListeners,
  emptyListeners,
  type ListenerChapter,
  type Quote,
} from "./listener-core";

const look = {
  isGod: (q: Quote) => q.who === "lord",
  isPerson: (id: string) => id !== "egypt",
  forms: (id: string) =>
    ({ moses: ["Moses"], abraham: ["Abram", "Abraham"], sarah: ["Sarah"] })[
      id
    ] ?? [id],
};

/** A quote that starts where its verse's own text says the opening mark is. */
const quote = (verses: Map<number, string>, v: number, who: string): Quote => {
  const text = verses.get(v)!;
  const at = text.indexOf("“");
  return { from: [v, at], to: [v, text.length], text: text.slice(at), who };
};

describe("who God speaks to", () => {
  it("reads the listener from the narration, and 'him' after it", () => {
    const verses = new Map([
      [1, "Then the LORD said to Moses, “Go to Pharaoh.”"],
      [2, "And the LORD said to him, “Take your staff.”"],
      [3, "God said, “Let there be light.”"],
      [4, "This is what the LORD says: “Let My people go.”"],
    ]);
    const ch: ListenerChapter = {
      verses,
      names: { "1": ["moses"], "4": ["egypt"] },
      quotes: [1, 2, 3, 4].map((v) => quote(verses, v, "lord")),
    };
    const l = addListeners(emptyListeners(), [ch], look);
    expect(l.to.get("moses")).toBe(2);
    expect(l.prophetic).toBe(1);
    expect(l.unnamed).toBe(1);
    expect(l.total).toBe(4);
  });

  it("answers whoever just spoke, under any of their names", () => {
    const verses = new Map([
      [1, "The word of the LORD came to Abram: “Do not be afraid.”"],
      [2, "But Sarah said, “I did not laugh.”"],
      [3, "“No,” replied the LORD, “you did laugh.”"],
    ]);
    const ch: ListenerChapter = {
      verses,
      names: { "1": ["abraham"], "2": ["sarah"] },
      quotes: [
        quote(verses, 1, "lord"),
        quote(verses, 2, "sarah"),
        {
          from: [3, verses.get(3)!.indexOf("“you")],
          to: [3, 40],
          text: "“you did laugh.”",
          who: "lord",
        },
      ],
    };
    const l = addListeners(emptyListeners(), [ch], look);
    expect(l.to.get("abraham")).toBe(1);
    expect(l.to.get("sarah")).toBe(1);
  });
});
