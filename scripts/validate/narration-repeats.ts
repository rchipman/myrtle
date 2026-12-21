/**
 * A narrated path says each thing once (whole-story-flood-tower-repetitive),
 * judged on the narrator's own words in content/paths/narration/<path>.json:
 *
 * - No two lead-ins of a stop read the same verse: overlapping readings
 *   become one, or follow on from each other.
 * - No phrase of 4 or more words is said in 3 or more clips of one stop (a
 *   Bible reference said as it is read aside): "the plain in Shinar" five
 *   times in A flood and a tower.
 * - No phrase of 4 or more words opens or closes clips of the same kind in
 *   more than a fifth of a path's stops, a name or number standing for any
 *   (so every lead-in ending "Listen to Genesis chapter 11, verses 1 to 9."
 *   is one phrase, and so is "Our sketch shows Babel"), with at least two
 *   words of its own: the hand-over to a reading is said in varied words.
 *
 * - The welcome doesn't retell the stop's recap, read word for word after it
 *   (path-narration-opening-read): no run of 6 or more words from it.
 *
 * - A path whose stops have a world around the story has 4 to 6 lines to
 *   lead into it (asides.world), taken in turn (path-narration-aside-leadins).
 *
 * Warnings for the review agent: the Whole Story's words are rewritten as
 * one script in whole-story-one-script, the other paths in
 * narration-polish-rollout.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expandRef, verseKey } from "../../src/lib/bible/reference";
import type { Issue } from "../../src/lib/content/load";

type Stop = Record<string, unknown> & { leadIns?: Record<string, string> };
type Narration = { stops?: Record<string, Stop> };

/** The shortest repeated phrase that counts, in words. */
const MIN_WORDS = 4;
/** Clips of one stop that may share a phrase. */
const STOP_CLIPS = 2;
/** The share of a path's stops whose clips may open or close alike. */
const PATH_SHARE = 1 / 5;

/** A Bible reference as the narrator says it: "Genesis chapter 11, verses
 * 1 to 9", "First Kings chapter 18, verse 21", "Jude 1, verse 3". */
const SPOKEN_REF =
  /\b(?:(?:[A-Z][a-z]+|of) )*[A-Z][a-z]+ (?:chapter )?\d+(?:, verses? \d+(?: (?:to|and) \d+)?)?/g;

