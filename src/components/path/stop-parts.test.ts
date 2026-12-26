import { describe, expect, it } from "vitest";
import { unreadLines, type StopPart } from "./stop-parts";

// stamp-needs-every-slide-read: the stamp slide names what is unread by the
// parts list's own lines, each to its first slide not read.
const parts: StopPart[] = [
  { label: "Where we are", names: ["Noah", "Noah", "Gen 6"] },
  { label: "Check 1", names: null, quiz: true },
];

describe("unreadLines", () => {
  it("gives a line its first unread slide and its count", () => {
    const got = unreadLines(parts, (i, s) => i === 0 && s === 0);
    expect(got.map((u) => [u.step, u.slide, u.name, u.count])).toEqual([
      [0, 1, "Noah", 1],
      [0, 2, "Genesis 6", 1],
      [1, 0, "", 1],
    ]);
    expect(got[2]).toMatchObject({ label: "Check 1", quiz: true });
  });

  it("is empty once every slide is read", () => {
    expect(unreadLines(parts, () => true)).toEqual([]);
  });
});
