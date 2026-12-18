/**
 * Spots wording in a path session's own text that reads like a fact from
 * outside the Bible: a date or century, a distance, scholarship or
 * archaeology, an ancient language or manuscript, a practice that "still"
 * goes on, or an open question. Paths get the same sources rigor as key ideas
 * (Rob, 2026-12-11), so a session field that says such things needs a
 * sourced claim in the session's `claims`, naming that field as its
 * `section`.
 *
 * It is a heuristic: it can miss a fact told in plain words, and it can flag
 * a phrase the Bible itself supplies (then cite the passage with a
 * `scripture` claim). It never judges whether a claim is true; the accuracy
 * and sources check does that.
 */

/** Each pattern finds one kind of outside-the-Bible wording. */
const PATTERNS: RegExp[] = [
  // dates and eras: "586 BC", "AD 70", "the fourth century", "seven centuries"
  /\b\d[\d,]*\s?(?:BC|BCE|AD|CE)\b/g,
  /\b(?:AD|BC|BCE)\s?\d[\d,]*\b/g,
  /\b(?:\w+\s)?centur(?:y|ies)\b/gi,
  /\bmillenni(?:um|a)\b/gi,
  /\b(?:over|more than|nearly|about) (?:a|two|three) thousand years\b/gi,
  // distances in modern units
  /\b(?:(?:about|some|a few|nearly|over)\s)?(?:\w+\s)?(?:miles?|kilomet(?:er|re)s?|km)\b/gi,
  // scholarship, archaeology, manuscripts and translations
  /\b(?:scholars?|historians?|archaeolog\w*|excavat\w*|inscriptions?|manuscripts?|papyr(?:us|i)|codex|codices|Septuagint|Masoretic|Dead Sea Scrolls?|translat\w*|vowels?|consonants?)\b/gi,
  // ancient languages, as a claim about words or texts
  /\b(?:Hebrew|Greek|Aramaic|Latin|Akkadian)\b/g,
  // what goes on today
  /\bstill (?:keeps?|celebrates?|reads?|uses?|stands?|survives?)\b/gi,
  /\bsurvives?(?: today)?\b/gi,
  // open questions and traditions
  /\b(?:no one knows|we don['’]t know|debated|scholars disagree|traditionally|by tradition|ever since)\b/gi,
];

/** The phrases in `text` that read like facts from outside the Bible, in order, once each. */
export function outsideBibleHints(text: string): string[] {
  const found: { at: number; end: number }[] = [];
  for (const re of PATTERNS)
    for (const m of text.matchAll(re))
      found.push({ at: m.index, end: m.index + m[0].length });
  // longest first where two start together, then drop any inside another
  found.sort((a, b) => a.at - b.at || b.end - a.end);
  const seen = new Set<string>();
  const out: string[] = [];
  let reach = -1;
  for (const f of found) {
    if (f.end <= reach) continue;
    reach = f.end;
    const phrase = text.slice(f.at, f.end).trim();
    if (seen.has(phrase.toLowerCase())) continue;
    seen.add(phrase.toLowerCase());
    out.push(phrase);
  }
  return out;
}

/** The session fields whose words are the session's own, by claim section name. */
export const SESSION_TEXT_FIELDS = [
  "recap",
  "when",
  "world",
  "seeIt",
  "reflect",
  "bridge",
] as const;
export type SessionTextField = (typeof SESSION_TEXT_FIELDS)[number];

/** A session's own text, as [field, text] pairs (a field it lacks is left out). */
export function sessionText(s: {
  recap: string;
  when?: string;
  world?: string;
  seeIt?: { caption: string };
  reflect?: string;
  bridge?: { before?: string; after?: string };
}): [SessionTextField, string][] {
  const out: [SessionTextField, string][] = [["recap", s.recap]];
  if (s.when) out.push(["when", s.when]);
  if (s.world) out.push(["world", s.world]);
  if (s.seeIt) out.push(["seeIt", s.seeIt.caption]);
  if (s.reflect) out.push(["reflect", s.reflect]);
  if (s.bridge?.before) out.push(["bridge", s.bridge.before]);
  if (s.bridge?.after) out.push(["bridge", s.bridge.after]);
  return out;
}
