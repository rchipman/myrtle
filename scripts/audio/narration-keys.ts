/**
 * What a path's narration voices against what its stops play
 * (narration-pipeline-checks), from the scripts the stop pages build
 * (src/lib/content/path-scripts.ts):
 *
 * - unplayed: manifest keys no stop's script plays (an old lead-in take the
 *   script dropped, a hand-off said where the award is). `--prune` drops them
 *   from the manifest and the timings file and deletes their clips.
 * - lead-ins: per stop, a reading its decks show that no lead-in reads (the
 *   narrator passes the card in silence), and a lead-in whose ref doesn't
 *   parse (never played).
 * - word light: each `_idea/<id>` clip's timed words against the idea's body
 *   (and each `_further/<id>/deeper-n` and `claim-n` against its Go further
 *   block) as the page shows it (alignWords, as the player matches them); a clip
 *   under 80% of the body's words matched can't light the text it reads.
 *
 *   npx tsx --conditions=react-server scripts/audio/narration-keys.ts <path|--all> [--json] [--prune]
 *
 * narrate.mjs lines prints the lead-in and unplayed lists before a Batch is
 * sent; validate fails on an unplayed key (checkNarrationKeys).
 */
import {
  existsSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { pathScripts } from "../../src/lib/content/path-scripts";
import { leadInGaps, type Timed } from "../../src/lib/content/stop-narration";
import { stripCites } from "../../src/lib/content/footnotes";
import { findSession } from "../../src/lib/content/paths";
import { alignWords, SHOWN_WORD } from "../../src/lib/path-follow";
import { evidenceOrder } from "../../src/lib/content/footnotes";

/** Under this share of the body's words matched, a clip's word light fails. */
export const MIN_MATCHED = 0.8;

type Manifest = Record<
  string,
  { src: string; hash: string; ms: number; text: string }
>;

const read = <T>(file: string): T | null =>
  existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as T) : null;

/** The paths with a narration manifest (a deep dive's, dive-<id>, is not a
 * path: the dive player checks its own, dive-narration-player; nor are the
 * questions', whose clips scripts/validate/question-clips.ts checks). */
export function narratedPaths(root = process.cwd()) {
  const dir = join(root, "data/audio/narration");
  return existsSync(dir)
    ? readdirSync(dir)
        .filter(
          (f) =>
            f.endsWith(".json") &&
            !f.endsWith(".words.json") &&
            !f.startsWith("dive-") &&
            f !== "questions.json",
        )
        .map((f) => f.replace(/\.json$/, ""))
        .sort()
    : [];
}

/** The words a page shows for a paragraph that its clip reads: cites, links,
 * emphasis and a bracketed reference out (spoken() leaves those unsaid: "(1
 * Cor 10:7)"), each word as the player splits them (SHOWN_WORD: a hyphen
 * joins "Amel-Marduk" into one). */
const shownWords = (paragraphs: string[]) =>
  paragraphs
    .map((p) =>
      stripCites(p)
        .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
        .replace(/\s*\([^)]*\d+:\d+[^)]*\)/g, "")
        .replace(/\*+/g, ""),
    )
    .join(" ")
    .match(SHOWN_WORD) ?? [];

/** The share of `shown` words a clip's `said` words light, in order. */
export function matchedShare(said: string[], shown: string[]) {
  if (!shown.length) return 1;
  const hit = new Set(alignWords(said, shown).filter((j) => j >= 0));
  return hit.size / shown.length;
}

export type PathReport = {
  path: string;
  unplayed: string[];
  leadIns: Array<{ stop: string; unread: string[]; unplaced: string[] }>;
  wordLight: Array<{ key: string; matched: number }>;
};

