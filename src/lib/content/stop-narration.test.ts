import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { stopScript, type NarrationPart } from "./stop-narration";

const verses = (parts: NarrationPart[] | undefined, ref: string) =>
  parts?.find(
    (p): p is Extract<NarrationPart, { kind: "verses" }> =>
      p.kind === "verses" && p.ref === ref,
  );

describe("follow along targets (path-narration-follow-along)", () => {
  it("lights each verse on the quote that shows it, across two cards", () => {
    const script = stopScript({
      path: "whole-story",
      stop: "abrahams-call",
      arcEnds: false,
      last: false,
      ideas: [{ id: "leave-your-country", verses: ["Gen 12:1", "Gen 12:2-3"] }],
    });
    const window = verses(script?.["read-1"], "Gen 12:1-3");
    expect(window?.at).toBe("verse:Gen 12:1");
    expect(window?.times?.map((t) => [t.v, t.at])).toEqual([
      [1, undefined],
      [2, "verse:Gen 12:2-3"],
      [3, "verse:Gen 12:2-3"],
    ]);
    // the lead-in marks the quote it leads into
    const lead = script?.["read-1"].find(
      (p) => p.kind === "clip" && p.at === "verse:Gen 12:1",
    );
    expect(lead).toBeDefined();
  });

  it("marks an idea's quote cards when it has no verses of its own", () => {
    const script = stopScript({
      path: "whole-story",
      stop: "a-road-through-the-sea",
      arcEnds: false,
      last: false,
      ideas: [{ id: "passover-lamb", quotes: ["Exod 12:13", "1Cor 5:7"] }],
    });
    const ats = script?.["read-1"].flatMap((p) =>
      p.kind !== "pause" && p.at ? [p.at] : [],
    );
    expect(ats).toContain("verse:Exod 12:13");
    expect(ats).toContain("verse:1Cor 5:7");
  });

  it("targets only the quotes the deck shows: an idea's verses, not its quotes", () => {
    const script = stopScript({
      path: "whole-story",
      stop: "in-the-beginning",
      arcEnds: false,
      last: false,
      ideas: [{ id: "good-world", verses: ["Gen 1:1"], quotes: ["Gen 1:1-3"] }],
    });
    const window = verses(script?.["read-1"], "Gen 1:1-3");
    expect(window?.at).toBe("verse:Gen 1:1");
    // verse 1 on its quote; 2 and 3 shown nowhere, so nothing lit
    expect(window?.times?.map((t) => [t.v, t.at])).toEqual([
      [1, undefined],
      [2, null],
      [3, null],
    ]);
  });

  it("names the opening, the bridges and the question", () => {
    const script = stopScript({
      path: "whole-story",
      stop: "in-the-beginning",
      arcEnds: false,
      last: false,
      ideas: [],
    });
    const at = (step: string) =>
      script?.[step].flatMap((p) => (p.kind === "clip" && p.at ? [p.at] : []));
    expect(at("where")).toContain("opening");
    expect(at("reflect")).toContain("reflect");
  });
});
