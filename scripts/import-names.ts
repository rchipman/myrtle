/**
 * Imports the open name and place datasets (kept verbatim in data/third-party/)
 * into a complete index of who and where is in every verse, for the Bible
 * reader's underlines and X-ray (docs/plans/bible-reader.md).
 *
 *   data/third-party/stepbible-tipnr/tipnr.txt.gz          STEPBible TIPNR (CC BY 4.0)
 *   data/third-party/openbible-geocoding/ancient.jsonl.gz   OpenBible.info geocoding (CC BY 4.0)
 *   data/third-party/openbible-crossrefs/cross-references.zip  OpenBible.info cross-references (CC BY 4.0)
 *
 * Output (deterministic, committed; re-run with `npm run import:names`):
 *   data/names/index.json         sources, checksums, counts, what was dropped
 *   data/names/entities.json      every person, place, group, being and other name:
 *                                 { id, tipnr, kind, name, aliases, ... } one per line
 *   data/names/verses/<OSIS>.json { "<chapter>": { "<verse>": [entity id, …] } }
 *   data/names/links.json         Myrtle entity id → index id, for our own people and places
 *   data/xrefs/<OSIS>.json        { "<chapter>.<verse>": [[target OSIS ref, votes], …] }
 *
 * Ids are the name in kebab case ("abraham"), with the first verse added when
 * names are shared ("mary-acts-12-12"). Places take coordinates and a
 * confidence from OpenBible.info where it identifies them, otherwise TIPNR's
 * own map point, marked uncertain. Hand-written content in content/ is never
 * touched: links.json maps it onto the index.
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import verseIndex from "../data/bible/bsb/index.json";
import { BOOKS } from "../src/lib/bible/books";
import { expandRef, parseRef } from "../src/lib/bible/reference";
import { loadContentOrThrow } from "../src/lib/content/load";

const ROOT = join(import.meta.dirname, "..");
const THIRD = join(ROOT, "data/third-party");
const COUNTS = verseIndex.chapters as Record<string, number[]>;

/** STEPBible's book codes, in the same (English Bible) order as BOOKS. */
const STEP_CODES =
  "Gen Exo Lev Num Deu Jos Jdg Rut 1Sa 2Sa 1Ki 2Ki 1Ch 2Ch Ezr Neh Est Job Psa Pro Ecc Sng Isa Jer Lam Ezk Dan Hos Jol Amo Oba Jon Mic Nam Hab Zep Hag Zec Mal Mat Mrk Luk Jhn Act Rom 1Co 2Co Gal Eph Php Col 1Th 2Th 1Ti 2Ti Tit Phm Heb Jas 1Pe 2Pe 1Jn 2Jn 3Jn Jud Rev".split(
    " ",
  );
export const STEP_TO_OSIS = new Map(
  STEP_CODES.map((c, i) => [c, BOOKS[i].osis]),
);

export type Kind = "person" | "place" | "group" | "being" | "other";
export type Confidence = "certain" | "likely" | "uncertain" | "unknown";

export type NameEntity = {
  id: string;
  /** TIPNR's unique name, e.g. "Abraham@Gen.11.26". */
  tipnr: string;
  kind: Kind;
  name: string;
  aliases: string[];
  gender?: "male" | "female";
  /** TIPNR's one-line description ("Man living at the time of the Patriarchs"). */
  about?: string;
  /** TIPNR's brief article line. */
  brief?: string;
  original?: {
    lang: "hebrew" | "aramaic" | "greek";
    text: string;
    strong: string;
  };
  tribe?: string;
  family?: {
    parents?: string[];
    siblings?: string[];
    partners?: string[];
    offspring?: string[];
  };
  /** Verses that name it (after versification checks). */
  count: number;
  first?: string;
  location?: {
    lat: number;
    lon: number;
    confidence: Confidence;
    source: "openbible" | "tipnr";
    /** Other proposed sites (OpenBible), when scholars disagree. */
    alternatives?: number;
  };
};

type Raw = {
  key: string;
  head: string[];
  subs: string[][];
  brief?: string;
};

const sha256 = (buf: Buffer) => createHash("sha256").update(buf).digest("hex");

