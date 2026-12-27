/**
 * check:glossary-terms (glossary-new-terms-sweep, Rob 2026-12-21: "we need to
 * review the path for new glossary terms as well, like talmud and akiva").
 * Every proper name in a Path, a deep dive or their narration, and in the key
 * ideas and quizzes they link to, must be one a reader can look up, or carry a
 * verdict saying why it has no entry.
 *
 * A name is a run of capitalised words ("Judah ha-Nasi", "Dead Sea Scrolls").
 * It passes when it is
 *  - in the glossary: a person, place or theme (name or alias) or a Then & Now
 *    term (term or form), or in the Bible's own index of names (data/names);
 *  - an ordinary word that only opens a sentence: its lower-case form is used
 *    elsewhere in the same texts;
 *  - given a verdict in docs/glossary-terms/verdicts.json: a group with the
 *    reason, and the names it covers.
 * TERMS are the special words written in lower case ("ziggurat"), which no
 * scan can tell from plain English; add one here when a script uses it.
 *
 * Not read (SKIP_KEYS, and keys that are image paths): the titles, credits and
 * spoken descriptions of pictures, whose painters and museums are named beside
 * the picture itself; app settings; and Bible references.
 *
 *   npm run -s check:glossary-terms             fail on any open name
 *   ... -- list      the open names, as JSON
 *   ... -- owed      the terms given a sheet or an entry that nobody has written
 *   ... -- report    every term with its verdict, count and places, as markdown
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join, relative } from "node:path";

const ROOT = join(import.meta.dirname, "../..");
const CONTENT = join(ROOT, "content");
const VERDICTS = join(ROOT, "docs/glossary-terms/verdicts.json");

/** Special words in lower case that a newcomer may not know. */
export const TERMS = [
  "ziggurat",
  "midrash",
  "seder",
  "stele",
  "stela",
  "ossuary",
  "cuneiform",
  "papyrus",
  "codex",
  "minyan",
  "haggadah",
  "menorah",
  "ketubah",
  "synagogue",
  "minaret",
  "mikveh",
  "epistle",
  "canon",
  "apocrypha",
  "covenant",
  "exile",
  "patriarch",
  "matriarch",
  "seraphim",
  "cherubim",
  "ephod",
  "shofar",
  "lectionary",
  "liturgy",
  "creed",
  "typology",
  "sarcophagus",
  "cenotaph",
  "vizier",
  "hieroglyphs",
  "manuscript",
  "scriptorium",
  "vellum",
];

const SKIP_KEYS = new Set([
  "id",
  "path",
  "dive",
  "status",
  "kind",
  "lens",
  "src",
  "url",
  "sourceUrl",
  "image",
  "scene",
  "refs",
  "ref",
  "passage",
  "passages",
  "verses",
  "whereToRead",
  "sources",
  "source",
  "tags",
  "entity",
  "portrait",
  "license",
  "credit",
  "artist",
  "alt",
  "brief",
  "ideas",
  "idea",
  "book",
  "arc",
  "quizzes",
  "quotes",
  "place",
  "places",
  "era",
  "certainty",
  "section",
  "translation",
  "stamp",
  "sketch",
  "pictures",
  // the picture's own title and credit line, shown beside the picture
  "picture",
  // app settings and builders' notes, not reader text
  "options",
  "check",
  "checkExplorer",
  "review",
  "structure",
  "layout",
  "handoff",
  "follows",
  "by",
  "cite",
  "edition",
]);

type Text = { file: string; field: string; text: string };

function strings(v: unknown, file: string, field: string, out: Text[]) {
  if (typeof v === "string") out.push({ file, field, text: v });
  else if (Array.isArray(v))
    v.forEach((x, i) => strings(x, file, `${field}[${i}]`, out));
  else if (v && typeof v === "object")
    for (const [k, x] of Object.entries(v))
      if (!SKIP_KEYS.has(k) && !k.startsWith("/"))
        strings(x, file, field ? `${field}.${k}` : k, out);
}

