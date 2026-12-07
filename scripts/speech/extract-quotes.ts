/**
 * Finds every quotation in a book of the BSB and guesses who says it, as the
 * first half of tagging dialogue (docs/plans/hydrate-book.md, step 5d). The
 * second half is a careful read: an agent or editor checks every quote,
 * fills in the speakers the script could not tell, and marks it `checked`.
 *
 *   npm run speech:extract -- genesis          one book (Myrtle id)
 *   npm run speech:extract -- genesis --force  start over, dropping checks
 *
 * Output: content/speech/<book>/<chapter>.json (see src/lib/speech-tags.ts).
 * A chapter that already has a file keeps every quote whose span is the same,
 * with its speaker and check; only new or changed spans are guessed afresh.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { BOOKS } from "../../src/lib/bible/books";
import type { SpeechFile, TaggedQuote } from "../../src/lib/speech-tags";

type Verse = { v: number; text?: string; omitted?: boolean };
type Entity = { id: string; name: string; aliases: string[]; kind: string };

const ROOT = process.cwd();
const [bookId, ...flags] = process.argv.slice(2);
const force = flags.includes("--force");

const bookJson = join(ROOT, "content/books", bookId ?? "", "book.json");
if (!bookId || !existsSync(bookJson)) {
  console.error("Usage: npm run speech:extract -- <book id> [--force]");
  process.exit(1);
}
const osis = (JSON.parse(readFileSync(bookJson, "utf8")) as { osis: string })
  .osis;
const info = BOOKS.find((b) => b.osis === osis)!;

const entities = new Map(
  (
    JSON.parse(
      readFileSync(join(ROOT, "data/names/entities.json"), "utf8"),
    ) as Entity[]
  ).map((e) => [e.id, e]),
);
const verseNames = JSON.parse(
  readFileSync(join(ROOT, "data/names/verses", `${osis}.json`), "utf8"),
) as Record<string, Record<string, string[]>>;

const SAY =
  "said|says|say|answered|answer|replied|reply|asked|ask|called|call|cried|told|tell|declared|declares|commanded|spoke|saying|continued|prayed|pray|shouted|pleaded|blessed|instructed|warned|vowed|swore|added|announced|exclaimed|insisted|wept|sang|proclaimed|responded|urged|protested";
const DIVINE = /^(the )?(LORD|Lord GOD|LORD God|God|God Almighty)$/;

/** The speaker a short phrase names, from the chapter's names. */
function resolve(
  subject: string,
  names: string[],
): Pick<TaggedQuote, "who" | "label"> | undefined {
  const s = subject.trim().replace(/^(?:And|Then|But|So|Now) /, "");
  if (DIVINE.test(s) || /\bword of the LORD\b/.test(s)) return { who: "lord" };
  if (/^(the )?angel of (the LORD|God)$/.test(s))
    return { label: "the angel of the LORD" };
  if (/^Jesus$/.test(s)) return { who: "jesus" };
  for (const id of names) {
    const e = entities.get(id);
    if (!e || e.kind === "place") continue;
    if ([e.name, ...e.aliases].some((n) => n === s || s.endsWith(` ${n}`)))
      return { who: id };
  }
  return undefined;
}

/** The phrase before a speech verb: "And the LORD said" → "the LORD". */
function subjectBefore(text: string): string | undefined {
  if (
    new RegExp(`angel of (?:the LORD|God)[^“.]*\\b(?:${SAY})\\b[^“]*$`).test(
      text,
    )
  )
    return "the angel of the LORD";
  const m = new RegExp(
    `(?:^|[.;:!?]\\s+|,\\s+|\\b(?:[Aa]nd|[Tt]hen|[Bb]ut|[Ss]o|[Nn]ow)\\s+)((?:the |his |her |their )?[A-Z][\\w’]*(?: (?:of the |the )?[A-Z][\\w’]*)*|[Hh]e|[Ss]he|[Tt]hey)\\s+(?:\\w+ly\\s+|also\\s+|again\\s+)?(?:${SAY})\\b[^“]*$`,
  ).exec(text);
  if (m) return m[1];
  if (/\bword of the LORD came\b/.test(text)) return "the LORD";
  return undefined;
}