/** "Abraham@Gen.11.26-1Pe=H0085" or "Abram|Abraham@Gen.11.26-1Pe" → "Abraham@Gen.11.26". */
export function tipnrKey(field: string): string {
  const unique = field.split("=")[0].split("|").pop()!.trim();
  return unique.replace(/-[^@.]*$/, "").replace(/\(\?\)$/, "");
}

export function parseTipnr(text: string): Raw[] {
  const out: Raw[] = [];
  let cur: Raw | undefined;
  let afterMarker = false;
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith("$========== ")) {
      afterMarker = !line.includes("EXCLUDED");
      cur = undefined;
      continue;
    }
    const f = line.split("\t");
    if (afterMarker) {
      afterMarker = false;
      if (f[0].includes("@")) {
        cur = { key: tipnrKey(f[0]), head: f, subs: [] };
        out.push(cur);
      }
      continue;
    }
    if (!cur) continue;
    if (line.startsWith("– ") && !line.startsWith("– Total")) cur.subs.push(f);
    else if (line.startsWith("@Brief=")) cur.brief = line.slice(7).trim();
  }
  return out;
}

/**
 * TIPNR verse lists ("Exo.7.10a; Exo.7.10b; Num.13.8,16") → OSIS verse ids.
 * The letter marks a second mention in one verse; LXX-only refs are dropped.
 * TIPNR numbers verses as English Bibles do, with a psalm's title as verse 0.
 */
export function parseRefs(list: string): string[] {
  const out: string[] = [];
  let last: [string, string] | undefined;
  for (const raw of list.split(/[;,]/)) {
    const t = raw.trim();
    if (!t) continue;
    const full = t.match(/^([1-3]?[A-Za-z]{2,3})\.(\d+)\.(\d+)[a-z]?$/);
    if (full) {
      const osis = STEP_TO_OSIS.get(full[1]);
      if (!osis) {
        last = undefined;
        continue;
      }
      last = [osis, full[2]];
      // Verse 0 is a psalm's title, which the BSB prints inside verse 1.
      out.push(`${osis}.${Number(full[2])}.${Math.max(1, Number(full[3]))}`);
      continue;
    }
    const verseOnly = t.match(/^(\d+)[a-z]?$/);
    if (verseOnly && last)
      out.push(`${last[0]}.${Number(last[1])}.${Number(verseOnly[1])}`);
  }
  return out;
}

export const verseExists = (ref: string) => {
  const [b, c, v] = ref.split(".");
  const n = COUNTS[b]?.[Number(c) - 1];
  return n !== undefined && Number(v) >= 1 && Number(v) <= n;
};

/** Bible order for OSIS verse ids. */
const BOOK_ORDER = new Map(BOOKS.map((b, i) => [b.osis, i]));
export const byVerse = (a: string, b: string) => {
  const [ab, ac, av] = a.split(".");
  const [bb, bc, bv] = b.split(".");
  return (
    BOOK_ORDER.get(ab)! - BOOK_ORDER.get(bb)! ||
    Number(ac) - Number(bc) ||
    Number(av) - Number(bv)
  );
};

const kebab = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** "Moriah_Mount@Gen.22.2" → "Mount Moriah"; "Red_Sea" → "Red Sea". */
export function displayName(key: string): string {
  const n = key.split("@")[0].replace(/\s+/g, " ").trim();
  const m = n.match(
    /^(.+)_(Mount|Valley|Sea|Gate|Wilderness|Wall|Plains|Brook|River|Pool|Tower|Spring|Desert|Hill|Festival)$/,
  );
  if (m) {
    const [, place, what] = m;
    const name = place.replace(/_/g, " ");
    if (what === "Mount")
      return name === "Olives" ? "Mount of Olives" : `Mount ${name}`;
    if (what === "Wilderness" || what === "Festival" || what === "Plains") {
      return `${what === "Wilderness" ? "Wilderness" : what} of ${name}`;
    }
    if (what === "Sea" && /^(Galilee|Tiberias)$/.test(name))
      return `Sea of ${name}`;
    return `${name} ${what}`;
  }
  return n.replace(/_/g, " ");
}

