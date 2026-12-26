import { describe, expect, it } from "vitest";
import { SEEN_KEY_RE } from "./model";
import {
  readDwellMs,
  slideReadKey,
  stepsBeforeStamp,
  unreadIn,
  wordCount,
} from "./slide-reads";

describe("slide read marks", () => {
  it("are valid seen keys, even for the longest stop id", () => {
    const k = slideReadKey(
      "beginning-with-moses-and-the-prophets",
      "further-12",
      14,
    );
    expect(k).toMatch(SEEN_KEY_RE);
    expect(k.length).toBeLessThanOrEqual(80);
  });

  it("ask a slide to stay long enough to read, within 2 to 12 seconds", () => {
    expect(readDwellMs(0)).toBe(2000);
    expect(readDwellMs(50)).toBe(4000);
    expect(readDwellMs(1000)).toBe(12_000);
    expect(wordCount("  In the beginning — God  created ")).toBe(5);
  });
});

describe("stepsBeforeStamp", () => {
  const steps = ["where", "read-1", "check-1", "reflect", "stamp"].map(
    (id) => ({ id }),
  );
  it("asks for every step before Reflect, and none without one", () => {
    expect(stepsBeforeStamp(steps)).toBe(3);
    expect(stepsBeforeStamp(steps.slice(0, 2))).toBe(0);
  });
});

describe("unreadIn", () => {
  it("lists an idea deck's pages without a read mark, named", () => {
    const pages = [
      {
        id: "page",
        label: "page",
        slides: 3,
        names: ["page 1", "page 2", "page 3"],
      },
    ];
    const seen = { [slideReadKey("boaz-notices", "page", 1)]: 1 };
    expect(unreadIn("boaz-notices", pages, seen).map((u) => u.name)).toEqual([
      "page 1",
      "page 3",
    ]);
  });
});
