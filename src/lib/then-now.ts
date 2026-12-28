/**
 * Then & Now: find ancient units, coins, hours, roles and customs in prose, and
 * say what they mean in modern terms. Pure functions, no I/O, so they are unit-tested.
 *
 * Matching rules (see then-now.test.ts):
 *  - An entry's `term` and `forms` match case-sensitively, on word boundaries.
 *    "Ephah" (a man's name) is not "ephah"; a hyphen joins words, so "levirate"
 *    does not match inside "levirate-like". Straight and curly apostrophes are equal.
 *  - Where forms overlap, the longest wins ("fourth watch of the night" over
 *    "fourth watch", "city gates" over "city gate").
 *  - Units of length, weight and volume also need a count just before them
 *    ("twenty shekels", "a span", "six cubits and a span"), and must not be
 *    followed by "for" or "of" + a stretch of time. That keeps plain English out:
 *    "a short span", "a span of years", "a talent for music".
 *  - Each entry is chipped only at its first match in an idea.
 */
import type { Certainty, ModernValue, ThenNow } from "./content/schema";

export type ChipEntry = Pick<ThenNow, "id" | "kind" | "term" | "forms">;

export type TermMatch = {
  start: number;
  end: number;
  /** Then & Now entry id. */
  entry: string;
};

/** A run of plain text, or the text of a chip and the entry it points at. */
export type Segment = string | { text: string; entry: string };

/**
 * A person, place, object or concept an idea is tagged with, to be marked
 * where the prose names it. `key` is its glossary anchor (`person-adam`).
 */
export type Mention = { key: string; forms: string[] };

/** Dates ride in them too, their entry "~" and the date as written ("~AD 70"). */
const DATE = "~";
export const isDate = (entry: string) => entry.startsWith(DATE);

/**
 * A year or a span of years with its era: "AD 70", "550 BC", "20 or 19 BC",
 * "AD 65-70", "550–330 BC", "AD 26 to 36". "About" stays outside the mark.
 */
const DATE_PATTERN =
  /(?<![\p{L}\p{N}])(?:AD\s?(\d{1,4})(?:\s?(?:[-–]|or|to)\s?(\d{1,4}))?|(\d{1,4})(?:\s?(?:[-–]|or|to)\s?(\d{1,4}))?\s?BC)(?![\p{L}\p{N}])/gu;

/** Every date in `text`, left to right. */
export function findDates(text: string): TermMatch[] {
  return [...text.matchAll(DATE_PATTERN)].map((m) => ({
    start: m.index,
    end: m.index + m[0].length,
    entry: DATE + m[0],
  }));
}

/**
 * How long ago a date was, from `now` (a year AD): the nearest and furthest
 * ends of its span. There is no year 0, so 1 BC is followed by AD 1.
 */
export function yearsAgo(
  date: string,
  now: number,
): { era: "AD" | "BC"; near: number; far: number } {
  const text = date.startsWith(DATE) ? date.slice(DATE.length) : date;
  const era = text.startsWith("AD") ? "AD" : "BC";
  const years = (text.match(/\d{1,4}/g) ?? []).map(Number);
  const ago = years.map((y) => (era === "AD" ? now - y : now + y - 1));
  return { era, near: Math.min(...ago), far: Math.max(...ago) };
}

/**
 * A date's span as signed years (BC negative, no year 0): "538 to 332 BC" →
 * [-538, -332], "AD 70" → [70, 70]. Undefined if it has no year in it.
 */
export function dateSpan(date: string): [number, number] | undefined {
  const text = date.startsWith(DATE) ? date.slice(DATE.length) : date;
  const bc = !text.startsWith("AD");
  const years = (text.match(/\d{1,4}/g) ?? []).map((y) =>
    bc ? -Number(y) : Number(y),
  );
  if (years.length === 0) return;
  return [Math.min(...years), Math.max(...years)];
}

/** Mentions ride in the same segments as terms, their entry prefixed with "@". */
const MENTION = "@";
export const isMention = (entry: string) => entry.startsWith(MENTION);
export const mentionKey = (entry: string) => entry.slice(MENTION.length);
const mentionEntry = (m: Mention): ChipEntry => ({
  id: MENTION + m.key,
  kind: "custom", // no count guard: a name is a name
  term: m.forms[0],
  forms: m.forms.slice(1),
});

const MEASURE_KINDS = new Set<ChipEntry["kind"]>([
  "length",
  "weight",
  "volume",
]);

const NUMBER_WORDS =
  "a|an|half|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|" +
  "thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|" +
  "forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|several|many";