const read = (p: string) => JSON.parse(readFileSync(p, "utf8"));
const jsonIn = (dir: string) =>
  readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => join(dir, f));

/** The ids under every `ideas` and `quizzes` list: "burning-bush" or "exodus/burning-bush". */
function linkedIds(
  v: unknown,
  out: { ideas: Set<string>; quizzes: Set<string> },
) {
  if (Array.isArray(v)) v.forEach((x) => linkedIds(x, out));
  else if (v && typeof v === "object")
    for (const [k, x] of Object.entries(v))
      if ((k === "ideas" || k === "quizzes") && Array.isArray(x))
        for (const id of x.filter((i) => typeof i === "string")) out[k].add(id);
      else linkedIds(x, out);
}

/** The files of the key ideas and quizzes the paths and dives link to. */
export function linkedFiles(): string[] {
  const linked = { ideas: new Set<string>(), quizzes: new Set<string>() };
  for (const dir of ["paths", "deep-dives"])
    for (const f of jsonIn(join(CONTENT, dir))) linkedIds(read(f), linked);
  const roots = ["books", "beyond"].flatMap((top) =>
    readdirSync(join(CONTENT, top)).map((name) => join(CONTENT, top, name)),
  );
  return roots.flatMap((root) =>
    (["ideas", "quizzes"] as const).flatMap((kind) => {
      const dir = join(root, kind);
      if (!existsSync(dir)) return [];
      return jsonIn(dir).filter((f) => {
        const id = basename(f, ".json");
        return (
          linked[kind].has(id) || linked[kind].has(`${basename(root)}/${id}`)
        );
      });
    }),
  );
}

/** Every reader string of the paths, the dives, their narration, and the ideas and quizzes they link to. */
export function pathTexts(): Text[] {
  const out: Text[] = [];
  for (const dir of [
    "paths",
    "paths/narration",
    "deep-dives",
    "deep-dives/narration",
  ])
    for (const f of jsonIn(join(CONTENT, dir)))
      strings(read(f), relative(ROOT, f), "", out);
  for (const f of linkedFiles()) strings(read(f), relative(ROOT, f), "", out);
  return out;
}

const fold = (s: string) =>
  s
    .replace(/[’]/g, "'")
    .replace(/'s$|'$/, "")
    .toLowerCase();

/** Everything a reader can look up, folded. */
export function glossaryNames(): Set<string> {
  const out = new Set<string>();
  const add = (n?: string) => n && out.add(fold(n));
  for (const kind of ["people", "places", "themes", "reference"])
    for (const f of jsonIn(join(CONTENT, kind))) {
      const e = read(f);
      for (const n of [
        e.name,
        e.term,
        ...(e.aliases ?? []),
        ...(e.forms ?? []),
      ])
        add(n);
    }
  for (const e of read(join(ROOT, "data/names/entities.json")))
    for (const n of [e.name, ...(e.aliases ?? [])]) add(n);
  for (const b of readdirSync(join(CONTENT, "books"))) {
    const book = read(join(CONTENT, "books", b, "book.json"));
    add(book.title);
    add(book.name);
  }
  return out;
}

const WORD =
  "\\p{Lu}[\\p{L}\\p{N}]*(?:(?:['’](?!s(?![\\p{L}]))|-)[\\p{L}\\p{N}]+)*";
const NAME = new RegExp(
  `(?<![\\p{L}\\p{N}])${WORD}(?: (?:(?:of|the|of the|ibn|ben|bar|de|van|von) |ha-)?${WORD})*['’]?`,
  "gu",
);

export type Found = {
  name: string;
  count: number;
  where: Set<string>;
  example: string;
};