function kindOf(type: string): Kind {
  switch (type.trim()) {
    case "Male":
    case "Female":
      return "person";
    case "Place":
      return "place";
    case "Group":
      return "group";
    case "Supernatural":
      return "being";
    default:
      return "other";
  }
}

const splitKeys = (field = "") =>
  field
    .split(/[,+]/)
    .map((s) => s.trim())
    .filter((s) => s.includes("@"))
    .map(tipnrKey);

/** Map a geocoding score (OpenBible's time-weighted confidence, out of 1000). */
export function confidenceFor(score: number): Confidence {
  if (score >= 900) return "certain";
  if (score >= 500) return "likely";
  if (score > 0) return "uncertain";
  return "unknown";
}

type Geo = {
  friendly_id: string;
  linked_data?: Record<string, { id?: string }>;
  identifications?: Array<{
    score: { time_total: number };
    resolutions?: Array<{ lonlat?: string }>;
  }>;
};

function main() {
  const tipnrBuf = gunzipSync(
    readFileSync(join(THIRD, "stepbible-tipnr/tipnr.txt.gz")),
  );
  const geoBuf = gunzipSync(
    readFileSync(join(THIRD, "openbible-geocoding/ancient.jsonl.gz")),
  );
  const xrefZip = join(THIRD, "openbible-crossrefs/cross-references.zip");
  const xrefBuf = execFileSync(
    "unzip",
    ["-p", xrefZip, "cross_references.txt"],
    {
      maxBuffer: 64 << 20,
    },
  );

  // ---------- TIPNR ----------
  const raws = parseTipnr(tipnrBuf.toString("utf8"));
  const dropped = { outsideVersification: 0, unknownBook: 0 };
  /** Verses per record, and the verses named with each sub-line's form. */
  const refsOf = new Map<string, string[]>();
  const formRefs = new Map<string, Map<string, string[]>>();
  for (const r of raws) {
    const all = new Set<string>();
    const forms = new Map<string, string[]>();
    for (const s of r.subs) {
      const list = s[4] ?? "";
      dropped.unknownBook += list
        .split(/[;,]/)
        .filter((t) => /^\s*(LXX|etc)/.test(t)).length;
      const form = s[1]?.includes("|") ? s[1].split("|")[0].trim() : "";
      for (const ref of parseRefs(list)) {
        if (!verseExists(ref)) {
          dropped.outsideVersification++;
          continue;
        }
        all.add(ref);
        forms.set(form, [...(forms.get(form) ?? []), ref]);
      }
    }
    refsOf.set(r.key, [...all].sort(byVerse));
    formRefs.set(r.key, forms);
  }

  const entities: NameEntity[] = raws.map((r) => {
    const h = r.head;
    const kind = kindOf(h[8] ?? "");
    const refs = refsOf.get(r.key)!;
    const name = displayName(r.key);
    // The text often names a mountain alone ("the land of Moriah").
    const bare =
      /_Mount@/.test(r.key) && !name.startsWith("Mount of")
        ? [r.key.split("_Mount@")[0].replace(/_/g, " ")]
        : [];
    const aliases = [
      ...new Set([
        ...r.subs
          .filter((s) => !/alt\.? (meaning|Tags)/.test(s[0]))
          .map((s) => (s[1]?.includes("|") ? s[1].split("|")[0].trim() : ""))
          .map(displayName),
        ...bare,
      ]),
    ].filter((a) => a && a !== name);
    const named = r.subs.find((s) => /«.+=/.test(s[2] ?? ""));
    const e: NameEntity = {
      id: r.key,
      tipnr: r.key,
      kind,
      name,
      aliases,
      count: refs.length,
    };
    if (h[8]?.trim() === "Male") e.gender = "male";
    if (h[8]?.trim() === "Female") e.gender = "female";
    if (kind !== "place" && h[1]?.trim()) e.about = h[1].trim();
    if (r.brief) e.brief = r.brief;
    if (named) {
      const [strong, word] = named[2].split("«")[1].split("=");
      e.original = {
        lang: strong.startsWith("G")
          ? "greek"
          : named[0].includes("Aramaic")
            ? "aramaic"
            : "hebrew",
        text: word.split(",")[0].trim(),
        strong: named[2].split("«")[0],
      };
    }
    if (kind === "person") {
      const tribe = h[6]?.trim();
      if (tribe && tribe !== ">") e.tribe = tribe;
      const family = {
        parents: splitKeys(h[2]),
        siblings: splitKeys(h[3]),
        partners: splitKeys(h[4]),
        offspring: splitKeys(h[5]),
      };
      const kept = Object.fromEntries(
        Object.entries(family).filter(([, v]) => v.length),
      );
      if (Object.keys(kept).length) e.family = kept;
    }
    if (kind === "place") {
      const m = (h[4] ?? "").match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
      if (m && Number(m[1]) !== 0)
        e.location = {
          lat: Number(m[1]),
          lon: Number(m[2]),
          confidence: "uncertain",
          source: "tipnr",
        };
    }
    if (refs.length) e.first = refs[0];
    return e;
  });

  // Eponyms: TIPNR files a tribe or nation under its ancestor (every
  // "Israel" in Kings is Jacob). Split each into the man, in Genesis and
  // Exodus 1, and the people after him.
  const splits: NameEntity[] = [];
  for (const e of entities) {
    if (e.kind !== "person") continue;
    const eponym =
      EPONYMS[e.tipnr] ??
      (/^(Jacob|Joseph)'s son\b/.test(e.about ?? "") ? {} : undefined);
    if (!eponym) continue;
    const forms = formRefs.get(e.tipnr)!;
    const personal = new Set(
      eponym.personForm ? (forms.get(eponym.personForm) ?? []) : [],
    );
    const byHand = new Set(eponym.personRefs ?? []);
    const isMan = (ref: string) =>
      personal.has(ref) ||
      byHand.has(ref) ||
      ref.startsWith("Gen.") ||
      /^Exod\.1\.[1-6]$/.test(ref);
    const refs = refsOf.get(e.tipnr)!;
    const people = refs.filter((r) => !isMan(r));
    if (people.length < 10) continue;
    const man = refs.filter(isMan);
    const key = `${e.tipnr}#people`;
    const name = eponym.people ?? e.name;
    splits.push({
      id: key,
      tipnr: key,
      kind: "group",
      name,
      aliases: eponym.peopleAliases ?? [],
      about:
        eponym.about ?? `The tribe descended from ${eponym.person ?? e.name}`,
      count: people.length,
      first: people[0],
    });
    refsOf.set(key, people);
    refsOf.set(e.tipnr, man);
    e.count = man.length;
    e.first = man[0];
    if (eponym.person) {
      e.aliases = [e.name, ...e.aliases.filter((a) => a !== eponym.person)];
      e.name = eponym.person;
    }
    e.aliases = e.aliases.filter(
      (a) => !(eponym.dropAliases ?? []).includes(a),
    );
  }
  entities.push(...splits);

  // Ids: the name in kebab case. When a name is shared, the most-named one
  // keeps it and the rest add their first verse.
  const groups = new Map<string, NameEntity[]>();
  for (const e of entities) {
    const base = kebab(e.name);
    groups.set(base, [...(groups.get(base) ?? []), e]);
  }
  const used = new Set<string>();
  for (const [base, list] of [...groups].sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    const sorted = [...list].sort(
      (a, b) => b.count - a.count || a.tipnr.localeCompare(b.tipnr),
    );
    sorted.forEach((e, i) => {
      const where = (e.first ?? e.tipnr.split("@")[1] ?? "").replace(
        /[a-z]$/,
        "",
      );
      let id = i === 0 ? base : `${base}-${kebab(where)}`;
      if (e.tipnr.endsWith("#people") && i > 0) id = `${base}-people`;
      while (used.has(id)) id += "-2";
      used.add(id);
      e.id = id;
    });
  }
  const idOf = new Map(entities.map((e) => [e.tipnr, e.id]));
  const ids = (keys: string[] = []) =>
    keys.map((k) => idOf.get(k)).filter((x): x is string => !!x);
  for (const e of entities)
    if (e.family)
      e.family = Object.fromEntries(
        Object.entries(e.family)
          .map(([k, v]) => [k, ids(v)])
          .filter(([, v]) => v.length),
      );
  entities.sort((a, b) => a.id.localeCompare(b.id));
  const byKey = new Map(entities.map((e) => [e.tipnr, e]));

  // ---------- OpenBible geocoding ----------
  const places = entities.filter((e) => e.kind === "place");
  const refSet = new Map(
    places.map((p) => [p.tipnr, new Set(refsOf.get(p.tipnr))]),
  );
  const bestScore = new Map<string, number>();
  let geoLinked = 0;
  const geoUnlinked: string[] = [];
  for (const line of geoBuf.toString("utf8").split("\n")) {
    if (!line.trim()) continue;
    const g = JSON.parse(line) as Geo;
    const keys = Object.values(g.linked_data ?? {})
      .map((v) => v?.id)
      .filter((id): id is string => typeof id === "string" && id.includes("@"));
    let target: NameEntity | undefined;
    for (const k of keys) {
      target = byKey.get(k);
      if (target?.kind === "place") break;
      // An older TIPNR key: same name, and the place is named in that verse.
      const [nm, ref] = k.split("@");
      const osisRef = parseRefs(ref)[0];
      target = places.find(
        (p) =>
          (p.tipnr.split("@")[0] === nm ||
            p.aliases.includes(nm.replace(/_/g, " "))) &&
          !!osisRef &&
          refSet.get(p.tipnr)!.has(osisRef),
      );
      if (target) break;
    }
    if (!target || target.kind !== "place") {
      if (keys.length) geoUnlinked.push(g.friendly_id);
      continue;
    }
    const ident = [...(g.identifications ?? [])].sort(
      (a, b) => b.score.time_total - a.score.time_total,
    );
    const best = ident[0];
    const score = best?.score.time_total ?? 0;
    if ((bestScore.get(target.tipnr) ?? -Infinity) >= score) continue;
    bestScore.set(target.tipnr, score);
    geoLinked++;
    const lonlat = best?.resolutions?.find((r) => r.lonlat)?.lonlat;
    if (!lonlat || score <= 0) {
      target.location = undefined;
      continue;
    }
    const [lon, lat] = lonlat.split(",").map(Number);
    target.location = {
      lat,
      lon,
      confidence: confidenceFor(score),
      source: "openbible",
      ...(ident.filter((i) => i.score.time_total > 0).length > 1
        ? {
            alternatives:
              ident.filter((i) => i.score.time_total > 0).length - 1,
          }
        : {}),
    };
  }

  // ---------- Verse index ----------
  const outNames = join(ROOT, "data/names");
  rmSync(outNames, { recursive: true, force: true });
  mkdirSync(join(outNames, "verses"), { recursive: true });
  const perBook = new Map<string, Record<string, Record<string, string[]>>>();
  for (const e of entities)
    for (const ref of refsOf.get(e.tipnr)!) {
      const [b, c, v] = ref.split(".");
      const book = perBook.get(b) ?? {};
      perBook.set(b, book);
      ((book[c] ??= {})[v] ??= []).push(e.id);
    }
  const order = (o: Record<string, unknown>) =>
    Object.keys(o).sort((a, b) => Number(a) - Number(b));
  for (const b of BOOKS) {
    const book = perBook.get(b.osis) ?? {};
    const lines = order(book).map((c) => {
      const verses = order(book[c])
        .map(
          (v) =>
            `${JSON.stringify(v)}:${JSON.stringify([...new Set(book[c][v])])}`,
        )
        .join(",");
      return `${JSON.stringify(c)}:{${verses}}`;
    });
    writeFileSync(
      join(outNames, "verses", `${b.osis}.json`),
      `{\n${lines.join(",\n")}\n}\n`,
    );
  }
  writeFileSync(
    join(outNames, "entities.json"),
    `[\n${entities.map((e) => JSON.stringify(e)).join(",\n")}\n]\n`,
  );

  // ---------- Links from our own content ----------
  const links = linkContent(entities, refsOf);
  writeFileSync(
    join(outNames, "links.json"),
    JSON.stringify(links.map, null, 1) + "\n",
  );

  // ---------- Cross-references ----------
  const outX = join(ROOT, "data/xrefs");
  rmSync(outX, { recursive: true, force: true });
  mkdirSync(outX, { recursive: true });
  const xrefs = new Map<string, Map<string, Array<[string, number]>>>();
  let xrefKept = 0;
  for (const line of xrefBuf.toString("utf8").split("\n").slice(1)) {
    const [from, to, v] = line.split("\t");
    const votes = Number(v);
    if (!from || !to || !(votes >= MIN_VOTES)) continue;
    const [b, c, vs] = from.split(".");
    const book = xrefs.get(b) ?? new Map();
    xrefs.set(b, book);
    const key = `${c}.${vs}`;
    book.set(key, [...(book.get(key) ?? []), [to, votes]]);
  }
  for (const b of BOOKS) {
    const book =
      xrefs.get(b.osis) ?? new Map<string, Array<[string, number]>>();
    const keys = [...book.keys()].sort((x, y) => {
      const [xc, xv] = x.split(".").map(Number);
      const [yc, yv] = y.split(".").map(Number);
      return xc - yc || xv - yv;
    });
    const lines = keys.map((k) => {
      const top = book
        .get(k)!
        .sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))
        .slice(0, MAX_PER_VERSE);
      xrefKept += top.length;
      return `${JSON.stringify(k)}:${JSON.stringify(top)}`;
    });
    writeFileSync(join(outX, `${b.osis}.json`), `{\n${lines.join(",\n")}\n}\n`);
  }

  // ---------- Index ----------
  const counts: Record<string, number> = {};
  for (const e of entities) counts[e.kind] = (counts[e.kind] ?? 0) + 1;
  const located = places.filter((p) => p.location);
  const index = {
    sources: {
      tipnr: {
        file: "data/third-party/stepbible-tipnr/tipnr.txt.gz",
        sha256: sha256(tipnrBuf),
        license: "CC BY 4.0, STEPBible.org (Tyndale House, Cambridge)",
      },
      geocoding: {
        file: "data/third-party/openbible-geocoding/ancient.jsonl.gz",
        sha256: sha256(geoBuf),
        license: "CC BY 4.0, OpenBible.info",
      },
      crossReferences: {
        file: "data/third-party/openbible-crossrefs/cross-references.zip",
        sha256: sha256(xrefBuf),
        license: "CC BY 4.0, OpenBible.info",
        kept: `at least ${MIN_VOTES} votes, the ${MAX_PER_VERSE} strongest per verse`,
      },
    },
    counts,
    mentions: entities.reduce((n, e) => n + e.count, 0),
    places: {
      openbible: located.filter((p) => p.location!.source === "openbible")
        .length,
      tipnrOnly: located.filter((p) => p.location!.source === "tipnr").length,
      unlocated: places.length - located.length,
    },
    crossReferences: xrefKept,
    dropped,
    links: Object.keys(links.map).length,
  };
  writeFileSync(
    join(outNames, "index.json"),
    JSON.stringify(index, null, 1) + "\n",
  );

  console.log(JSON.stringify(index, null, 1));
  console.log(
    `geocoding entries linked: ${geoLinked}; not linked: ${geoUnlinked.length}`,
  );
  if (links.report.length) console.log(links.report.join("\n"));
}