/** Text before a unit must end with a count: "twenty ", "a ", "1.5 ", "six cubits and a ". */
const COUNT_BEFORE = new RegExp(
  `(?:^|[^\\p{L}])(?:\\d[\\d,.]*|${NUMBER_WORDS})\\s+$`,
  "iu",
);

/** Text after a unit that marks plain English: "a talent for music", "a span of years". */
const PLAIN_ENGLISH_AFTER = new RegExp(
  "^\\s+(?:for\\b|of\\s+" +
    `(?:(?:the|his|her|their|our|my|your|\\d+|${NUMBER_WORDS})\\s+){0,2}` +
    "(?:time|life|lives|lifetime|years?|days?|weeks?|months?|hours?|minutes?|" +
    "decades?|centuries|century|generations?|history|attention)\\b)",
  "iu",
);

const escapeForm = (form: string) =>
  form.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/['’]/g, "['’]");

const patterns = new Map<string, RegExp>();
function formPattern(form: string) {
  // Not inside a word, and not joined to one by a hyphen ("levirate-like").
  // Built once per form (fast pages, 2026-12-13); matchAll copies the regex,
  // so sharing one is safe.
  let re = patterns.get(form);
  if (!re) {
    re = new RegExp(
      `(?<![\\p{L}\\p{N}-])${escapeForm(form)}(?![\\p{L}\\p{N}]|-\\p{L})`,
      "gu",
    );
    patterns.set(form, re);
  }
  return re;
}

/**
 * Longer names that hold a glossary name but mean something else (Rob,
 * 2026-12-12: "Tel Dan" marked Dan the city, "King James" the disciple).
 */
const NOT_THIS_NAME = new RegExp(
  "\\b(?:Tell? \\p{Lu}[\\p{L}-]*|Kfar \\p{Lu}\\p{L}*|Rabbi(?: \\p{Lu}\\p{L}*)+|King James|Saudi Arabia|United Nations|John Paul|Martin Luther King|Ruth Rabbah|Jesus Barabbas|Joseph Mede|" +
    "(?:[123]|First|Second|Third|1st|2nd|3rd) (?:Samuel|Kings|Chronicles|Peter|John|Timothy|Thessalonians|Corinthians|Isaiah|Zechariah)|" +
    "[A-Z][a-z]+ (?:Stele|Stela|Cylinder|Scroll|Document|Tunnel|Inscription|Prism|Papyrus|Codex))\\b",
  "gu",
);

/**
 * The same for terms, which have no other guard: the chronicle Seder Olam is not a seder,
 * the Yom Kippur War is not the day, Avot de-Rabbi Natan is not Pirkei Avot, the
 * canons of a church are its clergy, and money lent is not the season.
 */
const NOT_THIS_TERM =
  /\b(?:Seder Olam|Yom Kippur War|Avot de-Rabbi Natan|canons of|Lent (?:them|it|him|her|to))\b/gu;

/** Words that may stand before a name without making it part of a longer one. */
const TITLES = new Set(
  (
    "King Queen Prince Princess Pharaoh Emperor Governor Mount Saint St Lord " +
    "Prophet Apostle Priest Judge Father Mother Brother Sister Lady Uncle Aunt"
  ).split(" "),
);

/** Words after a person's name that make it someone else of that name: "Joseph of Arimathea", "James the brother of Jesus". */
const OTHER_BEARER_AFTER =
  /^ (?:of \p{Lu}|(?:the )?(?:son|daughter|brother|sister|wife|mother|father) of\b|the (?:Zealot|Less|Younger|Elder|tetrarch|Pharisee|leper|sorcerer|tanner|Maccabee|Galilean)\b)/u;

const TRIBES =
  "Reuben|Simeon|Levi|Judah|Dan|Naphtali|Gad|Asher|Issachar|Zebulun|Benjamin|Ephraim|Manasseh";

/** Words before a name that make it a tribe, land or kingdom: "the tribe of Manasseh", "king of Judah". */
const GROUP_BEFORE = new RegExp(
  `(?:\\b(?:kingdom|kings?|tribes?|land|hill country|hills|wilderness|cities|towns|people|men|elders|clans?|territory|army|exiles|half) of |\\b(?:${TRIBES})(?:,| and) )$`,
  "u",
);

/** Words after a name that make it one of a list of tribes: "Manasseh and Ephraim". */
const GROUP_AFTER = new RegExp(`^(?:,| and) (?:${TRIBES})\\b`, "u");

