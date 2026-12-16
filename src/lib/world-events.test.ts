import { describe, expect, it } from "vitest";
import { dateSpan } from "./then-now";
import { eventsAround, formatYears } from "./world-events";

const ev = (id: string, from: number, to = from) => ({
  id,
  title: `Event ${id}`,
  type: "war" as const,
  year: { from, to },
  about: true,
  region: "Greece",
  claim: { text: `Text ${id}` },
  status: "draft",
});
const EVENTS = [
  ev("marathon", -490),
  ev("parthenon", -447, -432),
  ev("socrates", -399),
  ev("pyramid", -2560),
  ev("vesuvius", 79),
  ev("colosseum", 80),
];

describe("dateSpan", () => {
  it("reads BC ranges as negative years", () => {
    expect(dateSpan("538 to 332 BC")).toEqual([-538, -332]);
    expect(dateSpan("20 or 19 BC")).toEqual([-20, -19]);
  });
  it("reads AD dates", () => {
    expect(dateSpan("AD 70")).toEqual([70, 70]);
    expect(dateSpan("AD 50-60")).toEqual([50, 60]);
  });
});

describe("formatYears", () => {
  it("formats single years, ranges and the BC/AD crossing", () => {
    expect(formatYears(-490, -490, false)).toBe("490 BC");
    expect(formatYears(-1479, -1458, true)).toBe("About 1479 to 1458 BC");
    expect(formatYears(79, 79, false)).toBe("AD 79");
    expect(formatYears(-4, 30, true)).toBe("About 4 BC to AD 30");
  });
});

describe("eventsAround", () => {
  it("finds events inside a span and none far away", () => {
    const ids = eventsAround("538 to 332 BC", "x", EVENTS).map((e) => e.id);
    expect(ids.sort()).toEqual(["marathon", "parthenon", "socrates"]);
  });
  it("widens the margin until two turn up", () => {
    const ids = eventsAround("AD 70", "x", EVENTS).map((e) => e.id);
    expect(ids.sort()).toEqual(["colosseum", "vesuvius"]);
  });
  it("starts different chips at different events, keeping the same set", () => {
    const firsts = new Set(
      ["a", "b", "c", "d", "e", "f"].map(
        (s) => eventsAround("538 to 332 BC", s, EVENTS)[0].id,
      ),
    );
    expect(firsts.size).toBeGreaterThan(1);
    expect(eventsAround("538 to 332 BC", "a", EVENTS)).toEqual(
      eventsAround("538 to 332 BC", "a", EVENTS),
    );
  });
  it("shows the year ready to read", () => {
    expect(eventsAround("490 BC", "x", EVENTS)[0].when).toMatch(/BC$/);
  });
});
