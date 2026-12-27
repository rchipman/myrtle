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
 *   claim that gives about that many years, or dates about that far apart.
 *   Another claim on the same field doesn't back it, which is how these passed
 *   the outside-the-Bible check.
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
    const chapters = readdirSync(join(root, dir.name))
      .map((file) => Number(file.replace(/\.json$/, "")))
      .filter(Boolean)
      .sort((a, b) => a - b);
    // the last chapter's final words, so a run can cross into the next
    let tail: string[] = [];
    for (const chapter of chapters) {
      const own = words(
        getChapter("BSB", dir.name, chapter)
          .verses.map((v) => v.text)
          .join(" "),
      );
      for (const { at, run } of runs([...tail, ...own], VERBATIM_WORDS))
        if (wanted.has(run))
          found.set(
            run,
            `${dir.name} ${at < tail.length ? chapter - 1 : chapter}`,
          );
      tail = own.slice(-(VERBATIM_WORDS - 1));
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

const ONES =
  "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(
    " ",
  );
const TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split(" ");

/** The figure a run of number words ends on: "about four hundred" -> 400. */
function figure(text: string) {
  let n = 0;
  for (const w of text
    .toLowerCase()
    .replace(/,/g, "")
    .split(/[\s-]+/)) {
    if (/^\d+$/.test(w)) n = Number(w);
    else if (w === "a" || w === "an") n = 1;
    else if (ONES.includes(w)) n += ONES.indexOf(w) + 1;
    else if (TENS.includes(w)) n = n >= 100 ? n + tens(w) : tens(w);
    else if (w === "hundred") n = (n || 1) * 100;
    else if (w === "thousand") n = (n || 1) * 1000;
    else if (w !== "and") n = 0;
  }
  return n;
}
const tens = (w: string) => (TENS.indexOf(w) + 2) * 10;

/** Every length of time a claim gives: "some sixteen to twenty years" -> 20. */
const lengths = (text: string) =>
  [...text.matchAll(/((?:[\w,-]+\s+){1,4})years?\b/gi)]
    .map((m) => figure(m[1].trim()))
    .filter((n) => n > 0);

/**
 * The dates a claim gives, each as the years it could be, BC below zero:
 * "586 BC", "6 and 4 BC", "AD 27 to 29", "the 800s BC", "the 5th century BC".
 */
function dates(text: string) {
  const out: [number, number][] = [];
  const add = (a: number, b: number, bc: boolean) =>
    out.push(bc ? [-Math.max(a, b), -Math.min(a, b)] : [a, b]);
  const two = "(\\d+)(?:\\s*(?:to|or|and|-|–)\\s*(\\d+))?";
  for (const m of text.matchAll(new RegExp(`\\b${two} BC\\b`, "g")))
    add(Number(m[1]), Number(m[2] ?? m[1]), true);
  for (const m of text.matchAll(new RegExp(`\\bAD ${two}\\b(?!s)`, "g")))
    add(Number(m[1]), Number(m[2] ?? m[1]), false);
  for (const m of text.matchAll(/\b(\d*?)(\d)(0+)s( BC)?\b/g)) {
    const from = Number(m[1] + m[2] + m[3]);
    const wide = m[3].length > 1 ? 99 : 9;
    add(from, from + wide, !!m[4]);
  }
  for (const m of text.matchAll(/\b(\d+)(?:st|nd|rd|th) century( BC)?\b/g))
    add((Number(m[1]) - 1) * 100 + 1, Number(m[1]) * 100, !!m[2]);
  return out;
}

/** How far a claim's figure may be from the prose's: "about" covers a fifth. */
const LEEWAY = 0.2;

/** Whether a claim gives about this many years, or dates that far apart. */
export function backsSpan(span: string, claim: string) {
  const n = figure(
    span
      .replace(/ years .*$/i, "")
      .replace(/^(?:about|nearly|almost|over|some|more than) /i, ""),
  );
  const low = n * (1 - LEEWAY);
  const high = n * (1 + LEEWAY);
  if (lengths(claim).some((x) => x >= low && x <= high)) return true;
  const when = dates(claim);
  return when.some(([a1, a2], i) =>
    when.slice(i + 1).some(([b1, b2]) => {
      const [first, then] =
        a1 <= b1
          ? [
              [a1, a2],
              [b1, b2],
            ]
          : [
              [b1, b2],
              [a1, a2],
            ];
      return then[1] - first[0] >= low && then[0] - first[1] <= high;
    }),
  );
}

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
      const spans = yearSpans(text).filter(
        (span) => !claims.some((c) => backsSpan(span, c.text)),
      );
      if (spans.length > 0)
        out.push({
          path: `${at}.${field}`,
          message: `a span of years nothing backs (${spans.map((x) => `“${x}”`).join(", ")}): add a claim that gives about that many years, or dates that far apart, section "${section}"`,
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
