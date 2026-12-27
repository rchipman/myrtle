/**
 * Faults the path reviews kept finding by hand in a path's own prose
 * (path-writing-checks), caught before a review agent runs:
 *
 * - echo: a stop's bridge.before that shares a run of 6 words with its own
 *   recap or with the last stop's bridge.after, so the reader hears the same
 *   sentence twice.
 * - scripture without quote marks: 10 or more words in a row that are the
 *   BSB's own, printed as if they were Myrtle's.
 * - an unbacked span of years ("Five hundred years pass"): the field needs a
 *   claim that itself names the years or a date. Another claim on the same
 *   field doesn't back it, which is how these passed the outside-the-Bible
 *   check.
 *
 * All are warnings: each is a prompt to look, not a verdict.
 */
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { getChapter } from "../../src/lib/bible/text-core";

/** The shortest run of shared words that reads as an echo. */
const ECHO_WORDS = 6;
/** The shortest verbatim run of the BSB that needs quote marks. */
const VERBATIM_WORDS = 10;

type Bridge = { before?: string; after?: string };
export type WritingStop = {
  id: string;
  recap: string;
  bridge?: Bridge;
  claims?: { text: string; section?: string }[];
};
export type WritingPath = {
  lesson?: string;
  sessions: WritingStop[];
  sideStops: (WritingStop & { after: string })[];
};
export type WritingIssue = { path: string; message: string };

