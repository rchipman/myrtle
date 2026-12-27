// What the narrator says over a reader's questions (questions-read-aloud):
// each question with its choices, and its answer's why, read off the page
// word for word from the quiz itself; and the lines every question shares,
// a miss's nudges and a right answer's warm words (content/quiz-lines.json)
// and the count a dive's questions are led in by ("Question 1 of 3.").
//
// One script and one manifest for every place a question is asked (idea
// decks, a Path stop's checks and Review, the dives), so a question voiced
// once is heard in all of them: data/audio/narration/questions.json, clips
// in public/audio/questions/.
//
// Keys: `<quiz>/<question>-ask`, `<quiz>/<question>-why`, `_say/nudge-<n>`,
// `_say/right-<n>`, `_say/count-<n>-of-<m>`.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

/** The narration id the question clips are voiced under. */
export const QUESTIONS = "questions";

const read = (p) => JSON.parse(readFileSync(p, "utf8"));
const ls = (d) => (existsSync(d) ? readdirSync(d).sort() : []);

/** A choice said as a sentence of its own. */
const sentence = (t) =>
  /[.?!]["'’”]?$/.test(t.trim()) ? t.trim() : `${t.trim()}.`;

/** A question and its choices, in the order the page shows them. */
export const askText = (q) => [q.prompt, ...q.choices].map(sentence).join(" ");

/** A miss as the page shows it: its heading, then the nudge. */
export const NOT_QUITE = "Not quite.";

/** Every quiz a reader meets: the idea decks', Beyond's and the dives'. */
function quizzes(root) {
  const out = [];
  for (const kind of ["books", "beyond"])
    for (const id of ls(join(root, "content", kind))) {
      const dir = join(root, "content", kind, id, "quizzes");
      for (const f of ls(dir))
        if (f.endsWith(".json")) {
          const { id: quiz, questions } = read(join(dir, f));
          out.push({ quiz, questions });
        }
    }
  for (const f of ls(join(root, "content/deep-dives")))
    if (f.endsWith(".json")) {
      const d = read(join(root, "content/deep-dives", f));
      // (as diveQuizId names it: one quiz a dive, its sections' questions)
      for (const s of d.sections ?? [])
        if (s.questions?.length)
          out.push({
            quiz: `deep-dive-${d.id}`,
            questions: s.questions,
            counted: true,
          });
    }
  return out;
}

/** Every line, as the page writes it: [{ key, text }]. */
export function questionLines(root = process.cwd()) {
  const say = read(join(root, "content/quiz-lines.json"));
  const all = quizzes(root);
  const counts = new Set(
    all.filter((q) => q.counted).map((q) => q.questions.length),
  );
  return [
    ...say.nudges.map((t, i) => ({
      key: `_say/nudge-${i + 1}`,
      text: `${NOT_QUITE} ${t}`,
    })),
    ...say.right.map((text, i) => ({ key: `_say/right-${i + 1}`, text })),
    ...[...counts]
      .sort((a, b) => a - b)
      .flatMap((m) =>
        Array.from({ length: m }, (_, i) => ({
          key: `_say/count-${i + 1}-of-${m}`,
          text: `Question ${i + 1} of ${m}.`,
        })),
      ),
    ...all.flatMap(({ quiz, questions }) =>
      questions.flatMap((q) => [
        { key: `${quiz}/${q.id}-ask`, text: askText(q) },
        { key: `${quiz}/${q.id}-why`, text: q.explanation },
      ]),
    ),
  ];
}
