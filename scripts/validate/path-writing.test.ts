import { describe, expect, it } from "vitest";
import {
  bsbVerbatim,
  pathWritingIssues,
  sharedRun,
  yearSpans,
  type WritingPath,
  type WritingStop,
} from "./path-writing";

const stop = (id: string, s: Partial<WritingStop> = {}): WritingStop => ({
  id,
  recap: "Nothing much happens here.",
  ...s,
});
const issues = (p: Partial<WritingPath>) =>
  pathWritingIssues([{ sessions: [], sideStops: [], ...p }])[0];

describe("echoed bridges", () => {
  const before =
    "The Sabbath is over, and the women who saw where he was laid come back.";

  it("finds a bridge that repeats its own recap", () => {
    const found = issues({
      sessions: [
        stop("a", {
          recap: "Now the women who saw where he was laid rest.",
          bridge: { before },
        }),
      ],
    });
    expect(found).toEqual([
      {
        path: "sessions.0.bridge.before",
        message: "echoes its own recap: “the women who saw where he was laid”",
      },
    ]);
  });

  it("finds a bridge that repeats the last stop's after, on side stops too", () => {
    const after = "The women who saw where he was laid wait for morning.";
    const found = issues({
      sessions: [
        stop("a", { bridge: { after } }),
        stop("b", { bridge: { before } }),
      ],
      sideStops: [{ ...stop("c", { bridge: { before } }), after: "a" }],
    });
    expect(found.map((i) => i.path)).toEqual([
      "sessions.1.bridge.before",
      "sideStops.0.bridge.before",
    ]);
  });

  it("lets 5 shared words pass, and ignores case and punctuation", () => {
    expect(sharedRun("He went up the hill", "He went up the hill.")).toBeNull();
    expect(
      sharedRun("He went up, the hill alone", "he went up the hill alone"),
    ).toBe("he went up the hill alone");
  });
});

describe("the Bible's words without quote marks", () => {
  const line =
    "The light shines in the darkness, and the darkness has not overcome it.";

  it("finds 10 words in a row of the BSB in a lesson, recap or bridge", () => {
    const found = issues({
      lesson: line,
      sessions: [stop("a", { recap: line, bridge: { after: line } })],
    });
    expect(found.map((i) => i.path)).toEqual([
      "lesson",
      "sessions.0.recap",
      "sessions.0.bridge.after",
    ]);
    expect(found[0].message).toContain("John 1");
  });

  it("passes the same words inside quote marks, and a paraphrase", () => {
    expect(
      issues({
        lesson: `John says, “${line}”`,
        sessions: [stop("a", { recap: "The dark never puts the light out." })],
      }),
    ).toEqual([]);
  });

  it("reads nothing when nothing is asked", () => {
    expect(bsbVerbatim(new Set()).size).toBe(0);
  });
});

describe("year spans", () => {
  it("finds a figure of years passing, in words or digits", () => {
    expect(
      yearSpans(
        "Five hundred years pass. A hundred years on, she reigns. About 70 years later it falls.",
      ),
    ).toEqual([
      "Five hundred years pass",
      "A hundred years on",
      "About 70 years later",
    ]);
  });

  it("passes a vague span and a length of time", () => {
    expect(
      yearSpans(
        "Many years later he ruled for forty years. Some years on, he died.",
      ),
    ).toEqual([]);
  });

  it("warns in a recap as in a bridge, unless a claim there names the time", () => {
    const recap = "Five hundred years pass with no king.";
    const claim = (text: string, section = "recap") => ({ text, section });
    const at = (claims: WritingStop["claims"]) =>
      issues({ sessions: [stop("a", { recap, claims })] }).map((i) => i.path);
    expect(at([])).toEqual(["sessions.0.recap"]);
    // a claim about something else in the recap doesn't back the years
    expect(at([claim("Gabriel came to Mary.")])).toEqual(["sessions.0.recap"]);
    expect(at([claim("The temple fell about 586 BC.", "when")])).toEqual([
      "sessions.0.recap",
    ]);
    expect(at([claim("The temple fell about 586 BC.")])).toEqual([]);
    expect(
      issues({
        sessions: [stop("a", { bridge: { before: recap } })],
      }).map((i) => i.path),
    ).toEqual(["sessions.0.bridge.before"]);
  });
});
