/**
 * Where the narrator says each of our people and places (Rob, 2026-12-08:
 * "did we determine if we can slice out pronunciations from the narration?").
 * Bob Souer's public-domain BSB reading is already timed word by word
 * (data/audio/bsb/, scripts/audio/align.py), so a name's clip is just a span
 * of the chapter's recording: nothing is cut or hosted, the page plays that
 * span of the same openbible.com file the read-along streams.
 *
 * For each entry linked to the index of names (data/names/links.json), the
 * first time the text names it in a timed chapter, in Bible order, where the
 * timing looks clean (the name's words last 0.2 to 2 seconds), spelled as our
 * entry spells it if the timed text ever does (else its first other spelling).
 * Deterministic.
 *
 * Output: data/names/clips.json, content id → { src, start, end, ref }.
 * Run: npm run audio:name-clips
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { BOOKS } from "../../src/lib/bible/books";
import {
  markNames,
  namesOf,
  type NameEntry,
} from "../../src/lib/bible/names-core";

type Timing = {
  src: string;
  verses: { v: number; words: [number, number, number, number][] }[];
};
type Clip = { src: string; start: number; end: number; ref: string };

const NAMES = "data/names";
const read = <T>(p: string): T => JSON.parse(readFileSync(p, "utf8")) as T;

const links = read<Record<string, string>>(join(NAMES, "links.json"));
const entries = new Map(
  read<NameEntry[]>(join(NAMES, "entities.json")).map((e) => [e.id, e]),
);
const forms = (id: string) => {
  const e = entries.get(id);
  return e ? namesOf(e) : [];
};
// index id → our content ids (two of ours can share one index entry)
const wanted = new Map<string, string[]>();
for (const [ours, idx] of Object.entries(links))
  wanted.set(idx, [...(wanted.get(idx) ?? []), ours]);

// our own spelling of each name, so "Abraham" is heard as Abraham, not Abram
const ourName = new Map<string, string>();
for (const dir of ["content/people", "content/places"])
  for (const id of Object.keys(links)) {
    const f = join(dir, `${id}.json`);
    if (existsSync(f)) ourName.set(id, read<{ name: string }>(f).name);
  }

const clips: Record<string, Clip> = {};
const fallback: Record<string, Clip> = {};
const PAD = 60; // ms either side, so the first and last sounds are whole

// BSB first; the KJV reading then covers the names the BSB gave no clean clip
// (Rob, 2026-12-09)
function pass(tr: "bsb" | "kjv") {
  for (const b of BOOKS) {
    const osis = b.osis;
    const names = join(NAMES, "verses", `${osis}.json`);
    if (!existsSync(names)) continue;
    const byChapter = read<Record<string, Record<string, string[]>>>(names);
    for (let ch = 1; ch <= b.chapters; ch++) {
      const timing = join("data/audio", tr, osis, `${ch}.json`);
      const text = join("data/bible", tr, osis, `${ch}.json`);
      if (!existsSync(timing) || !existsSync(text)) continue;
      const t = read<Timing>(timing);
      const verses = read<{ verses: { v: number; text?: string }[] }>(
        text,
      ).verses;
      for (const verse of verses) {
        const ids = (byChapter[String(ch)]?.[String(verse.v)] ?? []).filter(
          (id) =>
            wanted.has(id) &&
            wanted
              .get(id)!
              .some((o) => !clips[o] && (tr === "bsb" || !fallback[o])),
          // (an entry already heard under another spelling still looks for its own)
        );
        if (ids.length === 0 || !verse.text) continue;
        const words = t.verses.find((x) => x.v === verse.v)?.words;
        if (!words) continue;
        let at = 0;
        for (const p of markNames(verse.text, ids, forms, new Set())) {
          if (typeof p === "string") {
            at += p.length;
            continue;
          }
          const from = at;
          const to = at + p.text.length;
          at = to;
          const span = words.filter(([s, e]) => s < to && e > from);
          if (span.length === 0) continue;
          const start = span[0][2];
          const end = span[span.length - 1][3];
          if (end - start < 200 || end - start > 2000) continue;
          const clip = {
            src: t.src,
            start: Math.max(0, start - PAD),
            end: end + PAD,
            ref: `${osis} ${ch}:${verse.v}`,
          };
          for (const ours of wanted.get(p.id)!)
            if (p.text === ourName.get(ours)) clips[ours] ??= clip;
            else fallback[ours] ??= clip;
        }
      }
    }
  }
}
pass("bsb");
pass("kjv");
for (const [id, clip] of Object.entries(fallback)) clips[id] ??= clip;
const sorted = Object.fromEntries(
  Object.entries(clips).sort(([a], [b]) => a.localeCompare(b)),
);
writeFileSync(
  join(NAMES, "clips.json"),
  JSON.stringify(sorted, null, 1) + "\n",
);
console.log(
  `${Object.keys(sorted).length} of ${Object.keys(links).length} linked entries have a narrated clip`,
);
