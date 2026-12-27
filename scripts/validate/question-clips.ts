/**
 * The questions' clips against the questions themselves
 * (questions-read-aloud): a clip says its question, choices, why or shared
 * line word for word, so one whose words have changed since, or whose
 * question is gone, is an error until it is voiced again
 * (scripts/audio/narrate.mjs, id questions). And every line has its clip
 * (questions-read-aloud-land), or is named, with why, in
 * data/audio/questions-waiting.json: its question stays quiet until then.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Issue } from "../../src/lib/content/load";
import { QUESTIONS, questionLines } from "../audio/question-lines.mjs";
import { pronounced, spoken } from "../audio/spoken.mjs";

const FILE = `data/audio/narration/${QUESTIONS}.json`;
/** Lines with no clip yet, each with why: { "<quiz>/<question>-ask": "..." } */
const WAITING = "data/audio/questions-waiting.json";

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
              ? `says words the question no longer has: voice it again, or drop the clip and name it in ${WAITING}`
              : "is a clip of a question that is gone: drop it",
          },
        ],
  );
}

/** Lines with no clip that nobody has named, and names no longer waiting. */
export function questionGapIssues(
  clips: Record<string, unknown>,
  lines: { key: string }[],
  waiting: Record<string, string>,
): Issue[] {
  const keys = new Set(lines.map((l) => l.key));
  return [
    ...[...keys]
      .filter((k) => !(k in clips) && !waiting[k])
      .map((path): Issue => ({
        file: FILE,
        path,
        level: "error",
        message: `has no clip, so its question is never read: voice it, or name it with why in ${WAITING}`,
      })),
    ...Object.keys(waiting)
      .filter((k) => k in clips || !keys.has(k))
      .map((path): Issue => ({
        file: WAITING,
        path,
        level: "error",
        message: keys.has(path)
          ? "is voiced now: take it off the list"
          : "is a question that is gone: take it off the list",
      })),
  ];
}

export function checkQuestionClips(root = process.cwd()): Issue[] {
  const read = (f: string) =>
    existsSync(join(root, f))
      ? JSON.parse(readFileSync(join(root, f), "utf8"))
      : null;
  // no manifest is every question silent, not nothing to check
  const clips = read(FILE) ?? {};
  const lines = questionLines(root);
  return [
    ...questionClipIssues(clips, lines),
    ...questionGapIssues(clips, lines, read(WAITING) ?? {}),
  ];
}
