/**
 * check:named-scholars (named-scholar-sweep, 2026-12-16). Every line of
 * reader prose that names a scholar or a writer ("Hayes argues...",
 * "according to Rashi") must cite a page where that person says it.
 *
 * The scan finds each sentence in content/ that names someone outside the
 * Bible: a known source author (from the sources files), or any capitalised
 * name before an attribution verb ("X argues", "X notes") that isn't a Bible
 * person, place or book. For each it lists the sources in reach: footnotes in
 * the same paragraph, then the file's claims, with the ones whose author or
 * title carries the name first.
 *
 * docs/named-scholars/verdicts/<unit>.json keeps each line's checked
 * verdict (a unit is a book, or a folder or file under content/), keyed by
 * file and the sentence's hash, so a line changed after its check counts as
 * new. Verdicts: ok (a cited page names the person and backs the line),
 * fixed (a writer changed the line or its source; open until a fresh agent
 * passes it with verify), not-a-scholar (no attribution: a Bible figure, a
 * place, a historical actor in a plain history line with its own source).
 *
 *   npm run -s check:named-scholars                  fail on any open line
 *   ... -- open <unit> [<unit>...]                   the open lines, as JSON
 *   ... -- mark <key> ok|fixed|not-a-scholar --sources a,b --note "..."
 *   ... -- verify <key> ok|fail --note "..."
 *   ... -- prune | totals | list
 */
import { createHash } from "node:crypto";
import {
  existsSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join, relative } from "node:path";

const ROOT = join(import.meta.dirname, "../..");
const CONTENT = join(ROOT, "content");
const OUT = join(ROOT, "docs/named-scholars");

type Source = { id: string; title?: string; author?: string };
export type Line = {
  key: string;
  file: string;
  field: string;
  sentence: string;
  names: string[];
  /** Sources in reach whose author or title carries a name. */
  naming: string[];
  /** Every other source in reach (paragraph footnotes, then claims). */
  others: string[];
};
type Verdict = {
  sentence: string;
  names: string[];
  verdict: "ok" | "fixed" | "not-a-scholar";
  sources: string[];
  note: string;
  /** A fresh agent's check of a fix. */
  verified?: { ok: boolean; note: string };
};

// Folders that hold Bible text, audio cues, data or the sources themselves.
const SKIP_DIRS = new Set([
  "speech",
  "speech-kjv",
  "cues",
  "chapters",
  "sources",
  "dev",
  "art",
  "quizzes",
]);
const SKIP_FILES = new Set(["sources.json", "verses.json", "path-scenes.json"]);
// Keys whose strings are not reader prose.
const SKIP_KEYS = new Set([
  "id",
  "src",
  "url",
  "sourceUrl",
  "image",
  "scene",
  "brief",
  "refs",
  "sources",
  "tags",
  "entity",
  "portrait",
  "license",
  "credit",
  "alt",
]);

const VERBS =
  "argues|argued|notes|noted|suggests|suggested|writes|wrote|observes|observed|points out|pointed out|thinks|thought|believes|believed|contends|proposes|proposed|claims|claimed|insists|insisted|reckons|reckoned|maintains|concludes|concluded|holds|held|calls|called|reads|translates|translated|dates|dated|sees|saw|counts|counted|explains|explained|traces|links|compares|contrasts|describes|described|says|said|records|recorded|reports|reported|comments|commented|remarks|remarked|identifies|identified|places|placed|takes|took";

const ORG =
  /wikipedia|contributors|committee|museum|society|university|church|council|conference|press|bible hub|sefaria|encyclop|talmud|mishnah|targum|commentary|confessions|assembly|translators|national|boundless|editors|library|institute|foundation|britannica|staff|team|project|series|bible|orthodoxwiki|eds\.|editor|translation/i;

