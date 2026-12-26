import { describe, expect, it } from "vitest";
import { ideaPictures } from "./idea-art";

// An idea with no art of its own (no entry in content/art/ideas.json) falls
// back to the chapter pictures its passages meet (further-picture-by-verses).
describe("ideaPictures", () => {
  const babel = "/art/ideas/genesis/bruegel-babel.webp";

  it("takes no chapter picture whose verses the passage misses", () => {
    const srcs = ideaPictures("genesis", "no-own-art", ["Gen 11:27-32"]).map(
      (s) => s.image?.src,
    );
    expect(srcs).not.toContain(babel);
  });

  it("a later passage in the same chapter still meets the picture", () => {
    const srcs = ideaPictures("genesis", "no-own-art", [
      "Gen 11:27-32",
      "Gen 11:1-9",
    ]).map((s) => s.image?.src);
    expect(srcs).toEqual([babel]);
  });
});
