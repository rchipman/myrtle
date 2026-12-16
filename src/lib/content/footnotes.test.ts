import { describe, expect, it } from "vitest";
import {
  citeOffsets,
  citeRuns,
  evidenceOrder,
  numberNotes,
  ideaSourceIds,
  liftCites,
  restoreCites,
} from "./footnotes";

type Chip = { text: string };
const textOf = (c: Chip) => c.text;

describe("idea footnotes", () => {
  const cited = "Goliath stood six cubits [^a] tall, by the Gath road.[^b]";
  const plain = "Goliath stood six cubits tall, by the Gath road.";

  it("lifts cites out of the prose and keeps the text as written", () => {
    const k = liftCites<{
      body: string[];
      deeper: string[];
      cited?: { body: string[]; deeper: string[] };
    }>({ body: [cited], deeper: [] });
    expect(k.body).toEqual([plain]);
    expect(k.cited).toEqual({ body: [cited], deeper: [] });
  });

  it("leaves an idea with no cites as it is", () => {
    const k = { body: [plain], deeper: [] };
    expect(liftCites(k)).toBe(k);
  });

  it("finds each cite's place in the plain text", () => {
    expect(citeOffsets(cited)).toEqual([
      { at: "Goliath stood six cubits".length, id: "a" },
      { at: plain.length, id: "b" },
    ]);
  });

  it("puts cites back between plain runs and after chips", () => {
    const segs: (string | Chip)[] = [
      "Goliath stood ",
      { text: "six cubits" },
      " tall, by the ",
      { text: "Gath" },
      " road.",
    ];
    expect(restoreCites(segs, textOf, cited)).toEqual([
      "Goliath stood ",
      { text: "six cubits" },
      "[^a]",
      " tall, by the ",
      { text: "Gath" },
      " road.[^b]",
    ]);
  });

  it("numbers prose cites before claim sources", () => {
    expect(
      ideaSourceIds({
        body: [plain],
        deeper: [],
        cited: { body: [cited], deeper: ["More.[^c]"] },
        claims: [{ sources: ["d", "a"], positions: [{ sources: ["e"] }] }],
      }),
    ).toEqual(["a", "b", "c", "d", "e"]);
  });

  it("puts sourced claims first, so Evidence opens on the blue numbers", () => {
    const bare = { sources: [], positions: [] };
    const own = { sources: ["x"], positions: [] };
    const viaPosition = { sources: [], positions: [{ sources: ["y"] }] };
    expect(evidenceOrder([bare, own, bare, viaPosition])).toEqual([
      own,
      viaPosition,
      bare,
      bare,
    ]);
    expect(
      ideaSourceIds({
        body: [],
        deeper: [],
        claims: [{ sources: [], positions: [] }, own, viaPosition],
      }),
    ).toEqual(["x", "y"]);
  });
});

describe("cite runs", () => {
  const notes = numberNotes(["a", "b", "c", "d", "e", "f", "g"]);
  it("folds three or more numbers in a row into one run", () => {
    expect(citeRuns(["c", "a", "b", "d", "f"], notes)).toEqual([
      ["a", "b", "c", "d"],
      ["f"],
    ]);
  });
  it("keeps two in a row apart, and drops repeats and unknown ids", () => {
    expect(citeRuns(["a", "b", "b", "x", "e"], notes)).toEqual([
      ["a"],
      ["b"],
      ["e"],
    ]);
  });
});
