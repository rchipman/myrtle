import { describe, expect, it } from "vitest";
import {
  readingGrade,
  syllables,
  toneScore,
  verseTone,
  verseActs,
} from "./tone-core";

describe("tone by a word list", () => {
  it("weighs warm words against hard ones", () => {
    expect(verseTone("For God so loved the world")).toBe(1);
    expect(verseTone("The wrath of God will destroy them")).toBe(-1);
    expect(verseTone("Then Abram went up from Egypt")).toBe(0);
  });

  it("turns a word around after a not", () => {
    expect(verseTone("Do not be afraid")).toBe(1);
    expect(toneScore("There is no peace for the wicked").hard).toBeGreaterThan(
      0,
    );
  });

  it("leaves words that cut both ways out", () => {
    expect(verseTone("The fear of the LORD")).toBe(0);
  });
});

describe("reading level", () => {
  it("counts syllables by vowel groups", () => {
    expect(syllables("God")).toBe(1);
    expect(syllables("mercy")).toBe(2);
    expect(syllables("everlasting")).toBeGreaterThanOrEqual(4);
  });

  it("gives short plain sentences a low grade", () => {
    expect(readingGrade(10, 2, 12)).toBeLessThan(3);
    expect(readingGrade(40, 1, 80)).toBeGreaterThan(10);
  });
});

describe("verseActs", () => {
  it("finds commands, blessings, woes and prophecy by their wording", () => {
    expect(verseActs("You shall not steal.")).toContain("command");
    expect(verseActs("“Go, wash in the Pool of Siloam.”")).toContain("command");
    expect(
      verseActs("Blessed are the meek, for they will inherit the earth."),
    ).toContain("blessing");
    expect(verseActs("Woe to those who call evil good.")).toContain("woe");
    expect(verseActs("“Return to Me,” declares the LORD.")).toContain(
      "prophecy",
    );
  });

  it("splits a future by its tone into promise or warning", () => {
    expect(verseActs("I will give you rest and great joy.")).toContain(
      "promise",
    );
    expect(verseActs("I will destroy them in My wrath.")).toContain("warning");
    expect(verseActs("And the man went home.")).toEqual([]);
  });
});
