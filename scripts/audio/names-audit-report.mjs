/**
 * Reads data/audio/names-audit/audit.json (scripts/audio/names-audit.py)
 * and groups each name's takes by their vowels (a phoneme recognizer's read of
 * each, signature()): one vowel pattern is one way. A name is flagged when a
 * second way holds a quarter of its takes (at least 3; a name said under ten
 * times, a fifth), or when the narrator's
 * usual way is unlike Bob Souer's take (narration-names-audit).
 *
 * Run in order: npm run audio:names-audit (reads), then `-- --bob`, then
 * `-- --phonemes`, then npm run audio:names-audit-report: it prints the counts and writes
 * data/audio/names-audit/flags.json (flagged names, their ways
 * with counts and a take of each) for the listening page and the report.
 */
import { readFileSync, writeFileSync } from "node:fs";

const IN = "data/audio/names-audit/audit.json";
const OUT = "data/audio/names-audit/flags.json";
// the two names Rob heard said more than one way (2026-12-21), kept in the
// flags whatever the counts say, so his ear can check the recognizer
const CONTROLS = ["shinar", "babel"];

// espeak vowels the recognizer gives, folded to the classes a listener
// hears apart: shy (ai), shee (i), shin (ih), bay (e), bab (ae)
const VOWEL = [
  [/aɪ|ɑɪ|aj|ʌɪ|ɑj/, "ai"],
  [/aʊ|ɑʊ|au/, "au"],
  [/eɪ|ej|ɛɪ|e|ɛ/, "e"],
  [/oʊ|əʊ|ow|o|ɔ|ɒ/, "o"],
  [/iː|i|j?ɪ|ɪ/, "i"],
  [/uː|u|ʊ/, "u"],
  // the weak vowel and the short a are one: a recognizer hears either in an
  // unstressed syllable
  [/æ|a|ɑ|ʌ|ə|ɚ|ɐ|ɜ|ɝ/, "a"],
];
const RE = new RegExp(VOWEL.map(([r]) => `(${r.source})`).join("|"), "g");
const strip = (ph) => ph.replace(/[ːˈˌ.ˑ̃0-9]/g, "").replace(/\s+/g, "");

/** The vowels a take has, in order, as classes: "ai-a" for shy-nar. A
 * consonant is left out (the recognizer is unsteady on a word's edges). */
export function signature(ph) {
  const out = [];
  for (const m of strip(ph).matchAll(RE)) {
    const i = m.slice(1).findIndex(Boolean);
    const v = VOWEL[i][1];
    if (out[out.length - 1] !== v) out.push(v);
  }
  return out.join("-");
}

/** Ways a name is said: [{sig, n, takes}] most common first. */
export function ways(n) {
  const by = new Map();
  for (const t of n.takes) {
    if (!t.ph) continue;
    const sig = signature(t.ph);
    if (!sig) continue;
    const w = by.get(sig) ?? { sig, n: 0, takes: [] };
    w.n++;
    w.takes.push(t);
    by.set(sig, w);
  }
  return [...by.values()].sort((a, b) => b.n - a.n);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const data = JSON.parse(readFileSync(IN, "utf8"));
  // names-audit.py run on its own rewrites the takes without their sounds:
  // say so and leave the last report alone
  if (!Object.values(data.names).some((n) => n.takes.some((t) => t.ph))) {
    console.error(
      "No take has been heard as sounds yet. Run, in order: npm run audio:names-audit; npm run audio:names-audit -- --bob; npm run audio:names-audit -- --phonemes",
    );
    process.exit(1);
  }
  const flags = {};
  let counted = 0;
  for (const [w, n] of Object.entries(data.names)) {
    const ws = ways(n);
    const total = ws.reduce((s, x) => s + x.n, 0);
    if (!total) continue;
    counted++;
    const second = ws[1];
    // a way held by a quarter of the takes (and 3), or, for a name said
    // under ten times, by any second take that a listener should hear
    const split =
      !!second &&
      (total < 10
        ? second.n >= 1 && second.n >= 0.2 * total
        : second.n >= Math.max(3, 0.25 * total));
    const bobSig = n.bob?.ph ? signature(n.bob.ph) : null;
    const unlikeBob = !!bobSig && bobSig !== ws[0].sig;
    if (split || unlikeBob || CONTROLS.includes(w))
      flags[w] = {
        takes: total,
        ways: ws.map(({ sig, n: c, takes }) => ({
          sig,
          n: c,
          ph: takes[0].ph,
          sample: takes
            .slice(0, 4)
            .map(({ clip, at, to, ph }) => ({ clip, at, to, ph })),
        })),
        split,
        bob: n.bob ? { ...n.bob, sig: bobSig } : null,
        unlikeBob,
      };
  }
  writeFileSync(OUT, JSON.stringify(flags, null, 1));
  const f = Object.values(flags);
  console.log(
    `${counted} names counted; ${f.length} flagged: ${f.filter((x) => x.split).length} said two or more ways, ${f.filter((x) => x.unlikeBob).length} unlike Bob`,
  );
}
