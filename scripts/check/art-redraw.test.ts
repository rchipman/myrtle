import { describe, expect, it } from "vitest";
import { changedInPlace, refusal } from "./art-redraw.mjs";

// as `git diff --name-status -z` gives it
const z = (...f: string[]) => f.map((x) => `${x}\0`).join("");
const diff = z(
  "M",
  "public/art/paths/sketch/a.webp",
  "A",
  "public/art/paths/sketch/a-v2.webp",
  "M",
  "public/art/data.json",
);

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
      refusal(z("A", "public/art/x-v2.webp", "D", "public/art/x.webp"), "m"),
    ).toBeNull();
  });
  it("also catches a type change", () => {
    expect(changedInPlace(z("T", "public/art/x.webp"))).toEqual([
      "public/art/x.webp",
    ]);
  });
  it("takes no reason from the lines after a bare tag", () => {
    expect(
      refusal(
        diff,
        "Redraw\n\nart-in-place:\n\nCo-Authored-By: Claude <noreply@anthropic.com>\n",
      ),
    ).toContain("a.webp");
  });
  it("reads a name with a quote, a tab or a backslash as it is", () => {
    const odd = 'public/art/ideas/he said "go"\tnow\\.webp';
    expect(changedInPlace(z("M", odd))).toEqual([odd]);
  });
});
