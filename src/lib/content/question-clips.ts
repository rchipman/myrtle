/**
 * The clips a page's questions are read from (questions-read-aloud), voiced
 * by scripts/audio/narrate.mjs under the id questions. A question not voiced
 * yet has no clip and stays quiet; nothing is sent where none is.
 */
import "server-only";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { unrespellClip } from "@/lib/pronounce";
import type { Clip, QuestionVoices } from "@/lib/question-voices";
import { NUDGES, RIGHT } from "@/lib/quiz-lines";
import type { Timed } from "./stop-narration";

type Manifest = Record<
  string,
  { src: string; hash: string; v?: string; ms: number; text: string }
>;

const read = <T>(file: string): T | null => {
  const f = join(process.cwd(), file);
  return existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as T) : null;
};

/** The voices for some questions, or undefined where none is voiced. */
export function questionVoices(
  questions: { quiz: string; id: string }[],
  /** Sets of questions led in by their count ("Question 1 of 3."). */
  counted: number[] = [],
): QuestionVoices | undefined {
  const m = read<Manifest>("data/audio/narration/questions.json");
  if (!m) return undefined;
  const timed =
    read<Record<string, Timed[]>>(
      "data/audio/narration/questions.words.json",
    ) ?? {};
  const clip = (key: string): Clip | undefined => {
    const c = m[key];
    if (!c) return undefined;
    const said = unrespellClip(c.text, timed[key]);
    return {
      src: `${c.src}?v=${c.v ?? c.hash}`,
      ms: c.ms,
      text: said.text,
      ...(said.words?.length && { words: said.words }),
    };
  };
  const asked: QuestionVoices["asked"] = {};
  for (const { quiz, id } of questions) {
    const ask = clip(`${quiz}/${id}-ask`);
    const why = clip(`${quiz}/${id}-why`);
    if (ask && why) asked[`${quiz}/${id}`] = { ask, why };
  }
  if (!Object.keys(asked).length) return undefined;
  const counts: QuestionVoices["counts"] = {};
  for (const m of new Set(counted))
    for (let n = 1; n <= m; n++) {
      const c = clip(`_say/count-${n}-of-${m}`);
      if (c) counts[`${n}-of-${m}`] = c;
    }
  return {
    asked,
    nudges: NUDGES.map((_, i) => clip(`_say/nudge-${i + 1}`) ?? null),
    right: RIGHT.map((_, i) => clip(`_say/right-${i + 1}`) ?? null),
    counts,
  };
}