// Words that open sentences or end author strings but name nobody.
const NOT_NAMES = new Set(
  "Testament Today Branch Who Nations August Younger Assyrian Scriptures Very His Whoever News Believe Prince Church Encyclopedia Levites Norman XVI XII III VII BSB Commentary Chinese Wikipedia Federation Unknown You America Synod Literature Legend Radiocarbon Ten Elder Egyptian Chronicle Two What Another Scribes Write First Leaders Mesopotamian Judaism Commission Israelites Fifty Catholic Babylonians These Learning Quick Officials Various Advocate Night Amalekite Persian Talk East Vision Someone Other Dates Bibles Sages Message Pope Anabaptists We St Separate English Creed Arians Word Hallelujah Catechism Nobody Schools Expositor Their Him Beatitude Moabitess Week Vulgate Dispersion Confession Babylonian Tyrian Wars Phoenicians Museum Priests Several Queens Women Worship High Rebels Work Group Dutch Usually Germany Italy Portugal Spanish Britain Wales Kent Talmud Mishnah Judaica Britannica Chronicler Danites Pharisees Assyrians Geneva Venice Manchester Malay Cretan Circumcision Supersessionism Esdras Qumran Persian-era Hammurabi Shigionoth Gittith Alamoth Sheminith Ketuvim Tachanun Shavuot Delphi Priene Euphrates Tishbite Sinaiticus Martyr Gaon".split(
    " ",
  ),
);

function loadSources(): Map<string, Source> {
  const all: Source[] = JSON.parse(
    readFileSync(join(CONTENT, "sources.json"), "utf8"),
  );
  for (const f of readdirSync(join(CONTENT, "sources")))
    all.push(...JSON.parse(readFileSync(join(CONTENT, "sources", f), "utf8")));
  return new Map(all.map((s) => [s.id, s]));
}