const words = (text: string) =>
  text
    .toLowerCase()
    .replace(/’/g, "'")
    .match(/[\p{L}\p{N}]+(?:'[\p{L}\p{N}]+)*/gu) ?? [];

/** Every run of `n` words in `list`, joined by spaces, with where it starts. */
const runs = (list: string[], n: number) =>
  list.slice(0, Math.max(0, list.length - n + 1)).map((_, i) => ({
    at: i,
    run: list.slice(i, i + n).join(" "),
  }));

/** The first run of 6 or more words both texts share, at its full length. */
export function sharedRun(a: string, b: string, min = ECHO_WORDS) {
  const x = words(a);
  const y = words(b);
  const inB = new Map(runs(y, min).map((r) => [r.run, r.at] as const));
  for (const { at, run } of runs(x, min)) {
    const start = inB.get(run);
    if (start === undefined) continue;
    let n = min;
    while (at + n < x.length && x[at + n] === y[start + n]) n++;
    return x.slice(at, at + n).join(" ");
  }
  return null;
}

/** The prose outside quotation marks, in pieces, so no run crosses a quote. */
export const unquoted = (text: string) => text.split(/“[^”]*”|"[^"]*"/g);

/** Finds which of the given runs are the BSB's own words, as run -> "Book chapter". */
export type FindVerbatim = (runs: Set<string>) => Map<string, string>;

/** Reads the whole BSB once, keeping only the runs asked about. */
export const bsbVerbatim: FindVerbatim = (wanted) => {
  const found = new Map<string, string>();
  if (wanted.size === 0) return found;
  const root = join(process.cwd(), "data/bible/bsb");
  for (const dir of readdirSync(root, { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    for (const file of readdirSync(join(root, dir.name))) {
      const chapter = Number(file.replace(/\.json$/, ""));
      if (!chapter) continue;
      const text = getChapter("BSB", dir.name, chapter)
        .verses.map((v) => v.text)
        .join(" ");
      for (const { run } of runs(words(text), VERBATIM_WORDS))
        if (wanted.has(run)) found.set(run, `${dir.name} ${chapter}`);
    }
  }
  return found;
};

const NUMBER =
  "(?:\\d[\\d,]*|an?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|(?:thir|four|fif|six|seven|eigh|nine)teen|(?:twen|thir|for|fif|six|seven|eigh|nine)ty(?:-\\w+)?|several|many|some)";
const YEAR_SPAN = new RegExp(
  `\\b(?:(?:about|nearly|almost|over|some|more than) )?${NUMBER}(?: ${NUMBER})?(?: (?:hundred|thousand))? years (?:pass(?:ed)?|go by|went by|have (?:passed|gone by)|on|later|earlier|before|after)\\b`,
  "gi",
);
/** A plain "many years later" says no figure to check. */
const VAGUE =
  /^(?:(?:about|nearly|almost|over|some) )?(?:many|some|several) years/i;

/** "Five hundred years pass", "A hundred years on", in order. */
export const yearSpans = (text: string) =>
  [...text.matchAll(YEAR_SPAN)].map((m) => m[0]).filter((s) => !VAGUE.test(s));

/** A claim that says how long, or when: "years", "century", "586 BC". */
const NAMES_TIME = /\byears?\b|\bcentur(?:y|ies)\b|\b(?:BC|AD)\b/i;

/** One path's echoes and year spans, and its prose for the Bible check. */
function readPath(p: WritingPath) {
  const out: WritingIssue[] = [];
  const texts: { path: string; text: string }[] = [];
  if (p.lesson) texts.push({ path: "lesson", text: p.lesson });

  const byId = new Map(p.sessions.map((s) => [s.id, s]));
  const stops = [
    ...p.sessions.map((s, i) => ({
      s: s as WritingStop,
      at: `sessions.${i}`,
      last: p.sessions[i - 1] as WritingStop | undefined,
    })),
    ...p.sideStops.map((s, i) => ({
      s: s as WritingStop,
      at: `sideStops.${i}`,
      last: byId.get(s.after),
    })),
  ];
  for (const { s, at, last } of stops) {
    const { before, after } = s.bridge ?? {};
    const fields = [
      ["recap", "recap", s.recap],
      ["bridge.before", "bridge", before],
      ["bridge.after", "bridge", after],
    ] as const;
    for (const [field, section, text] of fields) {
      if (!text) continue;
      texts.push({ path: `${at}.${field}`, text });
      const claims = (s.claims ?? []).filter((c) => c.section === section);
      const spans = yearSpans(text);
      if (spans.length > 0 && !claims.some((c) => NAMES_TIME.test(c.text)))
        out.push({
          path: `${at}.${field}`,
          message: `a span of years nothing backs (${spans.map((x) => `“${x}”`).join(", ")}): add a claim that names the years, section "${section}"`,
        });
    }
    if (!before) continue;
    const others = [
      ["its own recap", s.recap],
      ["the last stop's bridge.after", last?.bridge?.after],
    ] as const;
    for (const [what, other] of others) {
      const run = other && sharedRun(before, other);
      if (run)
        out.push({
          path: `${at}.bridge.before`,
          message: `echoes ${what}: “${run}”`,
        });
    }
  }
  return { issues: out, texts };
}

/**
 * The warnings for the paths' bridges, recaps and lessons, a list per path in
 * order. All paths at once, so the Bible is read through a single time.
 */
export function pathWritingIssues(
  paths: readonly WritingPath[],
  findVerbatim: FindVerbatim = bsbVerbatim,
): WritingIssue[][] {
  const read = paths.map((p) => {
    const { issues, texts } = readPath(p);
    const asked = texts.flatMap(({ path, text }) =>
      unquoted(text).map((t) => ({
        path,
        piece: runs(words(t), VERBATIM_WORDS),
      })),
    );
    return { issues, asked };
  });
  const bible = findVerbatim(
    new Set(
      read.flatMap((r) => r.asked.flatMap((a) => a.piece.map((x) => x.run))),
    ),
  );
  return read.map(({ issues, asked }) => [
    ...issues,
    ...asked.flatMap(({ path, piece }) => {
      const hit = piece.find((r) => bible.has(r.run));
      return hit
        ? [
            {
              path,
              message: `the BSB's own words without quote marks (${bible.get(hit.run)}): “${hit.run}”; quote them or say it in your own words`,
            },
          ]
        : [];
    }),
  ]);
}
