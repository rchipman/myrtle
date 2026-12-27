import { describe, expect, it } from "vitest";
import {
  checkGlossaryTerms,
  linkedFiles,
  namesIn,
  openTerms,
  type Verdicts,
} from "./glossary-terms";

const names = (...texts: string[]) => [
  ...namesIn(texts.map((text) => ({ file: "a.json", text }))).keys(),
];

describe("namesIn", () => {
  it("finds a name and leaves out what only opens the sentence", () => {
    expect(names("In Luke the crowd listens in silence.")).toEqual(["Luke"]);
  });
  it("keeps a name whole and drops its possessive", () => {
    expect(names("they read the Dead Sea Scrolls and Moses' song.")).toEqual([
      "Dead Sea Scrolls",
      "Moses",
    ]);
  });
  it("keeps a hyphenated particle in the name", () => {
    expect(names("it was compiled by Judah ha-Nasi early on")).toEqual([
      "Judah ha-Nasi",
    ]);
  });
  it("reads a word after a closing quote as a sentence opener", () => {
    expect(names("he said “build it.” Then he left, and then slept")).toEqual(
      [],
    );
  });
  it("counts a term once, capitalised or not", () => {
    const found = namesIn([{ file: "a.json", text: "a Seder and a seder" }]);
    expect([...found.values()].map((f) => [f.name, f.count])).toEqual([
      ["Seder", 1],
      ["seder", 1],
    ]);
  });
  it("splits an owner from what is owned", () => {
    expect(names("they read Josephus's Antiquities aloud.")).toEqual([
      "Josephus",
      "Antiquities",
    ]);
  });
  it("ignores a footnote mark and finds a listed lower-case word", () => {
    expect(names("they built a ziggurat.[^Woolley-ur]")).toEqual(["ziggurat"]);
  });
  it("leaves out short Bible references and a scholar's initials", () => {
    expect(names("he wept (1 Kgs 8:20; Gen 12), says C. K. Barrett")).toEqual([
      "Barrett",
    ]);
  });
});

describe("openTerms", () => {
  const verdicts: Verdicts = {
    plain: { verdict: "none", reason: "titles", names: ["King", "Unused"] },
  };
  const open = (text: string) =>
    openTerms(
      namesIn([{ file: "a.json", text }]),
      new Set(["ahab", "talmud"]),
      verdicts,
    );
  it("passes a name in the glossary, and a title before one", () => {
    expect(open("they met King Ahab and read the Talmud").open).toEqual([]);
  });
  it("reports a name with no entry and no verdict", () => {
    expect(open("they read Philo aloud").open.map((f) => f.name)).toEqual([
      "Philo",
    ]);
  });
  it("reports a verdict no text uses", () => {
    expect(open("they met King Ahab").stale).toEqual(["Unused"]);
  });
});

it("reads the ideas and quizzes the Paths link to, Beyond ones too", () => {
  const files = linkedFiles().map((f) => f.replace(/^.*\/content\//, ""));
  expect(files).toContain("books/exodus/ideas/burning-bush.json");
  expect(files).toContain(
    "beyond/greek-and-the-nt/ideas/the-gospels-written-down.json",
  );
  expect(files.some((f) => f.includes("/quizzes/"))).toBe(true);
});

it("every name in the Paths and dives has an entry or a verdict", () => {
  expect(checkGlossaryTerms().filter((i) => i.level === "error")).toEqual([]);
}, 60_000);
