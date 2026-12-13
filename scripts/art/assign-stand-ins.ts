/**
 * Picks the stand-in medallion for every person and place without art of its
 * own, so that no two of a book's key players (the first 8 people on its
 * page) or key places (the first 6) share one, the rest of a cast repeats as
 * little as it can, and no one medallion carries too much of the site.
 *
 * Each entity keeps its stand-in kind (its "placeholder" field). The solver
 * only chooses among that kind's takes (placeholder-<kind> and
 * placeholder-<kind>-b to -h), plus, at a small cost, a close sibling kind (a plain
 * king may wear the old or young king). An entity with a `standInTake` keeps
 * that take unless keeping it would repeat a face in its book; then it may
 * move to another take of its kind, or a sibling's, at a cost. Each chapter
 * counts as a cast as well, so two of ours in one scene never match.
 *
 * Writes content/art/stand-in-faces.json, keyed "person:<id>" and
 * "place:<id>", which load.ts reads. Run it again after casts change:
 * npm run art:stand-ins
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { getContent, visibleBooks } from "../../src/lib/content/site-content";
import { openBook } from "../../src/lib/content/shelf";
import { STAND_IN_SIBLINGS, TAKE_LETTERS } from "../../src/lib/art";
import { BOOKS } from "../../src/lib/bible/books";
import { chapterNames, nameLinks } from "../../src/lib/bible/names";
import { isVisible } from "../../src/lib/content/load";
import type { SpeechFile } from "../../src/lib/speech-tags";

const TOP = { person: 8, place: 6 } as const;
const W_TOP = 100; // a repeat among the key players or places
const W_CAST = 60; // a repeat further down a cast (Rob, 2026-12-12: no shared face in one book)
const W_PIN = 40; // a take chosen by eye moving to another take of its kind
const W_LOAD = 0.05; // per medallion, times its use count squared
const W_BORROW = 3; // wearing a sibling kind's medallion
const W_MOVE = 10; // leaving the face the last run gave: only a key clash moves one

/** Kinds that may borrow a sibling's medallion when their own run out. */
const SIBLINGS = STAND_IN_SIBLINGS;

const content = getContent();
const ready = new Set(
  content.portraits.filter((p) => p.placeholder).map((p) => p.id),
);
const takes = (kind: string) =>
  [
    `placeholder-${kind}`,
    ...TAKE_LETTERS.map((l) => `placeholder-${kind}-${l}`),
  ].filter((id) => ready.has(id));

type Option = { face: string; cost: number };
/** Keyed "person:<id>" or "place:<id>". */
const options = new Map<string, Option[]>();
for (const e of content.entities) {
  if ((e.kind !== "person" && e.kind !== "place") || !e.placeholder) continue;
  if (e.portrait && !e.portrait.startsWith("placeholder-")) continue;
  // a take chosen by eye (the entity's standInTake) stays put, unless it
  // would share a face with someone else in the same book: then it may
  // move to another take of the same kind
  if (e.standInTake && ready.has(e.standInTake)) {
    const kind = e.standInTake
      .replace(/^placeholder-/, "")
      .replace(/-[b-h]$/, "");
    options.set(`${e.kind}:${e.id}`, [
      { face: e.standInTake, cost: 0 },
      ...takes(kind)
        .filter((face) => face !== e.standInTake)
        .map((face) => ({ face, cost: W_PIN })),
      ...(SIBLINGS[kind] ?? []).flatMap((k) =>
        takes(k).map((face) => ({ face, cost: W_PIN + W_BORROW })),
      ),
    ]);
    continue;
  }
  const own = takes(e.placeholder).map((face) => ({ face, cost: 0 }));
  const borrowed = (SIBLINGS[e.placeholder] ?? []).flatMap((k) =>
    takes(k).map((face) => ({ face, cost: W_BORROW })),
  );
  if (own.length) options.set(`${e.kind}:${e.id}`, [...own, ...borrowed]);
}

type Cast = {
  label: string;
  /** Solvable members, in page order. */
  members: string[];
  /** Members shown on the book page. */
  top: Set<string>;
  /** Medallions of shown members with art of their own. */
  fixed: string[];
};
const casts: Cast[] = visibleBooks().flatMap((b) => {
  const open = openBook(b);
  return (["person", "place"] as const).map((kind) => {
    const list = kind === "person" ? open.people : open.places;
    const shown = list.slice(0, TOP[kind]);
    const key = (id: string) => `${kind}:${id}`;
    return {
      label: `${b.id} ${kind === "person" ? "people" : "places"}`,
      members: list.map((c) => key(c.id)).filter((k) => options.has(k)),
      top: new Set(shown.map((c) => key(c.id))),
      fixed: shown
        .filter((c) => !options.has(key(c.id)))
        .map((c) => c.portrait ?? ""),
    };
  });
});
// Each chapter is a scene too: our people who speak or are named in it
// never share a face there (Rob, 2026-12-12: "definitely not in the same
// scenes"). Names and labels with no page of ours are kept apart per
// chapter as the page is built (sceneFaces in bible-chapter.ts).
const links = nameLinks();
const ourKey = new Map<string, string>();
for (const e of content.entities)
  if (e.kind === "person" && isVisible(e) && links[e.id])
    ourKey.set(links[e.id], `person:${e.id}`);
