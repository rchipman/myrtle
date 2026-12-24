import { describe, expect, it } from "vitest";
import { unrespell, unrespellClip } from "./pronounce";

describe("unrespell: the page's spelling of a respelled name", () => {
  it("puts the name back, with its possessive", () => {
    expect(unrespell("In SHY-nar’s plain, BAY-bul rose.")).toBe(
      "In Shinar’s plain, Babel rose.",
    );
  });
  it("leaves other words alone", () => {
    expect(unrespell("Shy and bay")).toBe("Shy and bay");
  });
  it("puts an initialism back in capitals (go-further-initialisms-said)", () => {
    expect(
      unrespell("The Berean-Standard-Bible and the Nett Bible, a net"),
    ).toBe("The BSB and the NET Bible, a net");
  });
  it("moves a clip's word timings with the text", () => {
    const text = "Land of SHY-nar, then BAY-bul.";
    // from, to, start, end: Land of SHY-nar, then BAY-bul
    const words: [number, number, number, number][] = [
      [0, 4, 0, 1],
      [5, 7, 1, 2],
      [8, 15, 2, 3],
      [17, 21, 3, 4],
      [22, 29, 4, 5],
    ];
    const fixed = unrespellClip(text, words);
    expect(fixed.text).toBe("Land of Shinar, then Babel.");
    expect(fixed.words!.map(([f, t]) => fixed.text.slice(f, t))).toEqual([
      "Land",
      "of",
      "Shinar",
      "then",
      "Babel",
    ]);
  });
});
