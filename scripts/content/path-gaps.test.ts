import { describe, expect, it } from "vitest";
import { pathGaps } from "./path-gaps";

const stop = (id: string, verses: string[]) => ({
  id,
  ideas: [{ id: `${id}-idea`, verses, whereToRead: [] }],
});
const refs = (...stops: string[][]) =>
  pathGaps(stops.map((v, i) => stop(`s${i}`, v))).map((s) =>
    s.gaps.map((g) => `${g.what} ${g.gap.ref}`),
  );

describe("pathGaps", () => {
  it("prints the text between two stops, across chapters", () => {
    expect(refs(["Luke 10:25-37"], ["Luke 11:2-4"])).toEqual([
      [],
      ["between Luke 10:38-11:1"],
    ]);
  });

  it("starts from the last verse a stop reads, in whatever order its ideas come", () => {
    expect(
      refs(["Luke 15:11-32", "Luke 15:1-7"], ["Luke 16:19-21"])[1],
    ).toEqual(["between Luke 16:1-18"]);
  });

  it("on a jump, prints the chapter it leaves and the lead-up to where it lands", () => {
    expect(refs(["Matt 13:44-50"], ["Luke 10:25-37"])[1]).toEqual([
      "left Matthew 13:51-58",
      "lead-up Luke 9:1-10:24",
    ]);
  });

  it("goes on from where a book was left, after a stop in another", () => {
    expect(
      refs(["Luke 15:11-32"], ["Matt 18:21-35"], ["Luke 16:19-31"])[2],
    ).toEqual(["between Luke 16:1-18"]);
  });

  it("doesn't count a cross-reference far ahead in the same book as read", () => {
    expect(refs(["Mark 1:17-20", "Mark 10:28"], ["Mark 2:1-12"])[1]).toEqual([
      "between Mark 1:21-45",
    ]);
  });

  it("doesn't count an idea's cross-references in other books as read", () => {
    expect(
      refs(["Deut 6:4-9", "Mark 12:29-31"], ["Josh 1:1-9"], ["Mark 1:9-11"]),
    ).toEqual([
      [],
      ["left Deuteronomy 6:10-25"],
      ["left Joshua 1:10-18", "lead-up Mark 1:1-8"],
    ]);
  });

  it("says when a stop goes back over what was read, or nothing is between", () => {
    const [, again, next] = pathGaps([
      stop("a", ["Luke 15:1-10"]),
      stop("b", ["Luke 15:1-32"]),
      stop("c", ["Luke 16:1-2"]),
    ]);
    expect([again.back, again.gaps]).toEqual([true, []]);
    expect([next.back, next.gaps]).toEqual([false, []]);
  });
});