const MIN_VOTES = 10;

/**
 * Records TIPNR files under an ancestor that also name a people. `person`
 * renames the man (TIPNR calls Jacob "Israel"); `personForm` is the sub-name
 * that always means the man; `people` names the nation; `personRefs` are
 * verses past Exodus 1 that still mean the man himself.
 */
const EPONYMS: Record<
  string,
  {
    person?: string;
    personForm?: string;
    people?: string;
    peopleAliases?: string[];
    about?: string;
    dropAliases?: string[];
    personRefs?: string[];
  }
> = {
  // Joseph the man, not the tribe: the king who did not know him, his
  // bones, "Manasseh son of Joseph", and his story retold (Rob, 2026-12-08)
  "Joseph@Gen.30.24": {
    personRefs: [
      "Exod.1.8",
      "Exod.13.19",
      "Num.27.1",
      "Num.32.33",
      "Num.36.1",
      "Num.36.12",
      "Josh.17.1",
      "Josh.17.2",
      "Josh.24.32",
      "1Chr.2.2",
      "1Chr.5.1",
      "1Chr.5.2",
      "1Chr.7.29",
      "Ps.105.17",
      "John.4.5",
      "Acts.7.9",
      "Acts.7.13",
      "Acts.7.14",
      "Acts.7.18",
      "Heb.11.21",
      "Heb.11.22",
    ],
  },
  "Israel@Gen.25.26": {
    person: "Jacob",
    personForm: "Jacob",
    people: "Israel",
    peopleAliases: ["Israelites", "Jeshurun"],
    about:
      "The people of Israel, Jacob's descendants, and the kingdom named after them",
    dropAliases: ["Jeshurun"],
  },
  "Judah@Gen.29.35": {
    about:
      "The tribe descended from Judah, and the kingdom and people named after it",
    peopleAliases: ["Jews"],
    dropAliases: ["Jews"],
  },
  "Esau@Gen.25.25": {
    personForm: "Esau",
    people: "Edom",
    about: "Esau's descendants, the people of Edom",
    peopleAliases: ["Edomites"],
    dropAliases: ["Edom"],
  },
};
const MAX_PER_VERSE = 8;