/** The phrase after a quote: "“Come,” they said" → "they"; "said Isaac" → "Isaac". */
function subjectAfter(text: string): string | undefined {
  const m = new RegExp(
    `^\\s*((?:the |his |her )?[A-Z][\\w’]*(?: [A-Z][\\w’]*)*|he|she|they)\\s+(?:${SAY})\\b`,
  ).exec(text);
  if (m) return m[1];
  const inv = new RegExp(
    `^\\s*(?:${SAY})\\s+((?:the )?[A-Z][\\w’]*(?: [A-Z][\\w’]*)*)`,
  ).exec(text);
  return inv?.[1];
}

/** Words that follow a closing mark, not a possessive's noun. */
const AFTER_QUOTE =
  /^ (?:and|or|but|is|was|be|by|to|in|of|for|from|as|that|then|he|she|they|you|we|I|mean|means|are|were|will|has|have|had|not|on|with|at|so|because)\b/;

/**
 * A closing single mark, not an apostrophe: not followed by a letter, and
 * not a plural possessive ("eagles’ wings": s, the mark, then a noun).
 */
const closesSingle = (t: string, i: number) =>
  t[i] === "’" &&
  !/[A-Za-z]/.test(t[i + 1] ?? "") &&
  !(
    t[i - 1] === "s" &&
    /^ [a-z]/.test(t.slice(i + 1, i + 3)) &&
    !AFTER_QUOTE.test(t.slice(i + 1))
  );

function extract(ch: number, verses: Verse[]): TaggedQuote[] {
  const out: TaggedQuote[] = [];
  const open: TaggedQuote[] = [];
  let n = 0;
  const doubled = new Set<TaggedQuote>();
  const start = (v: number, at: number, depth: number) => {
    const q: TaggedQuote = {
      id: `q${++n}`,
      from: [v, at],
      to: [v, at],
      text: "",
      checked: false,
      ...(depth > 0 && { within: open[depth - 1].id }),
    };
    out.push(q);
    open.push(q);
  };
  let last: Verse | undefined;
  for (const verse of verses) {
    const t = verse.text ?? "";
    if (verse.omitted || !t) continue;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      // a psalm's tune ("To the tune of “The Death of the Son.”") is a title, not speech
      if (c === "“" && !open.length && /\btune of\s*$/.test(t.slice(0, i))) {
        i = t.indexOf("”", i);
        if (i < 0) break;
        continue;
      }
      if (c === "“" && open.length >= 2)
        // a third level: “…‘…“…”…’…”
        start(verse.v, i, open.length);
      else if (c === "“" && open.length && t.slice(0, i).trim()) {
        // mid-verse inside an open speech: words quoted in it, in double
        // marks (Isa 57:10 “There is no hope!”); its ” closes only itself
        start(verse.v, i, open.length);
        doubled.add(out.at(-1)!);
      } else if (c === "“") {
        // a new paragraph of the same speech: BSB reopens without closing
        if (open.length) {
          const ended = open.splice(0);
          for (const q of ended) {
            q.to = last ? [last.v, (last.text ?? "").length] : q.to;
            q.open = true;
          }
          const prev = ended[0];
          start(verse.v, i, 0);
          out.at(-1)!.goesOn = prev.id;
        } else start(verse.v, i, 0);
      } else if (c === "”" && doubled.has(open.at(-1)!))
        open.pop()!.to = [verse.v, i + 1];
      else if (c === "”" && open.length === 3)
        open.pop()!.to = [verse.v, i + 1];
      else if (c === "”" && open.length) {
        while (open.length > 1) open.pop()!.to = [verse.v, i];
        open.pop()!.to = [verse.v, i + 1];
      } else if (c === "‘" && open.length === 1) start(verse.v, i, 1);
      else if (open.length > 1 && closesSingle(t, i))
        open.pop()!.to = [verse.v, i + 1];
    }
    last = verse;
  }
  // a speech that runs on into the next chapter (the Law, the Upper Room)
  for (const q of open.splice(0)) {
    q.to = last ? [last.v, (last.text ?? "").length] : q.to;
    q.open = true;
  }
  return out;
}