/** A Bible reference written short in the prose: "(1 Kgs 8:20)", "Gen 12". */
const SHORT_REF =
  /(?<![\p{L}\p{N}])(?:[123] )?(?:Gen|Exod|Lev|Num|Deut|Josh|Judg|Sam|Kgs|Chr|Neh|Esth|Ps|Prov|Eccl|Song|Isa|Jer|Lam|Ezek|Dan|Hos|Obad|Mic|Nah|Hab|Zeph|Hag|Zech|Mal|Matt|Rom|Cor|Gal|Eph|Phil|Col|Thess|Tim|Phlm|Heb|Jas|Pet|Rev) (?=\d)/gu;

/** The names in the texts, sentence openers left out. */
export function namesIn(
  texts: { file: string; text: string }[],
): Map<string, Found> {
  const lower = new Set<string>();
  const clean = texts.map((t) => ({
    ...t,
    text: t.text
      .replace(/\[\^[^\]]+\]/g, "")
      .replace(/\*+/g, "")
      .replace(SHORT_REF, "1 "),
  }));
  for (const { text } of clean)
    for (const m of text.matchAll(/(?<![\p{L}\p{N}'’-])\p{Ll}[\p{L}'’]*/gu))
      lower.add(fold(m[0]));
  const out = new Map<string, Found>();
  for (const { file, text } of clean)
    for (const m of text.matchAll(NAME)) {
      let words = m[0].split(" ");
      const before = text.slice(0, m.index).trimEnd();
      const opens = !before || /[.!?:;“"‘(\n]$|[.!?][”’"')]+$/.test(before);
      // "In Luke", "The Talmud": what opens a sentence is not part of the name
      if (opens)
        while (words.length && lower.has(fold(words[0])))
          words = words.slice(1);
      while (
        words.length &&
        /^(of|the|ibn|ben|bar|de|van|von|ha|I|AD|BC|The|A)$/.test(words[0])
      )
        words = words.slice(1);
      while (words.length && /^(I|AD|BC)$/.test(words.at(-1)!))
        words = words.slice(0, -1);
      if (!words.length || /^I['’]/.test(words[0])) continue;
      const name = words.join(" ").replace(/['’](s)?$/u, "");
      // an initial ("C. K. Barrett"): the surname is the name
      if (/^\p{Lu}$/u.test(name)) continue;
      const hit = out.get(name);
      if (hit) {
        hit.count++;
        hit.where.add(file);
      } else
        out.set(name, {
          name,
          count: 1,
          where: new Set([file]),
          example: text.slice(
            Math.max(0, m.index - 60),
            m.index + m[0].length + 60,
          ),
        });
    }
  // lower case only: a capitalised one is a name, counted above
  for (const term of TERMS) {
    const re = new RegExp(`(?<![\\p{L}-])${term}s?(?![\\p{L}-])`, "gu");
    for (const { file, text } of clean)
      for (const m of text.matchAll(re)) {
        const hit = out.get(term);
        if (hit) {
          hit.count++;
          hit.where.add(file);
        } else
          out.set(term, {
            name: term,
            count: 1,
            where: new Set([file]),
            example: text.slice(Math.max(0, m.index - 60), m.index + 60),
          });
      }
  }
  return out;
}

/** "sheet" and "entry" are terms that earn one: `report` and `owed` say which are still to write. */
export type Verdicts = Record<
  string,
  { verdict: "sheet" | "entry" | "none"; reason: string; names: string[] }
>;

/** The names with no entry and no verdict, and the verdicts nothing uses. */
export function openTerms(
  found: Map<string, Found>,
  known: Set<string>,
  verdicts: Verdicts,
): { open: Found[]; stale: string[] } {
  const settled = new Set(
    Object.values(verdicts).flatMap((g) => g.names.map(fold)),
  );
  const has = (n: string) => known.has(fold(n)) || settled.has(fold(n));
  /** "Abraham and Moses" never joins, but "Jesus Christ" and "King David" do: every part known. */
  const covered = (name: string): boolean => {
    if (has(name)) return true;
    const words = name.split(" ");
    for (let i = words.length - 1; i > 0; i--)
      if (has(words.slice(0, i).join(" "))) {
        const rest = words
          .slice(i)
          .join(" ")
          .replace(/^((of|the) )+/, "");
        if (covered(rest)) return true;
      }
    return false;
  };
  const open = [...found.values()]
    .filter((f) => !covered(f.name))
    .sort((a, b) => b.count - a.count);
  const all = [...found.keys()].map(fold);
  const stale = Object.values(verdicts)
    .flatMap((g) => g.names)
    .filter((n) => !all.some((a) => a.includes(fold(n))));
  return { open, stale };
}

export const readVerdicts = () => read(VERDICTS) as Verdicts;

/** The names whose verdict is a sheet or an entry that no glossary file has yet. */
export function owedTerms(known: Set<string>, verdicts: Verdicts): string[] {
  return Object.values(verdicts)
    .filter((g) => g.verdict !== "none")
    .flatMap((g) => g.names)
    .filter((n) => !known.has(fold(n)));
}

/** For validate: an open name is an error, an unused verdict a warning. */
export function checkGlossaryTerms(): {
  level: "error" | "warning";
  file: string;
  path?: string;
  message: string;
}[] {
  const { open, stale } = openTerms(
    namesIn(pathTexts()),
    glossaryNames(),
    readVerdicts(),
  );
  return [
    ...open.map((f) => ({
      level: "error" as const,
      file: [...f.where][0],
      message: `"${f.name}" has no glossary entry and no verdict in docs/glossary-terms/verdicts.json: …${f.example.replace(/\s+/g, " ")}…`,
    })),
    ...stale.map((n) => ({
      level: "warning" as const,
      file: relative(ROOT, VERDICTS),
      message: `"${n}" has a verdict but no Path or dive says it`,
    })),
  ];
}

/** The report: every term, its verdict, how often and where it is said. */
function report(): string {
  const found = [...namesIn(pathTexts()).values()];
  const known = glossaryNames();
  const verdicts = readVerdicts();
  const short = (f: string) =>
    f.replace(/^content\//, "").replace(/\.json$/, "");
  const out: string[] = [];
  for (const [key, g] of Object.entries(verdicts)) {
    out.push(`## ${key}: ${g.verdict} (${g.names.length})`, "", g.reason, "");
    out.push("| Term | Said | Where | State |", "| --- | --- | --- | --- |");
    const rows = g.names.map((name) => {
      const re = new RegExp(
        `(?<![\\p{L}])${fold(name).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`,
        "u",
      );
      const hits = found.filter((f) => re.test(fold(f.name)));
      const where = [...new Set(hits.flatMap((h) => [...h.where].map(short)))];
      const state =
        g.verdict === "none"
          ? "none"
          : known.has(fold(name))
            ? "written"
            : "to write";
      return { name, n: hits.reduce((a, h) => a + h.count, 0), where, state };
    });
    for (const r of rows.sort((a, b) => b.n - a.n))
      out.push(`| ${r.name} | ${r.n} | ${r.where.join(", ")} | ${r.state} |`);
    out.push("");
  }
  return out.join("\n");
}

if (import.meta.filename === process.argv[1]) {
  const mode = process.argv[2];
  if (mode === "list")
    console.log(
      JSON.stringify(
        openTerms(
          namesIn(pathTexts()),
          glossaryNames(),
          readVerdicts(),
        ).open.map((f) => ({ ...f, where: [...f.where] })),
        null,
        1,
      ),
    );
  else if (mode === "report") console.log(report());
  else if (mode === "owed")
    console.log(owedTerms(glossaryNames(), readVerdicts()).join("\n"));
  else {
    const issues = checkGlossaryTerms();
    for (const i of issues)
      console.log(`${i.level === "error" ? "✗" : "!"} ${i.file}: ${i.message}`);
    const errors = issues.filter((i) => i.level === "error").length;
    console.log(`${errors} name(s) with no glossary entry or verdict`);
    if (errors) process.exit(1);
  }
}
