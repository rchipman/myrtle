import { describe, expect, it } from "vitest";
import { changedInPlace, refusal } from "./art-redraw.mjs";

const diff =
  "M\tpublic/art/paths/sketch/a.webp\nA\tpublic/art/paths/sketch/a-v2.webp\nM\tpublic/art/data.json\n";

describe("a redrawn picture takes a new name (redrawn-art-new-name)", () => {
  it("finds only images changed in place, not added ones or other files", () => {
    expect(changedInPlace(diff)).toEqual(["public/art/paths/sketch/a.webp"]);
  });
  it("refuses an in-place change unless the message says why", () => {
    expect(refusal(diff, "Redraw the sketch")).toContain("a.webp");
    expect(
      refusal(diff, "Redraw\n\nart-in-place: same URL is pinned by a print"),
    ).toBeNull();
  });
  it("lets added and renamed pictures through", () => {
    expect(
      refusal("A\tpublic/art/x-v2.webp\nD\tpublic/art/x.webp\n", "m"),
    ).toBeNull();
  });
  it("also catches a type change", () => {
    expect(changedInPlace("T\tpublic/art/x.webp\n")).toEqual([
      "public/art/x.webp",
    ]);
  });
});