export function pathReport(path: string, root = process.cwd()): PathReport {
  const m =
    read<Manifest>(join(root, `data/audio/narration/${path}.json`)) ?? {};
  const timed =
    read<Record<string, Timed[]>>(
      join(root, `data/audio/narration/${path}.words.json`),
    ) ?? {};
  const narration = read<{
    stops?: Record<string, { leadIns?: Record<string, string> }>;
  }>(join(root, `content/paths/narration/${path}.json`));
  const stops = pathScripts(path);

  const played = new Set<string>();
  for (const { script } of stops)
    for (const parts of Object.values(script ?? {}))
      for (const p of parts)
        if (p.kind === "clip") played.add(p.src.split("?")[0]);
  const unplayed = Object.keys(m).filter((k) => !played.has(m[k].src));

  const leadIns = stops.flatMap(({ stop, ideas, seeRef }) => {
    const gaps = leadInGaps(
      Object.keys(narration?.stops?.[stop]?.leadIns ?? {}),
      ideas,
      seeRef,
    );
    return gaps.unread.length || gaps.unplaced.length
      ? [{ stop, ...gaps }]
      : [];
  });

  const wordLight: PathReport["wordLight"] = [];
  const seen = new Set<string>();
  for (const { stop } of stops)
    for (const k of findSession(stop)?.session.ideaViews ?? []) {
      const key = `_idea/${k.id}`;
      const clip = m[key];
      if (!clip || seen.has(key)) continue;
      seen.add(key);
      // no timings: the player lights nothing (stop-narrator.tsx)
      const said = (timed[key] ?? []).map(([from, to]) =>
        clip.text.slice(from, to),
      );
      const matched = matchedShare(said, shownWords(k.body));
      if (matched < MIN_MATCHED)
        wordLight.push({ key, matched: Math.round(matched * 100) / 100 });
      // its Go further read aloud (go-further-narrated): each More to know
      // paragraph and Evidence line against the block the page shows
      const blocks = [
        ...k.deeper.map((d, i) => [`deeper-${i + 1}`, [d]] as const),
        ...evidenceOrder(k.claims).map(
          (c, i) =>
            [
              `claim-${i + 1}`,
              [c.text, ...c.positions.flatMap((x) => [x.label, x.text])],
            ] as const,
        ),
      ];
      for (const [block, text] of blocks) {
        const fk = `_further/${k.id}/${block}`;
        const fc = m[fk];
        if (!fc) continue;
        const heard = (timed[fk] ?? []).map(([from, to]) =>
          fc.text.slice(from, to),
        );
        const share = matchedShare(heard, shownWords([...text]));
        if (share < MIN_MATCHED)
          wordLight.push({ key: fk, matched: Math.round(share * 100) / 100 });
      }
    }
  return { path, unplayed, leadIns, wordLight };
}

/** Drop unplayed keys: their manifest lines, timings and clips. */
export function prune(path: string, keys: string[], root = process.cwd()) {
  if (!keys.length) return;
  const file = join(root, `data/audio/narration/${path}.json`);
  const wordsFile = join(root, `data/audio/narration/${path}.words.json`);
  const m = read<Manifest>(file) ?? {};
  const timed = read<Record<string, unknown>>(wordsFile);
  // a clip another key still plays (none today) is kept
  const kept = new Set(
    Object.entries(m)
      .filter(([k]) => !keys.includes(k))
      .map(([, v]) => v.src),
  );
  for (const k of keys) {
    const src = m[k]?.src;
    if (src && !kept.has(src))
      rmSync(join(root, "public", src), { force: true });
    delete m[k];
    if (timed) delete timed[k];
  }
  writeFileSync(file, JSON.stringify(m, null, 1) + "\n");
  if (timed) writeFileSync(wordsFile, JSON.stringify(timed) + "\n");
}

function print(r: PathReport) {
  const out: string[] = [];
  if (r.unplayed.length)
    out.push(
      `${r.unplayed.length} voiced clips no stop plays (prune: narration-keys.ts ${r.path} --prune):`,
      ...r.unplayed.map((k) => `  ${k}`),
    );
  for (const g of r.leadIns) {
    for (const ref of g.unread)
      out.push(`  ${g.stop}: no lead-in reads ${ref} (a silent card)`);
    for (const ref of g.unplaced)
      out.push(`  ${g.stop}: lead-in "${ref}" isn't a reference`);
  }
  if (r.wordLight.length)
    out.push(
      `${r.wordLight.length} idea clips whose word light can't follow the page (under ${MIN_MATCHED * 100}% of its words):`,
      ...r.wordLight.map((w) => `  ${w.key}: ${Math.round(w.matched * 100)}%`),
    );
  console.log(`${r.path}: ${out.length ? "" : "clean"}`);
  for (const l of out) console.log(l);
}

const isMain = process.argv[1]?.endsWith("narration-keys.ts");
if (isMain) {
  const args = process.argv.slice(2);
  const all = args.includes("--all");
  const paths = all ? narratedPaths() : args.filter((a) => !a.startsWith("--"));
  if (!paths.length) {
    console.error("usage: narration-keys.ts <path|--all> [--json] [--prune]");
    process.exit(1);
  }
  const reports = paths.map((p) => pathReport(p));
  if (args.includes("--prune"))
    for (const r of reports) {
      prune(r.path, r.unplayed);
      console.log(`${r.path}: pruned ${r.unplayed.length}`);
    }
  else if (args.includes("--json")) console.log(JSON.stringify(reports));
  else reports.forEach(print);
}