/**
 * A name stands alone: not one word of a longer proper name ("Thomas
 * Aquinas", "Saudi Arabia"), unless the other word is itself a name in the
 * glossary ("Jesus Christ") or a title ("King David", "Mount Zion").
 */
function standsAlone(
  entry: ChipEntry,
  text: string,
  start: number,
  end: number,
  known: Set<string>,
) {
  for (const m of text.matchAll(NOT_THIS_NAME)) {
    const stop = m.index + m[0].length;
    // the longer name itself may have an entry ("Rabbi Akiva")
    if (start <= m.index && end >= stop) continue;
    if (m.index < end && stop > start) return false;
  }
  const before = text.slice(0, start);
  const after = text.slice(end);
  const prev = /(\S?)\s*\*{0,2}(\p{Lu}[\p{L}’'-]*) $/u.exec(before);
  // a capital after ". " or at the start of a line only starts a sentence
  if (prev && prev[1] && !/[.!?:;"“‘(\[#>•-]/u.test(prev[1])) {
    const word = prev[2].replace(/['’]s$/u, "");
    if (!TITLES.has(word) && !known.has(word)) return false;
  }
  const next = /^ (\p{Lu}[\p{L}]*)/u.exec(after);
  if (next && next[1] !== "I" && !known.has(next[1])) return false;
  if (entry.id.startsWith(MENTION + "person-")) {
    if (OTHER_BEARER_AFTER.test(after)) return false;
    if (GROUP_BEFORE.test(before) || GROUP_AFTER.test(after)) return false;
  }
  return true;
}

function passesGuards(
  entry: ChipEntry,
  text: string,
  start: number,
  end: number,
  known: Set<string>,
) {
  if (entry.id.startsWith(MENTION))
    return standsAlone(entry, text, start, end, known);
  for (const m of text.matchAll(NOT_THIS_TERM))
    if (m.index < end && m.index + m[0].length > start) return false;
  if (!MEASURE_KINDS.has(entry.kind)) return true;
  // `**` emphasis markers (src/lib/emphasis.ts) don't break the count: "twenty **shekels**".
  return (
    COUNT_BEFORE.test(text.slice(0, start).replace(/\*+$/, "")) &&
    !PLAIN_ENGLISH_AFTER.test(text.slice(end).replace(/^\*+/, ""))
  );
}

/** Every Then & Now term in `text`, left to right, with no overlaps. */
const firstWordsOf = new WeakMap<ChipEntry[], Set<string>>();
function firstWords(entries: ChipEntry[]): Set<string> {
  let known = firstWordsOf.get(entries);
  if (!known) {
    known = new Set(["God", "LORD", "Lord", "Christ", "Messiah"]);
    for (const e of entries)
      for (const f of [e.term, ...e.forms]) known.add(f.split(" ")[0]);
    firstWordsOf.set(entries, known);
  }
  return known;
}

/**
 * Text every match of a form contains: the form up to its first apostrophe
 * (the pattern lets ' and ’ stand for each other). A plain `includes` on it
 * skips the regex for the many forms a text doesn't use (fast pages,
 * 2026-12-14: 580 forms against every verse of a chapter).
 */
const needles = new Map<string, string>();
function needleOf(form: string) {
  let n = needles.get(form);
  if (n === undefined) needles.set(form, (n = form.split(/['’]/)[0]));
  return n;
}

export function findTerms(text: string, entries: ChipEntry[]): TermMatch[] {
  const candidates: TermMatch[] = [];
  // the first word of every name, so "Jesus Christ" and "Egypt Joseph" read as two names
  const known = firstWords(entries);
  for (const entry of entries) {
    for (const form of new Set([entry.term, ...entry.forms])) {
      if (!text.includes(needleOf(form))) continue;
      for (const m of text.matchAll(formPattern(form))) {
        const start = m.index;
        const end = start + m[0].length;
        if (passesGuards(entry, text, start, end, known))
          candidates.push({ start, end, entry: entry.id });
      }
    }
  }
  candidates.sort((a, b) => a.start - b.start || b.end - a.end);
  const out: TermMatch[] = [];
  for (const c of candidates) {
    const last = out.at(-1);
    if (!last || c.start >= last.end) out.push(c);
  }
  return out;
}

/** Split text into plain runs and chips. */
export function toSegments(text: string, matches: TermMatch[]): Segment[] {
  const out: Segment[] = [];
  let at = 0;
  for (const m of matches) {
    if (m.start > at) out.push(text.slice(at, m.start));
    out.push({ text: text.slice(m.start, m.end), entry: m.entry });
    at = m.end;
  }
  if (at < text.length) out.push(text.slice(at));
  return out;
}

/** Terms and dates together, left to right, the longest first where they overlap. */
function marksIn(text: string, entries: ChipEntry[]): TermMatch[] {
  const all = [...findTerms(text, entries), ...findDates(text)].sort(
    (a, b) => a.start - b.start || b.end - a.end,
  );
  const out: TermMatch[] = [];
  for (const c of all) {
    const last = out.at(-1);
    if (!last || c.start >= last.end) out.push(c);
  }
  return out;
}

/**
 * Chip a run of paragraphs (an idea's body, then its "Go deeper" layer) so each
 * entry (and each date) is chipped only at its first match across all of them.
 */
export function chipParagraphs(
  paragraphs: string[],
  terms: ChipEntry[],
  mentions: Mention[] = [],
): Segment[][] {
  const entries = [...terms, ...mentions.map(mentionEntry)];
  const seen = new Set<string>();
  return paragraphs.map((text) => {
    const first = marksIn(text, entries).filter((m) => {
      if (seen.has(m.entry)) return false;
      seen.add(m.entry);
      return true;
    });
    return toSegments(text, first);
  });
}

/** Then & Now entry ids chipped anywhere in the segments, in order of appearance. */
export function chippedEntries(paragraphs: Segment[][]): string[] {
  return paragraphs.flatMap((p) =>
    p.flatMap((s) =>
      typeof s === "string" || isMention(s.entry) || isDate(s.entry)
        ? []
        : [s.entry],
    ),
  );
}

// ---------- Modern values ----------

/** Up to 3 significant figures, trailing zeros dropped: 52.5, 22.5, 11.3, 34. */
const metric = (n: number) => String(Number(n.toPrecision(3)));
/** US customary is shown as a rough guide: 2 significant figures. */
const us = (n: number) => String(Number(n.toPrecision(2)));

/** `from`: the smallest value (in this unit) shown in it; defaults to 1. */
type Unit = { scale: number; label: string; from?: number };

function pickUnit(units: Unit[], value: number): Unit {
  return (
    units.find((u) => value * u.scale >= (u.from ?? 1)) ??
    units[units.length - 1]
  );
}

const METRIC_UNITS: Record<"length" | "weight" | "volume", Unit[]> = {
  length: [
    { scale: 1, label: "m" },
    { scale: 100, label: "cm" },
  ],
  weight: [
    { scale: 1, label: "kg" },
    { scale: 1000, label: "g" },
  ],
  volume: [
    { scale: 1, label: "L" },
    { scale: 1000, label: "ml" },
  ],
};

const US_UNITS: Record<"length" | "weight" | "volume", Unit[]> = {
  length: [
    { scale: 1 / 0.3048, label: "ft", from: 3 },
    { scale: 1 / 0.0254, label: "in" },
  ],
  weight: [
    { scale: 1 / 0.45359237, label: "lb" },
    { scale: 1 / 0.028349523125, label: "oz" },
  ],
  volume: [
    { scale: 1 / 3.785411784, label: "US gal" },
    { scale: 1 / 0.946352946, label: "US qt" },
    { scale: 1 / 0.0295735295625, label: "US fl oz" },
  ],
};

/** "45 cm", or "44–52.5 cm" for a range; both ends share the unit of the lower one. */
function measure(
  quantity: "length" | "weight" | "volume",
  lo: number,
  hi = lo,
) {
  const m = pickUnit(METRIC_UNITS[quantity], lo);
  const u = pickUnit(US_UNITS[quantity], lo);
  const span = (fmt: (n: number) => string, unit: Unit) => {
    const a = fmt(lo * unit.scale);
    const b = fmt(hi * unit.scale);
    return a === b ? `${a} ${unit.label}` : `${a}–${b} ${unit.label}`;
  };
  return `${span(metric, m)} (${span(us, u)})`;
}

/** A day's wage, or a fraction of one: "1 day's wage", "1/60 of a day's wage". */
function wage(n: number) {
  if (n >= 1) {
    const d = metric(n);
    return d === "1" ? "1 day's wage" : `${d} days' wages`;
  }
  return `1/${Math.round(1 / n)} of a day's wage`;
}

function wageRange(lo: number, hi: number) {
  if (lo >= 1) return `${metric(lo)}–${metric(hi)} days' wages`;
  if (hi < 1)
    return `1/${Math.round(1 / lo)} to 1/${Math.round(1 / hi)} of a day's wage`;
  return `${wage(lo)} to ${wage(hi)}`;
}

/** Hours after midnight as clock time: 9 → "9 a.m.", 12 → "noon", 4.5 → "4:30 a.m.". */
export function clockTime(hours: number): string {
  const h = ((hours % 24) + 24) % 24;
  const whole = Math.floor(h);
  const minutes = Math.round((h - whole) * 60);
  if (minutes === 0 && whole === 12) return "noon";
  if (minutes === 0 && whole === 0) return "midnight";
  const h12 = whole % 12 === 0 ? 12 : whole % 12;
  const mm = minutes ? `:${String(minutes).padStart(2, "0")}` : "";
  return `${h12}${mm} ${whole < 12 ? "a.m." : "p.m."}`;
}

/** "8–10 a.m.", "2–4 p.m.", "11 a.m.–1 p.m.", "3–6 a.m.". */
export function clockRange(from: number, to: number): string {
  const a = clockTime(from);
  const b = clockTime(to);
  const suffix = / (a\.m\.|p\.m\.)$/;
  const sa = a.match(suffix)?.[1];
  const sb = b.match(suffix)?.[1];
  if (sa && sa === sb) return `${a.replace(suffix, "")}–${b}`;
  return `${a}–${b}`;
}

export type ModernText = {
  /** The value conversions use, e.g. "45 cm (18 in)", "9 a.m.", "1 day's wage". */
  assumed: string;
  /** The honest range, when there is one, e.g. "44–52.5 cm (17–21 in)". */
  range?: string;
};

/** A modern value in plain words: metric with US units alongside, money in wage-days, hours as clock time. */
export function describeModern(m: ModernValue): ModernText {
  const hasRange = m.min !== m.max;
  switch (m.quantity) {
    case "length":
    case "weight":
    case "volume":
      return {
        assumed: measure(m.quantity, m.assumed),
        range: hasRange ? measure(m.quantity, m.min, m.max) : undefined,
      };
    case "wage-days":
      return {
        assumed: wage(m.assumed),
        range: hasRange ? wageRange(m.min, m.max) : undefined,
      };
    case "hours":
      return {
        assumed: clockTime(m.assumed),
        range: hasRange ? clockRange(m.min, m.max) : undefined,
      };
  }
}

/**
 * The certainty badge for an entry as a whole: its first claim that is not a
 * "Scripture says" claim, since that is the one about what it means today.
 * Entries with only scripture claims show "Scripture says".
 */
export function entryCertainty(entry: Pick<ThenNow, "claims">): Certainty {
  return (
    entry.claims.find((c) => c.certainty !== "scripture")?.certainty ??
    entry.claims[0]?.certainty ??
    "scripture"
  );
}

export const THEN_NOW_KIND_LABEL: Record<ThenNow["kind"], string> = {
  length: "Length",
  weight: "Weight",
  money: "Money",
  volume: "Volume",
  time: "Time",
  role: "Role",
  custom: "Custom",
  word: "Word",
};

/** "Estimates range from 8–10 a.m." — one full stop, even after "a.m.". */
export function rangeSentence(range: string): string {
  return `Estimates range from ${range}${range.endsWith(".") ? "" : "."}`;
}

/**
 * A chip takes the possessive that follows it, so "Noah’s" is underlined
 * whole and the chip's glyph comes after the "’s", not between (Rob,
 * 2026-12-13). A bare apostrophe joins only after a name ending in s
 * ("Moses’"), never as a closing quote after any other name.
 */
export function withPossessives(list: readonly Segment[]): Segment[] {
  const out: Segment[] = [];
  for (let i = 0; i < list.length; i++) {
    const s = list[i];
    const next = list[i + 1];
    if (typeof s !== "string" && typeof next === "string") {
      const m =
        next.match(/^['’]s(?![\p{L}\p{N}])/u) ??
        (/s$/i.test(s.text) ? next.match(/^['’](?![\p{L}\p{N}])/u) : null);
      if (m) {
        out.push({ ...s, text: s.text + m[0] });
        const rest = next.slice(m[0].length);
        if (rest) out.push(rest);
        i++;
        continue;
      }
    }
    out.push(s);
  }
  return out;
}

/**
 * The marks a chip keeps on its line, off the front of the text after it, and
 * the rest: ", to work it" is "," and " to work it"
 * (design-review-rule-breaks). A chip ends in a glyph, a picture to the
 * browser, so the line may otherwise break between the two.
 */
export function trailingMarks(after: string): [string, string] {
  const marks = after.match(/^[,.;:!?…)\]’”'"—–-]+/)?.[0] ?? "";
  return [marks, after.slice(marks.length)];
}
