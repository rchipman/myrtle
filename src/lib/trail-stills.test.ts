import { describe, expect, it } from "vitest";
import { trailKey, trailStill } from "./trail-stills";

const ur = { key: "ur", at: { lat: 30.96, lon: 46.1 } };
const haran = { key: "haran", at: { lat: 36.87, lon: 39.03 } };

describe("trailKey", () => {
  it("counts only the stops a still draws", () => {
    expect(trailKey([ur, { key: "nowhere" }, haran])).toBe(
      trailKey([ur, haran]),
    );
  });

  it("changes when a stop moves, goes or swaps order", () => {
    const k = trailKey([ur, haran]);
    expect(trailKey([haran, ur])).not.toBe(k);
    expect(trailKey([ur])).not.toBe(k);
    expect(
      trailKey([ur, { ...haran, at: { lat: 36.87, lon: 39.5 } }]),
    ).not.toBe(k);
  });
});

describe("trailStill", () => {
  it("leaves out a still made for other stops", () => {
    expect(trailStill("genesis", [ur])).toBeUndefined();
  });

  it("has nothing for a book with no still", () => {
    expect(trailStill("obadiah", [ur, haran])).toBeUndefined();
  });
});
