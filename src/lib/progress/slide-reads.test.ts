import { describe, expect, it } from "vitest";
import { SEEN_KEY_RE } from "./model";
import {
  readDwellMs,
  slideReadKey,
  slidesAsked,
  unreadIn,
  unreadSlides,
  wordCount,
} from "./slide-reads";

// stamp-needs-every-slide-read: every slide before Reflect, in the steps the
// reader's mode shows, must carry its read mark before the stop's stamp.
const steps = [
  { id: "where", label: "Where we are", slides: 2, names: ["A", "Gen 6"] },
  {
    id: "read-1",
    label: "Read 1",
    slides: 3,
    names: ["Noah", "Noah", "Gen 9"],
  },
  { id: "check-1", label: "Check 1", slides: 1 },
  { id: "reflect", label: "Reflect", slides: 1 },
  { id: "where-next", label: "Where next", slides: 1 },
];
const all = (ids: Array<[string, number]>) =>
  Object.fromEntries(ids.map(([s, n]) => [slideReadKey("stop", s, n), 1]));

describe("unreadSlides", () => {
  it("asks for every slide before Reflect, in order, named", () => {
    const left = unreadSlides("stop", steps, {});
    expect(left.map((u) => `${u.step}:${u.slide}:${u.name}`)).toEqual([
      "0:0:A",
      "0:1:Gen 6",
      "1:0:Noah",
      "1:1:Noah",
      "1:2:Gen 9",
      "2:0:Check 1",
    ]);
  });

  it("a jump from the first slide to the last leaves the rest unread", () => {
    const left = unreadSlides("stop", steps, all([["where", 0]]));
    expect(left).toHaveLength(5);
    expect(left[0]).toMatchObject({ step: 0, slide: 1 });
  });

  it("is empty once every slide asked for is read; Reflect and after are not asked", () => {
    const read = all([
      ["where", 0],
      ["where", 1],
      ["read-1", 0],
      ["read-1", 1],
      ["read-1", 2],
      ["check-1", 0],
    ]);
    expect(unreadSlides("stop", steps, read)).toEqual([]);
  });

  it("an Explorer's steps, without the check, need no answers", () => {
    const explorer = steps.filter((s) => !s.id.startsWith("check-"));
    const read = all([
      ["where", 0],
      ["where", 1],
      ["read-1", 0],
      ["read-1", 1],
      ["read-1", 2],
    ]);
    expect(unreadSlides("stop", explorer, read)).toEqual([]);
    expect(unreadSlides("stop", steps, read)).toHaveLength(1);
  });

  it("asks for nothing on a deck without Reflect", () => {
    expect(unreadSlides("stop", steps.slice(0, 3), {})).toEqual([]);
  });

  it("marks for another stop don't count", () => {
    const other = { [slideReadKey("elsewhere", "where", 0)]: 1 };
    expect(unreadSlides("stop", steps, other)).toHaveLength(6);
  });
});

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

describe("slidesAsked", () => {
  it("counts every slide before Reflect", () => {
    expect(slidesAsked(steps)).toBe(6);
    expect(slidesAsked(steps.slice(0, 2))).toBe(0);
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
