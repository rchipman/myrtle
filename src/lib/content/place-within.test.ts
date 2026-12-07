import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { placeWithin } from "./place-within";

describe("placeWithin", () => {
  it("goes from Golgotha out to Rome in the Gospels", () => {
    expect(placeWithin("golgotha", "jesus")).toEqual([
      "Jerusalem",
      "Judea",
      "Roman Empire",
    ]);
  });
  it("follows the era: Jerusalem is in Canaan for Abraham, Judah for David", () => {
    expect(placeWithin("jerusalem", "patriarchs")[0]).toBe("Canaan");
    expect(placeWithin("jerusalem", "kingdom")).toEqual([
      "Judah",
      "Kingdom of Israel",
    ]);
  });
  it("doesn't say Judah twice", () => {
    expect(placeWithin("jerusalem", "divided-kingdom")).toEqual([
      "Kingdom of Judah",
    ]);
  });
  it("leaves out a power where the outline is known wrong", () => {
    expect(placeWithin("bethlehem", "conquest-judges")).toEqual(["Judah"]);
  });
});
