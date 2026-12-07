import { describe, expect, it } from "vitest";
import { cueVerses } from "./cues";

describe("cueVerses", () => {
  it("reads single verses, runs and lists", () => {
    expect(cueVerses("3")).toEqual([3]);
    expect(cueVerses("1-3")).toEqual([1, 2, 3]);
    expect(cueVerses("3, 7-9")).toEqual([3, 7, 8, 9]);
  });
  it("refuses what does not read", () => {
    expect(cueVerses("5-2")).toBeNull();
    expect(cueVerses("1:3")).toBeNull();
  });
});
