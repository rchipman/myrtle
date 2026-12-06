import { describe, expect, it } from "vitest";
import { markNames, namesOf } from "./names-core";

const FORMS: Record<string, string[]> = {
  isaac: ["Isaac"],
  "mount-moriah": ["Mount Moriah", "Moriah"],
  lord: ["LORD", "God"],
  jesus: ["Jesus"],
};
const formsOf = (id: string) => FORMS[id] ?? [];

describe("namesOf", () => {
  it("keeps capitalised names, longest first", () => {
    expect(
      namesOf({ name: "Satan", aliases: ["worthless", "Beelzebub", "Devil"] }),
    ).toEqual(["Beelzebub", "Satan", "Devil"]);
    expect(namesOf({ name: "a wife of Eliphaz", aliases: [] })).toEqual([]);
  });
});

describe("markNames", () => {
  it("marks each name once, at a whole word", () => {
    const seen = new Set<string>();
    expect(
      markNames(
        "Isaac's son went to Moriah, and Isaac followed.",
        ["isaac", "mount-moriah"],
        formsOf,
        seen,
      ),
    ).toEqual([
      { text: "Isaac", id: "isaac" },
      "'s son went to ",
      { text: "Moriah", id: "mount-moriah" },
      ", and Isaac followed.",
    ]);
    expect([...seen].sort()).toEqual(["isaac", "mount-moriah"]);
  });
  it("prefers the longer form", () => {
    expect(
      markNames("on Mount Moriah", ["mount-moriah"], formsOf, new Set()),
    ).toEqual(["on ", { text: "Mount Moriah", id: "mount-moriah" }]);
  });
  it("skips names already marked in the section, and the LORD", () => {
    expect(
      markNames(
        "The LORD spoke to Isaac.",
        ["lord", "isaac"],
        formsOf,
        new Set(["isaac"]),
      ),
    ).toEqual(["The LORD spoke to Isaac."]);
  });
  it("leaves names the text spells differently", () => {
    expect(markNames("Iesus wept.", ["jesus"], formsOf, new Set())).toEqual([
      "Iesus wept.",
    ]);
  });
  it("does not match inside a longer word", () => {
    expect(markNames("Isaacson", ["isaac"], formsOf, new Set())).toEqual([
      "Isaacson",
    ]);
  });
});