/** A clip's words, lower case, a reference said as it is read taken out. */
export function words(text: string) {
  return (
    text
      .replace(SPOKEN_REF, " ")
      .toLowerCase()
      .match(/[\p{L}\p{N}'’]+/gu) ?? []
  );
}

/**
 * A clip's words with names and numbers as stand-ins, for comparing how
 * clips open and close across a path: a capitalised word not opening a
 * sentence is a name ("‹name›"), a number "‹n›".
 */
export function shapeWords(text: string) {
  const out: string[] = [];
  let start = true;
  for (const m of text.matchAll(/[\p{L}\p{N}'’]+|[.?!]/gu)) {
    const w = m[0];
    if (/^[.?!]$/.test(w)) {
      start = true;
      continue;
    }
    out.push(
      /^\d+$/.test(w)
        ? "‹n›"
        : !start && /^\p{Lu}/u.test(w)
          ? "‹name›"
          : w.toLowerCase(),
    );
    start = false;
  }
  return out;
}

const real = (w: string) => !w.startsWith("‹");

/** The narrator's clips of a stop, by kind: each text field, each lead-in. */
function clips(stop: Stop): Array<{ kind: string; key: string; text: string }> {
  const out: Array<{ kind: string; key: string; text: string }> = [];
  for (const [field, v] of Object.entries(stop)) {
    if (typeof v === "string") out.push({ kind: field, key: field, text: v });
    else if (field === "leadIns" && v && typeof v === "object")
      for (const [ref, text] of Object.entries(v as Record<string, unknown>))
        if (typeof text === "string")
          out.push({ kind: "leadIn", key: `leadIns.${ref}`, text });
  }
  return out;
}

/** Pairs of a stop's lead-ins that read a verse twice. */
export function overlappingLeadIns(refs: string[]) {
  const verses = refs.map((r) => {
    try {
      return new Set(expandRef(r).map(verseKey));
    } catch {
      return new Set<number>();
    }
  });
  const pairs: Array<[string, string]> = [];
  for (let i = 0; i < refs.length; i++)
    for (let j = i + 1; j < refs.length; j++)
      if ([...verses[i]].some((v) => verses[j].has(v)))
        pairs.push([refs[i], refs[j]]);
  return pairs;
}

/** Phrases of MIN_WORDS or more said in more than STOP_CLIPS of the texts. */
export function repeatedPhrases(texts: string[]) {
  const said = texts.map(words);
  const where = new Map<string, Set<number>>();
  said.forEach((ws, c) => {
    for (let i = 0; i + MIN_WORDS <= ws.length; i++) {
      const g = ws.slice(i, i + MIN_WORDS).join(" ");
      if (!where.has(g)) where.set(g, new Set());
      where.get(g)!.add(c);
    }
  });
  const often = new Set(
    [...where].filter(([, at]) => at.size > STOP_CLIPS).map(([g]) => g),
  );
  // how many clips say a phrase, word for word
  const lines = said.map((ws) => ` ${ws.join(" ")} `);
  const clipsSaying = (ws: string[]) =>
    lines.filter((l) => l.includes(` ${ws.join(" ")} `)).length;
  // a repeated four-word phrase grows while the whole of it is still said
  // in as many clips, as first said
  const phrases = new Map<string, number>();
  const counted = new Set<string>();
  said.forEach((ws) => {
    let i = 0;
    while (i + MIN_WORDS <= ws.length) {
      const g = ws.slice(i, i + MIN_WORDS).join(" ");
      if (!often.has(g) || counted.has(g)) {
        i++;
        continue;
      }
      let end = i + MIN_WORDS;
      while (end < ws.length && clipsSaying(ws.slice(i, end + 1)) > STOP_CLIPS)
        end++;
      for (let k = i; k + MIN_WORDS <= end; k++)
        counted.add(ws.slice(k, k + MIN_WORDS).join(" "));
      phrases.set(ws.slice(i, end).join(" "), clipsSaying(ws.slice(i, end)));
      // a phrase that runs on past this one is judged from where it starts
      i = end - MIN_WORDS + 1;
    }
  });
  return [...phrases].map(([phrase, times]) => ({ phrase, times }));
}

/**
 * Openings and closings shared by clips of one kind in more than a fifth of
 * the stops: the longest such phrase for each, with how many stops say it.
 */
export function sharedEnds(
  stops: Array<Array<{ kind: string; text: string }>>,
) {
  const limit = stops.length * PATH_SHARE;
  const found: Array<{
    kind: string;
    end: "opens" | "closes";
    phrase: string;
    stops: number;
  }> = [];
  for (const end of ["opens", "closes"] as const) {
    // phrase -> the stops whose clips of the kind open (or close) with it
    const at = new Map<string, Set<number>>();
    stops.forEach((cs, s) => {
      for (const c of cs) {
        let ws = shapeWords(c.text);
        if (end === "closes") ws = ws.reverse();
        // a name or number holds its place, but a phrase is more than them
        let n = 0;
        for (let i = 0; i < ws.length; i++) {
          if (real(ws[i])) n++;
          if (i + 1 < MIN_WORDS || n < 2) continue;
          const p = `${c.kind}\u0000${ws.slice(0, i + 1).join(" ")}`;
          if (!at.has(p)) at.set(p, new Set());
          at.get(p)!.add(s);
        }
      }
    });
    const over = [...at].filter(([, ss]) => ss.size >= 2 && ss.size > limit);
    // one for each opening (or closing): from its shortest form, the longest
    // said in as many stops
    for (const [p, ss] of over) {
      if (over.some(([q]) => q !== p && p.startsWith(`${q} `))) continue;
      const longest = over
        .filter(
          ([q, qs]) =>
            (q === p || q.startsWith(`${p} `)) && qs.size === ss.size,
        )
        .reduce((a, b) => (b[0].length > a[0].length ? b : a))[0];
      const [kind, said] = longest.split("\u0000");
      const ws = said.split(" ");
      found.push({
        kind,
        end,
        phrase: (end === "closes" ? ws.reverse() : ws).join(" "),
        stops: ss.size,
      });
    }
  }
  return found;
}

/** Words in a row the welcome may share with the recap it now comes before. */
const RECAP_RUN = 6;

/**
 * The first run of RECAP_RUN or more words the welcome shares with its
 * stop's recap, which is read word for word after it
 * (path-narration-opening-read): the welcome greets, it doesn't retell.
 */
export function retold(welcome: string, recap: string) {
  const w = words(welcome);
  const r = ` ${words(recap).join(" ")} `;
  for (let i = 0; i + RECAP_RUN <= w.length; i++) {
    let end = i + RECAP_RUN;
    if (!r.includes(` ${w.slice(i, end).join(" ")} `)) continue;
    while (end < w.length && r.includes(` ${w.slice(i, end + 1).join(" ")} `))
      end++;
    return w.slice(i, end).join(" ");
  }
  return undefined;
}

/** A JSON file, or undefined when it can't be read (the loader reports a
 * broken path file; a broken narration file is reported below). */
function readJson(f: string): unknown {
  try {
    return JSON.parse(readFileSync(f, "utf8"));
  } catch {
    return undefined;
  }
}

/** Each stop's recap, road and side, from the path itself, and whether any
 * stop has a world around the story. */
function pathText(root: string, path: string) {
  const recap = new Map<string, string>();
  let world = false;
  const p = readJson(join(root, `content/paths/${path}.json`)) as {
    sessions?: unknown;
    sideStops?: unknown;
  } | null;
  for (const list of [p?.sessions, p?.sideStops])
    for (const s of Array.isArray(list) ? list : []) {
      if (typeof s?.id === "string" && typeof s.recap === "string")
        recap.set(s.id, s.recap);
      if (typeof s?.world === "string") world = true;
    }
  return { recap, world };
}

/** How many wordings a kind of aside's lead-in has, to take in turn. */
const WORDINGS = [4, 6] as const;

export function checkNarrationRepeats(root = process.cwd()): Issue[] {
  const dir = join(root, "content/paths/narration");
  if (!existsSync(dir)) return [];
  const issues: Issue[] = [];
  for (const name of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
    const file = `content/paths/narration/${name}`;
    const warn = (path: string, message: string) =>
      issues.push({ file, path, message, level: "warning" });
    const n = readJson(join(dir, name)) as Narration | undefined;
    if (!n || typeof n !== "object") {
      issues.push({
        file,
        path: "",
        message: "not valid JSON",
        level: "error",
      });
      continue;
    }
    const stops = Object.entries(n.stops ?? {}).filter(
      (e): e is [string, Stop] => !!e[1] && typeof e[1] === "object",
    );
    const { recap, world } = pathText(root, name.replace(/\.json$/, ""));
    // the lines that lead into an aside (path-narration-aside-leadins)
    const asides = (n as { asides?: Record<string, unknown> }).asides ?? {};
    if (world && !("world" in asides))
      warn(
        "asides",
        `the path's stops have a world around the story, but no asides.world lines to lead into it: write ${WORDINGS.join(" to ")} (path-narration-aside-leadins)`,
      );
    for (const [kind, list] of Object.entries(asides)) {
      // distinct lines with words in them: an empty one is never voiced,
      // and two alike would say the same at two stops
      const lines = Array.isArray(list) ? list : [];
      const said = lines.filter(
        (t): t is string => typeof t === "string" && words(t).length > 0,
      );
      if (said.length < lines.length)
        warn(
          `asides.${kind}`,
          `a wording with no words: write it or take it out (path-narration-aside-leadins)`,
        );
      const k = new Set(said.map((t) => words(t).join(" "))).size;
      if (k < said.length)
        warn(
          `asides.${kind}`,
          `two wordings say the same: make each its own (path-narration-aside-leadins)`,
        );
      if (k < WORDINGS[0] || k > WORDINGS[1])
        warn(
          `asides.${kind}`,
          `${k} distinct wordings: ${WORDINGS.join(" to ")}, so stops in a row never say the same (path-narration-aside-leadins)`,
        );
    }
    for (const [id, stop] of stops) {
      const run =
        typeof stop.welcome === "string" && recap.has(id)
          ? retold(stop.welcome, recap.get(id)!)
          : undefined;
      if (run)
        warn(
          `stops.${id}.welcome`,
          `the welcome says "${run}", which the recap read after it says too: greet, don't retell (path-narration-opening-read)`,
        );
      for (const [a, b] of overlappingLeadIns(Object.keys(stop.leadIns ?? {})))
        warn(
          `stops.${id}.leadIns`,
          `lead-ins "${a}" and "${b}" read the same verse: make them one reading, or readings that follow on (whole-story-flood-tower-repetitive)`,
        );
      for (const { phrase, times } of repeatedPhrases(
        clips(stop).map((c) => c.text),
      ))
        warn(
          `stops.${id}`,
          `"${phrase}" is said in ${times} of the stop's clips: say it once (whole-story-flood-tower-repetitive)`,
        );
    }
    for (const { kind, end, phrase, stops: k } of sharedEnds(
      stops.map(([, s]) => clips(s)),
    ))
      warn(
        "stops",
        `the ${kind} clip ${end} with "${phrase}" in ${k} of ${stops.length} stops (‹name›, ‹n›: any name or number): vary it (whole-story-flood-tower-repetitive)`,
      );
  }
  return issues;
}
