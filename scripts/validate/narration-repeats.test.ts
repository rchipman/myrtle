import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  checkNarrationRepeats,
  overlappingLeadIns,
  repeatedPhrases,
  retold,
  shapeWords,
  sharedEnds,
  words,
} from "./narration-repeats";

describe("narration says each thing once (whole-story-flood-tower-repetitive)", () => {
  it("finds lead-ins that read a verse twice, however the ref is spelled", () => {
    expect(
      overlappingLeadIns(["Gen 11:1-9", "Gen 11:4", "Gen 9:13", "Gen 6:5-6"]),
    ).toEqual([["Gen 11:1-9", "Gen 11:4"]]);
    expect(overlappingLeadIns(["1 Kgs 3:5", "1Kgs 3:5"])).toHaveLength(1);
    // readings that follow on are fine
    expect(overlappingLeadIns(["Gen 11:1-4", "Gen 11:5-9"])).toEqual([]);
  });

  it("flags a phrase of four words said in three clips of a stop, once", () => {
    const found = repeatedPhrases([
      "They settle on the plain in Shinar and build.",
      "On the plain in Shinar, a tower rises.",
      "Back on the plain in Shinar, God comes down.",
      "The plain in Shinar again? No.",
    ]);
    expect(found).toEqual([{ phrase: "on the plain in shinar", times: 3 }]);
    // twice is not a repeat
    expect(
      repeatedPhrases(["the plain in Shinar", "the plain in Shinar", "no"]),
    ).toEqual([]);
  });

  it("grows a phrase only while the whole of it is said in three clips", () => {
    // Codex on 0c0aa8b8: the two halves are each in three clips, the whole
    // in one
    const found = repeatedPhrases([
      "We stand on the plain in Shinar today.",
      "So on the plain in time, a city.",
      "Look on the plain in spring.",
      "Then the plain in Shinar empties.",
      "And the plain in Shinar is quiet.",
    ]);
    expect(found).toEqual([
      { phrase: "on the plain in", times: 3 },
      { phrase: "the plain in shinar", times: 3 },
    ]);
  });

  it("counts a name or number toward a shared opening's four words", () => {
    const picture = (text: string) => [{ kind: "picture", text }];
    expect(
      sharedEnds([
        picture("Our sketch shows Babel."),
        picture("Our sketch shows Sinai rising."),
        picture("A road through water."),
        picture("Night over Egypt."),
        picture("Bread from the sky."),
        picture("Walls fall down."),
      ]),
    ).toEqual([
      {
        kind: "picture",
        end: "opens",
        phrase: "our sketch shows ‹name›",
        stops: 2,
      },
    ]);
  });

  it("extends an opening by whole words only", () => {
    // Codex on fe896bf7: "king" is not "kingdom"
    const recap = (text: string) => [{ kind: "explorerRecap", text }];
    const found = sharedEnds([
      recap("We see the king."),
      recap("We see the king."),
      recap("We see the king."),
      recap("We see the kingdom."),
      recap("We see the kingdom."),
      recap("We see the kingdom."),
      recap("A road through water."),
      recap("Night over Egypt."),
      recap("Bread from the sky."),
      recap("Walls fall down."),
      recap("A shepherd boy."),
      recap("Fire on the mountain."),
      recap("Rain at last."),
    ])
      // the closings differ anyway: the openings are what is judged
      .filter((f) => f.end === "opens")
      .map((f) => f.phrase);
    expect(found).toContain("we see the king");
    expect(found).toContain("we see the kingdom");
  });

  it("leaves out a Bible reference said as it is read", () => {
    expect(words("Listen to Genesis chapter 11, verses 1 to 9.")).toEqual([
      "listen",
      "to",
    ]);
    expect(words("Listen to First Kings chapter 18, verse 21.")).toEqual([
      "listen",
      "to",
    ]);
    expect(
      repeatedPhrases([
        "Listen to Genesis chapter 11, verse 4.",
        "Listen to Genesis chapter 11, verse 8.",
        "Listen to Genesis chapter 9, verse 13.",
      ]),
    ).toEqual([]);
  });

  it("reads names and numbers as stand-ins when comparing openings and closings", () => {
    expect(shapeWords("Here it is. Listen to Genesis chapter 11.")).toEqual([
      "here",
      "it",
      "is",
      "listen",
      "to",
      "‹name›",
      "chapter",
      "‹n›",
    ]);
  });

  it("flags a closing shared by clips of one kind in more than a fifth of the stops", () => {
    const leadIn = (opening: string, ref: string) => ({
      kind: "leadIn",
      text: `${opening} Listen to ${ref}.`,
    });
    const stops = [
      [leadIn("In the beginning.", "Genesis chapter 1, verse 1")],
      [leadIn("A bush burns.", "Exodus chapter 3, verse 14")],
      [{ kind: "leadIn", text: "Hear how Ruth answers in chapter 1." }],
      [{ kind: "leadIn", text: "Then David sings." }],
      [{ kind: "leadIn", text: "Psalm 23 comes next." }],
      [{ kind: "picture", text: "Listen to Genesis chapter 1, verse 1." }],
    ];
    expect(sharedEnds(stops)).toEqual([
      {
        kind: "leadIn",
        end: "closes",
        phrase: "listen to ‹name› chapter ‹n› verse ‹n›",
        stops: 2,
      },
    ]);
    // one stop in six is under a fifth
    expect(sharedEnds(stops.slice(1))).toEqual([]);
  });

  it("finds a welcome that retells its recap (path-narration-opening-read)", () => {
    const recap =
      "Last time, the builders of Babel were scattered across the earth.";
    expect(
      retold(
        "Welcome. Last time, the builders of Babel were scattered, and now God calls a man.",
        recap,
      ),
    ).toBe("last time the builders of babel were scattered");
    // five words in a row is a greeting that names the story
    expect(
      retold("Good to have you. The builders of Babel scattered.", recap),
    ).toBeUndefined();
  });

  it("reports a broken narration file and reads past a broken path file", () => {
    // Codex on 557914b8: one bad file never stops the whole run
    const root = mkdtempSync(join(tmpdir(), "narration-repeats-"));
    mkdirSync(join(root, "content/paths/narration"), { recursive: true });
    writeFileSync(join(root, "content/paths/narration/broken.json"), "{ not");
    writeFileSync(
      join(root, "content/paths/narration/odd.json"),
      JSON.stringify({
        stops: { a: { welcome: 3, leadIns: { "Gen 1:1": 7 } } },
      }),
    );
    writeFileSync(join(root, "content/paths/odd.json"), "{ not");
    const issues = checkNarrationRepeats(root);
    expect(issues).toEqual([
      {
        file: "content/paths/narration/broken.json",
        path: "",
        message: "not valid JSON",
        level: "error",
      },
    ]);
  });

  it("asks for 4 to 6 lines to lead into a path's world around the story (path-narration-aside-leadins)", () => {
    const root = mkdtempSync(join(tmpdir(), "narration-asides-"));
    mkdirSync(join(root, "content/paths/narration"), { recursive: true });
    const path = { sessions: [{ id: "a", recap: "A.", world: "Ur." }] };
    writeFileSync(join(root, "content/paths/p.json"), JSON.stringify(path));
    writeFileSync(join(root, "content/paths/q.json"), JSON.stringify(path));
    writeFileSync(
      join(root, "content/paths/narration/p.json"),
      JSON.stringify({ stops: {} }),
    );
    // four lines, but one empty and two alike: two distinct wordings
    writeFileSync(
      join(root, "content/paths/narration/q.json"),
      JSON.stringify({
        stops: {},
        asides: { world: ["One here.", "", "One here!", "Two."] },
      }),
    );
    expect(
      checkNarrationRepeats(root).map(
        (i) => `${i.file} ${i.path} ${i.message.split(":")[0]}`,
      ),
    ).toEqual([
      "content/paths/narration/p.json asides the path's stops have a world around the story, but no asides.world lines to lead into it",
      "content/paths/narration/q.json asides.world a wording with no words",
      "content/paths/narration/q.json asides.world two wordings say the same",
      "content/paths/narration/q.json asides.world 2 distinct wordings",
    ]);
  });
});