/**
 * Myrtle's hand-written people and places → index ids. Matches by name or
 * alias; when several share a name, the one named in the verses our entry
 * cites wins. OVERRIDES settles the rest by hand.
 */
const OVERRIDES: Record<string, string | null> = {
  "jordan-river": "jordan",
  moriah: "mount-moriah",
  "sea-of-galilee": "chinnereth",
  "joseph-of-nazareth": "joseph-matt-1-16",
  // Not a name in TIPNR: the temple is a building, not a place name.
  "jerusalem-temple": null,
};

function linkContent(entities: NameEntity[], refsOf: Map<string, string[]>) {
  const content = loadContentOrThrow(join(ROOT, "content"));
  const byName = new Map<string, NameEntity[]>();
  for (const e of entities)
    for (const n of [e.name, ...e.aliases]) {
      const k = n.toLowerCase();
      byName.set(k, [...(byName.get(k) ?? []), e]);
    }
  const map: Record<string, string> = {};
  const report: string[] = [];
  for (const ent of content.entities) {
    if (ent.kind !== "person" && ent.kind !== "place") continue;
    if (ent.id in OVERRIDES) {
      const to = OVERRIDES[ent.id];
      if (to && !entities.some((e) => e.id === to))
        report.push(`override target missing: ${ent.id} → ${to}`);
      else if (to) map[ent.id] = to;
      continue;
    }
    const want =
      ent.kind === "place" ? ["place"] : ["person", "group", "being"];
    const cands = [
      ...new Set(
        [ent.name, ...ent.aliases].flatMap(
          (n) => byName.get(n.toLowerCase()) ?? [],
        ),
      ),
    ].filter((c) => want.includes(c.kind));
    if (!cands.length) {
      report.push(`no match: ${ent.id} (${ent.name})`);
      continue;
    }
    const cited = new Set<string>();
    const refs = [
      ...ent.tags.passages,
      ...ent.claims.flatMap((c) =>
        "refs" in c && Array.isArray(c.refs) ? c.refs : [],
      ),
    ];
    for (const r of refs) {
      const p = parseRef(String(r));
      if (p)
        for (const v of expandRef(p))
          cited.add(`${v.book}.${v.chapter}.${v.verse}`);
    }
    const scored = cands
      .map((c) => ({
        c,
        hits: refsOf.get(c.tipnr)!.filter((r) => cited.has(r)).length,
      }))
      .sort((a, b) => b.hits - a.hits || b.c.count - a.c.count);
    map[ent.id] = scored[0].c.id;
    if (cands.length > 1 && scored[0].hits === (scored[1]?.hits ?? -1))
      report.push(
        `check: ${ent.id} → ${scored[0].c.id} (tie with ${scored[1].c.id}, ${scored[0].hits} cited verses each)`,
      );
  }
  return { map: Object.fromEntries(Object.entries(map).sort()), report };
}

if (import.meta.filename === process.argv[1]) main();
