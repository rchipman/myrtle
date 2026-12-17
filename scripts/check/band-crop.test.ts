import { describe, expect, it } from "vitest";
import { bandBox, distance } from "./band-crop";

describe("bandBox", () => {
  it("keeps a tall picture's full width and slides the band by its focus", () => {
    // 900 wide → a band 506 tall; 1200 - 506 = 694 to slide over
    expect(bandBox(900, 1200, [0.5, 0])).toEqual({
      left: 0,
      top: 0,
      width: 900,
      height: 506,
    });
    expect(bandBox(900, 1200, [0.5, 1]).top).toBe(694);
    expect(bandBox(900, 1200, [0.5, 0.5]).top).toBe(347);
  });

  it("keeps a wide picture's full height and slides across", () => {
    // 1000 tall → a band 1778 wide; 2000 - 1778 = 222 to slide over
    expect(bandBox(2000, 1000, [0.1, 0.4])).toEqual({
      left: 22,
      top: 0,
      width: 1778,
      height: 1000,
    });
  });

  it("centres when there is no focus", () => {
    expect(bandBox(1000, 1000).top).toBe(219);
  });
});

describe("distance", () => {
  it("counts the bits that differ", () => {
    expect(distance("1011", "1011")).toBe(0);
    expect(distance("1011", "0010")).toBe(2);
  });
});