const ourFace = new Map(
  content.entities.map((e) => [`${e.kind}:${e.id}`, e.portrait ?? ""]),
);
const SCENE_LIST = 12; // more of ours named than this is a list, not a scene
for (const b of BOOKS)
  for (let ch = 1; ch <= b.chapters; ch++) {
    const ours = (ids: Iterable<string>) => [
      ...new Set([...ids].flatMap((id) => ourKey.get(id) ?? [])),
    ];
    const book = content.books.find((x) => x.osis === b.osis)?.id;
    const file =
      book && join(process.cwd(), "content/speech", book, `${ch}.json`);
    const speakers =
      file && existsSync(file)
        ? ours(
            (
              JSON.parse(readFileSync(file, "utf8")) as SpeechFile
            ).quotes.flatMap((q) => q.who ?? []),
          )
        : [];
    const named = ours(Object.values(chapterNames(b.osis, ch)).flat());
    const scene = (keys: string[], tag: string, key: boolean) => {
      const members = keys.filter((k) => options.has(k));
      if (!members.length || keys.length < 2) return;
      casts.push({
        label: `${b.osis} ${ch} ${tag}`,
        members,
        top: key ? new Set(members) : new Set(),
        fixed: key
          ? keys.filter((k) => !options.has(k)).map((k) => ourFace.get(k)!)
          : [],
      });
    };
    // who speaks in a chapter never matches; who is named in it, rarely
    scene(speakers, "speakers", true);
    const all = [...new Set([...speakers, ...named])];
    if (all.length <= SCENE_LIST) scene(all, "scene", false);
  }
const castsOf = new Map<string, Cast[]>();
for (const c of casts)
  for (const m of c.members) castsOf.set(m, [...(castsOf.get(m) ?? []), c]);

// Start from the last run's faces and keep them unless a key player or
// place would share one (W_MOVE), so a rerun changes as little as it can.
const OUT = join(process.cwd(), "content/art/stand-in-faces.json");
const last: Record<string, string> = existsSync(OUT)
  ? (JSON.parse(readFileSync(OUT, "utf8")) as { faces: Record<string, string> })
      .faces
  : {};
const pinnedKeys = new Set(
  content.entities
    .filter((e) => e.standInTake && ready.has(e.standInTake))
    .map((e) => `${e.kind}:${e.id}`),
);
const pick = new Map<string, Option>();
for (const [key, opts] of options) {
  // a take chosen by eye starts from that take, whatever the last run did
  const was = pinnedKeys.has(key)
    ? opts[0]
    : opts.find((o) => o.face === last[key]);
  if (was) {
    pick.set(key, was);
    continue;
  }
  const id = key.slice(key.indexOf(":") + 1);
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  pick.set(key, opts[h % Math.min(2, opts.length)]);
}
const load = new Map<string, number>();
for (const o of pick.values()) load.set(o.face, (load.get(o.face) ?? 0) + 1);

function repeats(faces: string[]) {
  const seen = new Set<string>();
  let n = 0;
  for (const f of faces) {
    if (seen.has(f)) n++;
    seen.add(f);
  }
  return n;
}
const face = (k: string) => pick.get(k)!.face;
function castCost(c: Cast) {
  const top = c.members.filter((k) => c.top.has(k)).map(face);
  return (
    W_TOP * repeats([...c.fixed, ...top]) +
    W_CAST * repeats(c.members.map(face))
  );
}
/** The part of the total cost that depends on this entity's pick. */
function localCost(key: string) {
  const o = pick.get(key)!;
  const n = load.get(o.face)!;
  return (
    (castsOf.get(key) ?? []).reduce((s, c) => s + castCost(c), 0) +
    o.cost +
    (!pinnedKeys.has(key) && last[key] && o.face !== last[key] ? W_MOVE : 0) +
    W_LOAD * (n * n - (n - 1) * (n - 1))
  );
}
function choose(key: string, o: Option) {
  const was = pick.get(key)!;
  load.set(was.face, load.get(was.face)! - 1);
  load.set(o.face, (load.get(o.face) ?? 0) + 1);
  pick.set(key, o);
}

// the unpinned move first, so a clash shifts them before a take chosen by eye
const order = [...options].sort(
  ([a], [b]) => Number(pinnedKeys.has(a)) - Number(pinnedKeys.has(b)),
);
for (let pass = 0; pass < 50; pass++) {
  let improved = false;
  for (const [key, opts] of order) {
    const was = pick.get(key)!;
    let best = was;
    let bestCost = localCost(key);
    for (const o of opts) {
      if (o === was) continue;
      choose(key, o);
      const c = localCost(key);
      if (c < bestCost - 1e-9) {
        best = o;
        bestCost = c;
      }
      choose(key, was);
    }
    if (best !== was) {
      choose(key, best);
      improved = true;
    }
  }
  if (!improved) break;
}

const faces = Object.fromEntries(
  [...pick.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, o]) => [key, o.face]),
);
writeFileSync(
  OUT,
  JSON.stringify(
    {
      $comment:
        "Generated by npm run art:stand-ins (scripts/art/assign-stand-ins.ts): the stand-in medallion each person and place without art of its own wears, chosen so no two people in one book or one chapter share one, nor a book's key places. Rerun after casts change; do not edit by hand. To choose a take by eye, give the person or place a standInTake.",
      faces,
    },
    null,
    2,
  ) + "\n",
);

const short = (f: string) => f.replace(/^placeholder-/, "");
let clashes = 0;
for (const c of casts) {
  const top = c.members.filter((k) => c.top.has(k));
  const n = repeats([...c.fixed, ...top.map(face)]);
  if (!n) continue;
  clashes += n;
  console.log(
    `${c.label}: ${n} repeat(s):`,
    top.map((k) => `${k.split(":")[1]}=${short(face(k))}`).join(" "),
  );
}
const heavy = [...load.entries()]
  .filter(([, n]) => n > 0)
  .sort((a, b) => b[1] - a[1])
  .slice(0, 8);
console.log(
  `${pick.size} people and places, ${clashes} repeat(s) among key players and places. Most used:`,
  heavy.map(([f, n]) => `${short(f)} ${n}`).join(", "),
);
