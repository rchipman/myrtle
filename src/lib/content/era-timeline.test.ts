import { describe, expect, it } from "vitest";
import { byWhen, onTimeline } from "./era-timeline";

describe("era timeline", () => {
  it("takes every part of a story book, and a prophet's only when flagged", () => {
    expect(onTimeline("2Kgs", {})).toBe(true);
    expect(onTimeline("Acts", {})).toBe(true);
    expect(onTimeline("Jer", {})).toBe(false);
    expect(onTimeline("Jer", { story: true })).toBe(true);
    expect(onTimeline("Lam", { story: false })).toBe(false);
  });

  it("sorts by when, keeping canon order for a shared year", () => {
    // canon order in, as the era page gathers them
    const rows = [
      { id: "2Kgs 24-25", when: -597 },
      { id: "2Chr 36", when: -538 },
      { id: "Jer 34-45", when: -588 },
      { id: "Lam 1-2", when: -586 },
      { id: "Ezek 1-3", when: -593 },
      { id: "Dan 1-6", when: -570 },
      { id: "Matt 26-28", when: 30 },
      { id: "Mark 11-13", when: 30 },
      { id: "undated" },
    ];
    expect(byWhen(rows, (r) => r.when).map((r) => r.id)).toEqual([
      "2Kgs 24-25",
      "Ezek 1-3",
      "Jer 34-45",
      "Lam 1-2",
      "Dan 1-6",
      "2Chr 36",
      "Matt 26-28",
      "Mark 11-13",
      "undated",
    ]);
  });
});
