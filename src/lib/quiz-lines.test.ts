import { describe, expect, it } from "vitest";
import {
  questionClipIssues,
  questionGapIssues,
} from "../../scripts/validate/question-clips";
import { another, NUDGES, RIGHT } from "./quiz-lines";

describe("the lines every question shares", () => {
  it("never says the one just said", () => {
    for (let last = 0; last < NUDGES.length; last++)
      for (let i = 0; i < 50; i++) {
        const next = another(NUDGES, last);
        expect(next).not.toBe(last);
        expect(NUDGES[next]).toBeTruthy();
      }
    expect(RIGHT[another(RIGHT)]).toBeTruthy();
  });
});

describe("question clips", () => {
  const lines = [{ key: "a/q1-ask", text: "Who sailed? Jonah. Amos." }];
  it("pass while they say the question", () => {
    expect(
      questionClipIssues({ "a/q1-ask": { text: lines[0].text } }, lines),
    ).toEqual([]);
  });
  it("fail once its words change or the question goes", () => {
    const issues = questionClipIssues(
      { "a/q1-ask": { text: "Who swam?" }, "a/q9-why": { text: "Gone." } },
      lines,
    );
    expect(issues.map((i) => [i.path, i.level])).toEqual([
      ["a/q1-ask", "error"],
      ["a/q9-why", "error"],
    ]);
  });
  it("are there for every line, or the line is named as waiting", () => {
    const gaps = (clips: object, waiting: Record<string, string>) =>
      questionGapIssues({ ...clips }, lines, waiting).map((i) => i.path);
    const clip = { "a/q1-ask": {} };
    expect(gaps(clip, {})).toEqual([]);
    expect(gaps({}, {})).toEqual(["a/q1-ask"]);
    expect(gaps({}, { "a/q1-ask": "reworded" })).toEqual([]);
    // and a name comes off once it is voiced, or its question goes
    expect(gaps(clip, { "a/q1-ask": "reworded" })).toEqual(["a/q1-ask"]);
    expect(gaps(clip, { "a/q9-ask": "reworded" })).toEqual(["a/q9-ask"]);
  });
});