const byVerse = (vs: Verse[]) => new Map(vs.map((v) => [v.v, v.text ?? ""]));

/** The text a span covers, across verses. */
function spanText(q: TaggedQuote, text: Map<number, string>) {
  const parts: string[] = [];
  for (let v = q.from[0]; v <= q.to[0]; v++) {
    const t = text.get(v) ?? "";
    parts.push(
      t.slice(
        v === q.from[0] ? q.from[1] : 0,
        v === q.to[0] ? q.to[1] : t.length,
      ),
    );
  }
  return parts.join(" ");
}

function guess(
  q: TaggedQuote,
  all: TaggedQuote[],
  text: Map<number, string>,
  ch: number,
) {
  const names = [
    ...new Set(
      Object.entries(verseNames[String(ch)] ?? {})
        .filter(([v]) => Math.abs(Number(v) - q.from[0]) <= 3)
        .flatMap(([, ids]) => ids),
    ),
  ];
  // a continued paragraph, or a nested quote, starts from its own context
  if (q.goesOn) {
    const prev = all.find((x) => x.id === q.goesOn)!;
    return {
      ...(prev.who && { who: prev.who }),
      ...(prev.label && { label: prev.label }),
    };
  }
  const verse = text.get(q.from[0]) ?? "";
  // what came before in the verse, after any earlier quote
  const prior = all.filter(
    (x) =>
      x !== q && !x.within && x.to[0] === q.from[0] && x.to[1] <= q.from[1],
  );
  const beforeFrom = prior.length ? prior.at(-1)!.to[1] : 0;
  let before = verse.slice(beforeFrom, q.from[1]);
  if (!prior.length && !before.trim()) {
    const prevV = text.get(q.from[0] - 1) ?? "";
    if (!/[”’]\s*$/.test(prevV)) before = prevV;
  }
  const endText = text.get(q.to[0]) ?? "";
  const after = endText.slice(q.to[1]);
  const subject = subjectBefore(before) ?? subjectAfter(after);
  // "“Come,” they said, “let us …”": the second half is the first's speaker
  if (
    !subject &&
    prior.length &&
    /^[\s,]*$/.test(before.replace(new RegExp(`[^“]*\\b(${SAY})\\b[^“]*`), ""))
  )
    return { ...(prior.at(-1)!.who && { who: prior.at(-1)!.who }) };
  return subject ? (resolve(subject, names) ?? {}) : {};
}

const outDir = join(ROOT, "content/speech", bookId);
mkdirSync(outDir, { recursive: true });
let total = 0;
let guessed = 0;
for (let ch = 1; ch <= info.chapters; ch++) {
  const file = join(ROOT, "data/bible/bsb", osis, `${ch}.json`);
  const verses = (JSON.parse(readFileSync(file, "utf8")) as { verses: Verse[] })
    .verses;
  const text = byVerse(verses);
  const quotes = extract(ch, verses);
  const path = join(outDir, `${ch}.json`);
  const kept = new Map<string, TaggedQuote>();
  if (!force && existsSync(path))
    for (const q of (JSON.parse(readFileSync(path, "utf8")) as SpeechFile)
      .quotes)
      kept.set(`${q.from}|${q.to}`, q);
  for (const q of quotes) {
    q.text = spanText(q, text);
    const was = kept.get(`${q.from}|${q.to}`);
    if (was) {
      Object.assign(q, {
        who: was.who,
        label: was.label,
        checked: was.checked,
      });
      if (was.note) q.note = was.note;
      if (!q.who) delete q.who;
      if (!q.label) delete q.label;
    } else Object.assign(q, guess(q, quotes, text, ch));
    total++;
    if (q.who || q.label) guessed++;
  }
  if (!quotes.length && !existsSync(path)) continue;
  const data: SpeechFile = { book: bookId, chapter: ch, quotes };
  writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);
}
console.log(
  `${info.name}: ${total} quotes, ${guessed} with a speaker (${Math.round((100 * guessed) / Math.max(1, total))}%), the rest for the read-through.`,
);
