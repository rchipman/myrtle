import { describe, expect, it } from "vitest";
import { divePictureSrc } from "./dive-picture-name";

describe("a dive picture's file names its source, not its slot alone", () => {
  it("keeps two picks for one slot apart", () => {
    const a = divePictureSrc("moses", "sections[3].inserts[0]", "File:A.jpg");
    const b = divePictureSrc("moses", "sections[3].inserts[0]", "File:B.jpg");
    expect(a).not.toBe(b);
    expect(a).toMatch(
      /^\/art\/dives\/moses\/sections-3-inserts-0-[0-9a-f]{6}\.webp$/,
    );
  });
  it("is the same file for the same pick, so a run can be repeated", () => {
    expect(divePictureSrc("moses", "hero", "File:A.jpg")).toBe(
      divePictureSrc("moses", "hero", "File:A.jpg"),
    );
  });
});
