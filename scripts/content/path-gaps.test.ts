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