/** Surnames and single names of every person who authored a source. */
function scholarNames(sources: Map<string, Source>): Set<string> {
  const names = new Set<string>();
  const given = new Set<string>();
  for (const s of sources.values()) {
    const a = (s.author ?? "")
      .replace(/\(.*?\)/g, "")
      .replace(/,? (trans|translated|ed)\b.*$/i, "");
    for (const person of a.split(/,| and |;/)) {
      const p = person.trim();
      if (!p || ORG.test(p)) continue;
      const words = p.split(/\s+/).filter((w) => /^[A-Z][\p{L}'-]+$/u.test(w));
      const last = words.at(-1);
      // "Augustine of Hippo", "Irenaeus of Lyon": the first name is the name.
      const name = / of /.test(p) ? words[0] : last;
      if (name && name.length > 3) names.add(name);
      if (words.length > 1 && !/ of /.test(p))
        for (const w of words.slice(0, -1)) given.add(w);
    }
  }
  // A token that is also someone's given name ("Richard", "Matthew") or a
  // plain word an author string happened to end on is no name on its own.
  for (const g of [...given, ...NOT_NAMES]) names.delete(g);
  return names;
}

/** Names that belong to the Bible itself: people, places, books, God. */
function bibleNames(): Set<string> {
  const out = new Set([
    "God",
    "Jesus",
    "Christ",
    "Lord",
    "LORD",
    "Spirit",
    "Scripture",
    "Bible",
    "Torah",
    "Law",
    "Gospel",
    "Gospels",
    "He",
    "She",
    "It",
    "They",
    "This",
    "That",
    "The",
    "One",
    "Each",
    "Here",
    "There",
    "Myrtle",
    "Some",
    "Many",
    "Others",
    "Most",
    "Both",
    "Jews",
    "Christians",
    "Israel",
    "Judah",
    "Greek",
    "Hebrew",
    "Aramaic",
    "Latin",
    "Septuagint",
    "Tradition",
    "Jewish",
    "Christian",
    "Rabbis",
    "Psalm",
    "Psalms",
    "Proverbs",
    "Revelation",
    "Acts",
    "Song",
    "Wisdom",
    "Prophets",
    "Writings",
    "Teacher",
    "Preacher",
    "Satan",
    "Messiah",
    "Lamb",
    "Son",
    "Father",
    "Holy",
    "Apostle",
    "King",
    "Queen",
    "Pharaoh",
    "Caesar",
    "Emperor",
    "Herod",
  ]);
  for (const dir of ["people", "places"])
    for (const f of readdirSync(join(CONTENT, dir))) {
      const e = JSON.parse(readFileSync(join(CONTENT, dir, f), "utf8"));
      for (const n of [e.name, ...(e.aliases ?? [])])
        if (typeof n === "string") for (const w of n.split(/\s+/)) out.add(w);
    }
  for (const b of readdirSync(join(CONTENT, "books"))) {
    const e = JSON.parse(
      readFileSync(join(CONTENT, "books", b, "book.json"), "utf8"),
    );
    for (const w of String(e.name ?? e.title ?? "").split(/\s+/)) out.add(w);
  }
  return out;
}

const CITE = /\[\^([a-z0-9-]+)\]/g;

function sentences(p: string): string[] {
  return p.split(/(?<=[.?!”"])\s+(?=[A-Z“"(])/).filter(Boolean);
}

function walk(dir: string, files: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) {
      if (!SKIP_DIRS.has(f)) walk(p, files);
    } else if (f.endsWith(".json") && !SKIP_FILES.has(f)) files.push(p);
  }
  return files;
}

/**
 * Every reader string in a file, with its path and the sources in its reach:
 * those of the nearest enclosing object that cites any (a claim, a reception
 * entry, an event), so a line in one entry of a long list is not credited
 * with another entry's sources.
 */
function strings(
  v: unknown,
  path: string,
  reach: string[],
  out: [string, string, string[]][],
) {
  if (typeof v === "string") out.push([path, v, reach]);
  else if (Array.isArray(v))
    v.forEach((x, i) => strings(x, `${path}[${i}]`, reach, out));
  else if (v && typeof v === "object") {
    const own = [...fileSources(v)];
    const here = own.length ? own : reach;
    for (const [k, x] of Object.entries(v))
      if (!SKIP_KEYS.has(k)) strings(x, path ? `${path}.${k}` : k, here, out);
  }
}

/** Source ids the file cites anywhere (claims, positions, footnotes). */
function fileSources(v: unknown, out = new Set<string>()): Set<string> {
  if (typeof v === "string") for (const m of v.matchAll(CITE)) out.add(m[1]);
  else if (Array.isArray(v)) v.forEach((x) => fileSources(x, out));
  else if (v && typeof v === "object")
    for (const [k, x] of Object.entries(v)) {
      if (k === "sources" && Array.isArray(x))
        x.forEach((id) => typeof id === "string" && out.add(id));
      else fileSources(x, out);
    }
  return out;
}

export function scan(): Line[] {
  const sources = loadSources();
  const known = scholarNames(sources);
  const bible = bibleNames();
  for (const n of bible) known.delete(n);
  const NAME =
    "[A-Z][\\p{L}'’-]+(?: (?:ibn|ben|de|von|van|of) [A-Z][\\p{L}'-]+| [A-Z][\\p{L}'-]+)*";
  const attrib = new RegExp(
    `(?:^|[^\\p{L}])(${NAME})(?:,[^,]{1,60},)? (?:${VERBS})\\b`,
    "gu",
  );
  const according = new RegExp(`[Aa]ccording to (?:the )?(${NAME})`, "gu");
  const knownRe = new RegExp(
    `\\b(${[...known].map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?:'s|’s)?\\b`,
    "gu",
  );

  const lines: Line[] = [];
  for (const file of walk(CONTENT)) {
    const rel = relative(ROOT, file);
    const data = JSON.parse(readFileSync(file, "utf8"));
    const found: [string, string, string[]][] = [];
    strings(data, "", [], found);
    for (const [field, text, all] of found) {
      const paraCites = [...text.matchAll(CITE)].map((m) => m[1]);
      for (const raw of sentences(text)) {
        const s = raw.replace(/\s*\[\^[a-z0-9-]+\]/g, "");
        const names = new Set<string>();
        for (const re of [attrib, according])
          for (const m of s.matchAll(re)) {
            const words = m[1].split(" ");
            if (
              words.some(
                (w) => bible.has(w.replace(/['’]s$/, "")) || NOT_NAMES.has(w),
              )
            )
              continue;
            if (
              m.index === 0 &&
              re === attrib &&
              !known.has(words.at(-1)!) &&
              words.length === 1
            ) {
              // A lone capitalised word opening a sentence ("Scholars note")
              // is a name only when it is a known author.
              if (
                !/^[A-Z][a-z]+$/.test(words[0]) ||
                /^(Scholars|Readers|Critics|Commentators|Historians|Interpreters|Christians|Jews|Rabbis|Others|Some|Many|Later|Early|Ancient|Modern)$/.test(
                  words[0],
                )
              )
                continue;
            }
            names.add(words.at(-1)!.replace(/['’]s$/, ""));
          }
        for (const m of s.matchAll(knownRe)) names.add(m[1]);
        if (!names.size) continue;
        const reach = [...new Set([...paraCites, ...all])];
        const naming = reach.filter((id) => {
          const src = sources.get(id);
          const hay = `${src?.author ?? ""} ${src?.title ?? ""} ${id}`;
          return [...names].some((n) =>
            hay.toLowerCase().includes(n.toLowerCase()),
          );
        });
        lines.push({
          key: `${rel}#${createHash("sha1").update(s).digest("hex").slice(0, 10)}`,
          file: rel,
          field,
          sentence: s,
          names: [...names],
          naming,
          others: reach.filter((id) => !naming.includes(id)),
        });
      }
    }
  }
  return lines;
}

/** The unit a file belongs to: its book, or its top folder or file under content/. */
export function unitOf(file: string): string {
  const p = file.split("/");
  return p[1] === "books" ? p[2] : p[1].replace(/\.json$/, "");
}

const VDIR = join(OUT, "verdicts");
const vfile = (unit: string) => join(VDIR, `${unit}.json`);
function readUnit(unit: string): Record<string, Verdict> {
  return existsSync(vfile(unit))
    ? JSON.parse(readFileSync(vfile(unit), "utf8"))
    : {};
}
function writeUnit(unit: string, v: Record<string, Verdict>) {
  const sorted = Object.fromEntries(
    Object.entries(v).sort(([a], [b]) => a.localeCompare(b)),
  );
  writeFileSync(vfile(unit), JSON.stringify(sorted, null, 2) + "\n");
}
function readAll(): Record<string, Verdict> {
  if (!existsSync(VDIR)) return {};
  return Object.assign(
    {},
    ...readdirSync(VDIR).map((f) => readUnit(f.replace(/\.json$/, ""))),
  );
}
/** A line still needs work: no verdict, or a fix no fresh agent has passed. */
const isOpen = (v: Verdict | undefined) =>
  !v || (v.verdict === "fixed" && v.verified?.ok !== true);

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : undefined;
}

function main() {
  const [cmd, ...rest] = process.argv
    .slice(2)
    .filter(
      (a, i, all) => !a.startsWith("--") && !all[i - 1]?.startsWith("--"),
    );
  const lines = scan();
  const byKey = new Map(lines.map((l) => [l.key, l]));

  if (cmd === "open") {
    // open <unit> [<unit>...]: the lines in those units that still need work.
    const verdicts = readAll();
    const out = lines
      .filter((l) => rest.includes(unitOf(l.file)) && isOpen(verdicts[l.key]))
      .map((l) => ({ ...l, verdict: verdicts[l.key] }));
    console.log(JSON.stringify(out, null, 2));
    return;
  }
  if (cmd === "mark") {
    // mark <key> ok|fixed|not-a-scholar --sources a,b --note "..."
    const [key, verdict] = rest;
    const line = byKey.get(key);
    if (!line)
      throw new Error(
        `No line ${key} now; run open again for the current keys.`,
      );
    if (!["ok", "fixed", "not-a-scholar"].includes(verdict))
      throw new Error(`Verdict is ok, fixed or not-a-scholar.`);
    const note = arg("--note");
    if (!note) throw new Error("--note says what you opened and saw.");
    const sources = (arg("--sources") ?? "").split(",").filter(Boolean);
    if (verdict !== "not-a-scholar" && !sources.length)
      throw new Error("--sources names the source ids that back it.");
    const unit = unitOf(line.file);
    const v = readUnit(unit);
    v[key] = {
      sentence: line.sentence,
      names: line.names,
      verdict: verdict as Verdict["verdict"],
      sources,
      note,
    };
    writeUnit(unit, v);
    console.log(`${key}: ${verdict}`);
    return;
  }
  if (cmd === "verify") {
    // verify <key> ok|fail --note "...": a fresh agent's check of a fix.
    const [key, result] = rest;
    const unit = unitOf(key.split("#")[0]);
    const v = readUnit(unit);
    if (v[key]?.verdict !== "fixed")
      throw new Error(`${key} has no fixed verdict to verify.`);
    v[key].verified = { ok: result === "ok", note: arg("--note") ?? "" };
    writeUnit(unit, v);
    console.log(`${key}: verified ${result}`);
    return;
  }
  if (cmd === "prune") {
    // Drop verdicts whose sentence is gone (rewritten lines get new keys).
    let dropped = 0;
    if (existsSync(VDIR))
      for (const f of readdirSync(VDIR)) {
        const unit = f.replace(/\.json$/, "");
        const v = readUnit(unit);
        for (const k of Object.keys(v))
          if (!byKey.has(k)) {
            delete v[k];
            dropped++;
          }
        writeUnit(unit, v);
      }
    console.log(`pruned ${dropped} verdicts for lines that are gone`);
    return;
  }
  if (cmd === "list") {
    writeFileSync(
      join(OUT, "lines.json"),
      JSON.stringify(lines, null, 2) + "\n",
    );
    const named = lines.filter((l) => l.naming.length).length;
    console.log(
      `${lines.length} lines name a scholar; ${named} cite a source carrying the name, ${lines.length - named} don't.`,
    );
    return;
  }
  if (cmd === "totals") {
    const verdicts = readAll();
    const units = new Map<string, Record<string, number>>();
    for (const l of lines) {
      const u = units.get(unitOf(l.file)) ?? {};
      const v = verdicts[l.key];
      const k = isOpen(v) ? "open" : v!.verdict;
      u[k] = (u[k] ?? 0) + 1;
      units.set(unitOf(l.file), u);
    }
    for (const [u, c] of units) console.log(u.padEnd(18), JSON.stringify(c));
    return;
  }

  const verdicts = readAll();
  const open = lines.filter((l) => isOpen(verdicts[l.key]));
  if (open.length) {
    for (const l of open.slice(0, 10))
      console.error(
        `${l.key}  ${l.names.join(", ")}: ${l.sentence.slice(0, 120)}`,
      );
    console.error(
      `\nnamed-scholars: ${open.length} of ${lines.length} lines that name a scholar have no checked verdict. ` +
        "Cite a page where the scholar says it, or drop the name (docs/named-scholars/README.md).",
    );
    process.exit(1);
  }
  console.log(
    `named-scholars: all ${lines.length} lines that name a scholar are checked.`,
  );
}

if (
  import.meta.filename === process.argv[1] ||
  process.argv[1]?.endsWith("named-scholars.ts")
)
  main();
