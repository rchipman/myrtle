/**
 * The questions' clips against the questions themselves
 * (questions-read-aloud): a clip says its question, choices, why or shared
 * line word for word, so one whose words have changed since, or whose
 * question is gone, is an error until it is voiced again
 * (scripts/audio/narrate.mjs, id questions). A question not voiced yet is
 * fine: it stays quiet.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Issue } from "../../src/lib/content/load";
import { QUESTIONS, questionLines } from "../audio/question-lines.mjs";
import { pronounced, spoken } from "../audio/spoken.mjs";

const FILE = `data/audio/narration/${QUESTIONS}.json`;

export function questionClipIssues(
  clips: Record<string, { text: string }>,
  lines: { key: string; text: string }[],
): Issue[] {
  const now = new Map(lines.map((l) => [l.key, pronounced(spoken(l.text))]));
  return Object.entries(clips).flatMap(([key, { text }]): Issue[] =>
    now.get(key) === text
      ? []
      : [
          {
            file: FILE,
            path: key,
            level: "error",
            message: now.has(key)
              ? "says words the question no longer has: voice it again"
              : "is a clip of a question that is gone: drop it",
          },
        ],
  );
}

export function checkQuestionClips(root = process.cwd()): Issue[] {
  const file = join(root, FILE);
  return existsSync(file)
    ? questionClipIssues(
        JSON.parse(readFileSync(file, "utf8")),
        questionLines(root),
      )
    : [];
}
