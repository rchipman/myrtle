import { describe, expect, it } from "vitest";
import { kmBetween, staysAt, type Spot } from "./trail-core";

const spots: Record<string, Spot> = {
  jerusalem: { lat: 31.78, lon: 35.23 },
  bethany: { lat: 31.77, lon: 35.26 },
  galilee: { lat: 32.8, lon: 35.5 },
  tiberias: { lat: 32.79, lon: 35.53 },
};
const locate = (id: string) => spots[id];
const set = (...ids: string[]) => new Set(ids);

describe("kmBetween", () => {
  it("measures Jerusalem to the Sea of Galilee at about 115 km", () => {
    const km = kmBetween(spots.jerusalem, spots.tiberias);
    expect(km).toBeGreaterThan(100);
    expect(km).toBeLessThan(130);
  });
});

describe("staysAt", () => {
  it("stays when the chapter names no place", () => {
    expect(staysAt("jerusalem", set(), set(), locate)).toBe(true);
  });
  it("stays when the places it tells of are near", () => {
    expect(staysAt("jerusalem", set("bethany"), set("bethany"), locate)).toBe(
      true,
    );
  });
  it("moves on when it tells of somewhere far", () => {
    expect(staysAt("jerusalem", set("tiberias"), set("tiberias"), locate)).toBe(
      false,
    );
  });
  it("stays when somewhere far is only said in speech", () => {
    expect(staysAt("jerusalem", set("galilee"), set(), locate)).toBe(true);
  });
  it("stays when the chapter also names the stop itself", () => {
    expect(
      staysAt("jerusalem", set("jerusalem", "galilee"), set("galilee"), locate),
    ).toBe(true);
  });
  it("ignores places with no spot on the map", () => {
    expect(staysAt("jerusalem", set("hades"), set("hades"), locate)).toBe(true);
  });
});
