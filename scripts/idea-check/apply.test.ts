import { describe, expect, it } from "vitest";
import {
  at,
  changedFields,
  isOpen,
  openCounts,
  passesOf,
  topOf,
} from "./apply";

const outside = (o: object) => ({
  where: "deeper[0]",
  statement: "x",
  claim: null,
  sourced: true,
  assessment: "widely-held",
  labelOk: true,
  sourceFit: "good",
  key: "o0",
  ...o,
});

describe("idea-check apply", () => {
  it("puts each finding in its passes", () => {
    expect(
      passesOf({ kind: "fix", where: "body[0]", issue: "x", key: "s0" }),
    ).toEqual([1]);
    expect(
      passesOf({ kind: "small", where: "body[0]", issue: "x", key: "s0" }),
    ).toEqual([4]);
    expect(
      passesOf(
        outside({
          assessment: "inaccurate",
          labelOk: false,
          sourceFit: "weak",
        }),
      ),
    ).toEqual([1, 2, 3]);
    expect(passesOf(outside({ sourced: false, sourceFit: "none" }))).toEqual([
      5,
    ]);
  });

  it("reads a where path and its top-level field", () => {
    const idea = { claims: [{}, {}, {}, { position: ["a", "b"] }], card: "c" };
    expect(at(idea, "claims[3].position[1]")).toBe("b");
    expect(at(idea, "card")).toBe("c");
    expect(topOf("claims[3].position[0]")).toBe("claims[3]");
    expect(topOf("card")).toBe("card");
  });

  it("lists changed fields at paragraph level", () => {
    expect(
      changedFields(
        { body: ["a", "b"], card: "c", claims: [1] },
        { body: ["a", "B"], card: "c", claims: [1, 2] },
      ),
    ).toEqual(["body[1]", "claims[1]"]);
  });

  it("counts a finding open until its fix is verified", () => {
    const f = outside({
      assessment: "inaccurate",
      resolved: { 1: { action: "fixed", note: "n", by: "opus", at: "t" } },
    });
    expect(isOpen(f, 1)).toBe(true);
    const done = outside({
      assessment: "inaccurate",
      resolved: {
        1: {
          action: "fixed",
          note: "n",
          by: "opus",
          at: "t",
          verified: { ok: true, by: "sonnet", note: "n", at: "t" },
        },
      },
    });
    expect(isOpen(done, 1)).toBe(false);
    const book = {
      book: "b",
      checked: "",
      commit: "",
      ideas: [{ id: "i", title: "", scripture: [], outside: [done, f] }],
    };
    expect(openCounts(book).inaccurate).toBe(1);
  });
});
