/**
 * Where the MVP stands, counted from the content itself, for the hidden
 * /status page (Rob, 2026-12-09: "a matrix of each book with its
 * completeness for each category of thing we are doing" and "include the
 * other pieces from the MVP list ... it will be our visual representation of
 * the MVP status"). The goals are docs/plans/mvp.md's table; the book
 * columns follow docs/plans/hydrate-book.md's steps. Nothing is stored here:
 * every number is read off disk when the page renders.
 */
import "server-only";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { BOOKS, bookSlug, type BookInfo } from "@/lib/bible/books";
import { SHEET_TYPES, sheetTypeOf, type SheetType } from "@/lib/one-sheet";

const ROOT = process.cwd();
const at = (...p: string[]) => join(ROOT, ...p);

function json<T = unknown>(...p: string[]): T | undefined {
  const f = at(...p);
  return existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as T) : undefined;
}

function files(...p: string[]): string[] {
  const d = at(...p);
  return existsSync(d) ? readdirSync(d).filter((f) => f.endsWith(".json")) : [];
}

function chapterFiles(...p: string[]): Set<number> {
  return new Set(
    files(...p)
      .map((f) => /^(\d+)\.json$/.exec(f)?.[1])
      .filter((n): n is string => !!n)
      .map(Number),
  );
}

type Tagged = { tags?: { passages?: string[] }; refs?: string[] };

/** Every entry of a content folder, for counting the ones a book's passages tag. */
function folder<T>(name: string): T[] {
  return files("content", name).map((f) => json<T>("content", name, f)!);
}

const touches = (e: Tagged, osis: string) =>
  [...(e.tags?.passages ?? []), ...(e.refs ?? [])].some(
    (r) => r.split(/[ .]/)[0] === osis,
  );

/** A count against what "done" means: `of` is undefined where there is no fixed target. */
export type Cell = { n: number; of?: number; note?: string };

export type BookRow = {
  osis: string;
  slug: string;
  name: string;
  testament: "OT" | "NT";
  chapters: number;
  cells: Record<ColumnId, Cell>;
};

export const COLUMNS = [
  {
    id: "card",
    group: "Deck",
    label: "Book card",
    hint: "book.json: context, setting, arcs",
  },
  {
    id: "ideas",
    group: "Deck",
    label: "Key ideas",
    hint: "Short books 3 to 6, long ones 12 to 17",
  },
  {
    id: "ideaQuizzes",
    group: "Deck",
    label: "Idea quizzes",
    hint: "One per key idea",
  },
  {
    id: "chapterQuizzes",
    group: "Deck",
    label: "Chapter quizzes",
    hint: "One per chapter; finishing them all earns the book award",
  },
  {
    id: "award",
    group: "Deck",
    label: "Award",
    hint: "Earnable: every chapter has its quiz",
  },
  {
    id: "reviewed",
    group: "Deck",
    label: "Ideas heard by Rob",
    hint: "Key ideas no longer marked draft",
  },
  {
    id: "cues",
    group: "Read-along",
    label: "Cues and scenes",
    hint: "Per chapter: what the side panel follows",
  },
  {
    id: "summaries",
    group: "Read-along",
    label: "Scene summaries",
    hint: "A tweet-length summary per scene (the quote context and sound review)",
  },
  {
    id: "speech",
    group: "Read-along",
    label: "Dialogue",
    hint: "Chapters with tagged speakers",
  },
  {
    id: "bsb",
    group: "Read-along",
    label: "Narration BSB",
    hint: "Chapters timed word by word (Bob Souer)",
  },
  {
    id: "kjv",
    group: "Read-along",
    label: "Narration KJV",
    hint: "Chapters timed (LibriVox)",
  },
  {
    id: "beds",
    group: "Sound",
    label: "Music and sound",
    hint: "Chapters with a bed placed",
  },
  {
    id: "bedsHeard",
    group: "Sound",
    label: "Sound heard",
    hint: "Chapters Rob has heard in place and kept",
  },
  {
    id: "cover",
    group: "Pictures",
    label: "Cover",
    hint: "public/art/books/<book>/hero",
  },
  {
    id: "overviewArt",
    group: "Pictures",
    label: "Overview pictures",
    hint: "Author, date, manuscripts, setting",
  },
  {
    id: "ideaArt",
    group: "Pictures",
    label: "Idea pictures",
    hint: "Key ideas with a picture",
  },
  {
    id: "chapterArt",
    group: "Pictures",
    label: "Chapter pictures",
    hint: "Chapters with an outside picture for the panel",
  },
  { id: "map", group: "Context", label: "Map", hint: "map.json" },
  {
    id: "reception",
    group: "Context",
    label: "Through the ages",
    hint: "reception.json",
  },
  {
    id: "people",
    group: "Context",
    label: "People and places",
    hint: "Glossary sheets that tag this book",
  },
  {
    id: "sheets",
    group: "Context",
    label: "One sheets",
    hint: "Entries named in this book's key ideas that need a full sheet, and how many have one",
  },
  {
    id: "thenNow",
    group: "Context",
    label: "Then & Now",
    hint: "Words that cite this book",
  },
  {
    id: "facts",
    group: "Context",
    label: "Did you know",
    hint: "Facts that tag this book",
  },
  {
    id: "gathered",
    group: "Context",
    label: "Gathered notes",
    hint: "docs/gathered/<book>.md, for Worlds, Beyond and paths",
  },
] as const;

export type ColumnId = (typeof COLUMNS)[number]["id"];

type Scene = { summary?: string };
type CueFile = { scenes?: Scene[] };
type Status = { status?: string };

/** A glossary entry as the one-sheet tally sees it. */
type SheetEntry = {
  id: string;
  kind: string;
  name: string;
  type: SheetType;
  /** Key ideas that name it, or for a theme, tag it. */
  ideas: number;
  /** Named in a deep dive, path or journey. */
  quarried: boolean;
  /** Needs the full treatment (docs/plans/one-sheets.md, Depth). */
  needsFull: boolean;
  /** Has a sheet with at least three sections written. */
  filled: boolean;
  books: Set<string>;
};

/** Named in this many key ideas, an entry needs a full sheet. */
export const FULL_SHEET_IDEAS = 10;

type RawEntry = {
  id: string;
  kind: string;
  name?: string;
  term?: string;
  aliases?: string[];
  forms?: string[];
  claims?: { section?: string }[];
  sheet?: { type?: SheetType; sections?: Record<string, unknown> };
};

let sheetCache: SheetEntry[] | undefined;

/**
 * Which glossary entries need a full one sheet, and which have one. The rule
 * (Rob, 2026-12-09, "how are we making that determination?"): named in at
 * least FULL_SHEET_IDEAS key ideas, or drawn on by a deep dive, a path or a
 * journey. The rest keep the short sheet (In short, Today, In the Bible).
 */
export function sheetEntries(): SheetEntry[] {
  if (sheetCache) return sheetCache;
  const ideas = BOOKS.flatMap((b) => {
    const slug = bookSlug(b);
    return files("content/books", slug, "ideas").map((f) => ({
      osis: b.osis,
      text: readFileSync(at("content/books", slug, "ideas", f), "utf8"),
    }));
  });
  const quarry = ["deep-dives", "paths", "journeys"]
    .flatMap((d) =>
      files("content", d).map((f) => readFileSync(at("content", d, f), "utf8")),
    )
    .join("\n");
  const entries = [
    "people",
    "places",
    "reference",
    "themes",
    "groups",
    "beings",
  ].flatMap((d) => folder<RawEntry>(d));
  sheetCache = entries.map((e) => {
    const name = e.name ?? e.term ?? e.id;
    const names = [name, ...(e.aliases ?? e.forms ?? [])].filter(
      (a) => typeof a === "string" && a.length > 3,
    );
    const esc = names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const rx = esc.length ? new RegExp(`\\b(${esc.join("|")})\\b`) : undefined;
    const themeTag = `"${e.id}"`;
    const hits = ideas.filter((i) =>
      e.kind === "theme"
        ? /"themes"\s*:\s*\[[^\]]*/.exec(i.text)?.[0].includes(themeTag)
        : rx?.test(i.text),
    );
    const sections = new Set([
      ...Object.keys(e.sheet?.sections ?? {}),
      ...(e.claims ?? []).flatMap((c) => (c.section ? [c.section] : [])),
    ]);
    const kind = ["person", "place", "theme"].includes(e.kind)
      ? e.kind
      : "object";
    return {
      id: e.id,
      kind: e.kind,
      name,
      type: sheetTypeOf({ kind: kind as never, sheet: e.sheet }),
      ideas: hits.length,
      quarried: !!rx?.test(quarry),
      needsFull: hits.length >= FULL_SHEET_IDEAS || !!rx?.test(quarry),
      filled: !!e.sheet && sections.size >= 3,
      books: new Set(hits.map((h) => h.osis)),
    };
  });
  return sheetCache;
}

export function bookMatrix(): BookRow[] {
  const sheets = sheetEntries().filter((e) => e.needsFull);
  const people = [...folder<Tagged>("people"), ...folder<Tagged>("places")];
  const reference = folder<Tagged>("reference");
  const facts = folder<Tagged>("did-you-know");
  const ideaArt = json<{ ideas: Record<string, unknown> }>(
    "content/art/ideas.json",
  )!.ideas;
  const chapterArt = json<{ chapters: Record<string, unknown> }>(
    "content/art/chapters.json",
  )!.chapters;
  const beds = json<{
    chapters: Record<string, unknown[]>;
    approved?: string[];
  }>("data/audio/beds.json")!;

  return BOOKS.map((b: BookInfo) => {
    const slug = bookSlug(b);
    const dir = ["content/books", slug];
    const ch = b.chapters;
    const ideaFiles = files(...dir, "ideas");
    const ideas = ideaFiles.map((f) => json<Status>(...dir, "ideas", f)!);
    const cueFiles = files(...dir, "cues");
    const scenes = cueFiles.flatMap(
      (f) => json<CueFile>(...dir, "cues", f)!.scenes ?? [],
    );
    const card = json<Record<string, unknown>>(...dir, "book.json");
    // chapters/<book>-chapter-<n>.json
    const chapterQuizzes = new Set(
      files(...dir, "chapters")
        .map((f) => /-chapter-(\d+)\.json$/.exec(f)?.[1])
        .filter(Boolean),
    ).size;
    const bedKeys = Object.keys(beds.chapters).filter((k) =>
      k.startsWith(`${b.osis} `),
    );
    const overview = ["author", "date", "manuscripts", "setting"].filter((p) =>
      existsSync(at("public/art/books", slug, `${p}.webp`)),
    ).length;
    const cells: Record<ColumnId, Cell> = {
      card: {
        n: card
          ? ["context", "storyPlace", "arcs"].filter((k) => card[k]).length
          : 0,
        of: 3,
      },
      ideas: { n: ideas.length },
      ideaQuizzes: {
        n: files(...dir, "quizzes").length,
        of: ideas.length || undefined,
      },
      chapterQuizzes: { n: chapterQuizzes, of: ch },
      award: { n: chapterQuizzes >= ch && ideas.length ? 1 : 0, of: 1 },
      reviewed: {
        n: ideas.filter((i) => i.status && i.status !== "draft").length,
        of: ideas.length || undefined,
      },
      cues: { n: cueFiles.length, of: ch },
      summaries: {
        n: scenes.filter((s) => s.summary).length,
        of: scenes.length || undefined,
      },
      speech: { n: files("content/speech", slug).length },
      bsb: { n: chapterFiles("data/audio/bsb", b.osis).size, of: ch },
      kjv: { n: chapterFiles("data/audio/kjv", b.osis).size, of: ch },
      beds: { n: bedKeys.length, of: ch },
      bedsHeard: {
        n: bedKeys.filter((k) => beds.approved?.includes(k)).length,
        of: bedKeys.length || undefined,
      },
      cover: {
        n: existsSync(at("public/art/books", slug, "hero.webp")) ? 1 : 0,
        of: 1,
      },
      overviewArt: { n: overview, of: 4 },
      ideaArt: {
        n: Object.keys(ideaArt).filter((k) => k.startsWith(`${slug}/`)).length,
        of: ideas.length || undefined,
      },
      chapterArt: {
        n: Object.keys(chapterArt).filter((k) => k.startsWith(`${b.osis} `))
          .length,
        of: ch,
      },
      map: { n: existsSync(at(...dir, "map.json")) ? 1 : 0, of: 1 },
      reception: { n: existsSync(at(...dir, "reception.json")) ? 1 : 0, of: 1 },
      people: { n: people.filter((e) => touches(e, b.osis)).length },
      sheets: (() => {
        const here = sheets.filter((e) => e.books.has(b.osis));
        return {
          n: here.filter((e) => e.filled).length,
          of: here.length || undefined,
        };
      })(),
      thenNow: { n: reference.filter((e) => touches(e, b.osis)).length },
      facts: { n: facts.filter((e) => touches(e, b.osis)).length },
      gathered: {
        n: existsSync(at("docs/gathered", `${slug}.md`)) ? 1 : 0,
        of: 1,
      },
    };
    return {
      osis: b.osis,
      slug,
      name: b.name,
      testament: b.testament,
      chapters: ch,
      cells,
    };
  });
}

/** One row of docs/plans/mvp.md's table, with today's count. */
export type Goal = {
  id: string;
  title: string;
  done: string;
  n: number;
  /** The target, where the goal has one. */
  of?: number;
  detail: string;
};

export function mvpGoals(rows: BookRow[]): Goal[] {
  const paths = folder<{
    kind?: string;
    title?: string;
    sessions?: { picture?: unknown; sketch?: unknown }[];
  }>("paths");
  const entityKinds = ["person", "place", "concept", "artifact"];
  const places = folder<{ location?: unknown }>("places");
  type Entry = { summary?: string; say?: unknown; claims?: unknown[] };
  const glossary = [
    ...folder<Entry>("people"),
    ...places,
    ...folder<Entry>("reference"),
  ] as Entry[];
  // whole: a summary and a sourced claim, and a pronunciation for names
  const whole = glossary.filter(
    (e) => e.summary && e.claims?.length && ("say" in e ? e.say : true),
  ).length;
  const beyondEras = existsSync(at("content/beyond"))
    ? readdirSync(at("content/beyond")).filter((d) =>
        existsSync(at("content/beyond", d, "era.json")),
      ).length
    : 0;
  const events =
    json<{ events: unknown[] }>("content/world-events.json")?.events.length ??
    0;
  const full = rows.filter(
    (r) => r.cells.ideas.n > 0 && r.cells.chapterQuizzes.n >= r.chapters,
  ).length;
  const quizzes = rows.reduce((s, r) => s + r.cells.chapterQuizzes.n, 0);
  const allChapters = rows.reduce((s, r) => s + r.chapters, 0);
  return [
    {
      id: "decks",
      title: "Key-idea decks for all 66 books",
      done: "Every book has a deck of key ideas, each with a quiz.",
      n: full,
      of: 66,
      detail: `${rows.reduce((s, r) => s + r.cells.ideas.n, 0)} key ideas so far`,
    },
    {
      id: "chapter-quizzes",
      title: "Chapter quizzes for every chapter, with awards",
      done: "1,189 chapter quizzes; awards for a book, a testament and the Bible.",
      n: quizzes,
      of: allChapters,
      detail: `${rows.filter((r) => r.cells.award.n).length} book awards earnable`,
    },
    {
      id: "entity-paths",
      title: "Entity paths: 10 people, 5 places, 5 concepts, 5 artifacts",
      done: "25 short paths, each following one person, place, idea or object.",
      n: paths.filter((p) => entityKinds.includes(p.kind ?? "")).length,
      of: 25,
      detail: "Picks suggested in docs/plans/mvp.md",
    },
    {
      id: "map",
      title: "Map with 100 to 150 locations and journeys",
      done: "That many places on the Atlas, plus journeys.",
      n: places.filter((p) => p.location).length,
      of: 100,
      detail: `${files("content/journeys").length} journeys`,
    },
    {
      id: "glossary",
      title: "Glossary fully baked",
      done: "Every tagged person, place, object and idea has a full entry.",
      n: whole,
      of: glossary.length,
      detail: `${folder("people").length} people, ${places.length} places, ${folder("reference").length} words; whole means a summary and a sourced claim`,
    },
    (() => {
      const all = sheetEntries();
      const need = all.filter((e) => e.needsFull);
      const types = new Set(all.filter((e) => e.filled).map((e) => e.type));
      const missing = SHEET_TYPES.filter((t) => !types.has(t));
      return {
        id: "sheets",
        title: "Full one sheets for the entries that need them",
        done: `Every entry named in ${FULL_SHEET_IDEAS} or more key ideas, or used by a deep dive, path or journey, has a full sheet.`,
        n: need.filter((e) => e.filled).length,
        of: need.length,
        detail: `Templates: ${types.size} of ${SHEET_TYPES.length} types${missing.length ? ` (still to do: ${missing.join(", ")})` : ""}. The other ${all.length - need.length} entries keep a short sheet.`,
      };
    })(),
    {
      id: "paths",
      title: "10 to 15 paths",
      done: "Story and topic paths, The Whole Story first. Each stop has one AI sketch with an openly licensed (Commons) art swap.",
      n: paths.filter((p) => !entityKinds.includes(p.kind ?? "")).length,
      of: 10,
      detail: paths
        .filter((p) => !entityKinds.includes(p.kind ?? ""))
        .map((p) => p.title)
        .join(", "),
    },
    (() => {
      const stops = paths.flatMap((p) => p.sessions ?? []);
      const cc = stops.filter((s) => s.picture).length;
      const sketched = stops.filter((s) => s.sketch).length;
      return {
        id: "path-pictures",
        title: "Paths: a sketch and CC art at every stop",
        done: "Part of the paths goal: each path stop has one AI sketch and an openly licensed artwork to swap with it.",
        n: stops.filter((s) => s.picture && s.sketch).length,
        of: stops.length,
        detail: `${cc} stops with CC art, ${sketched} with a sketch, across ${paths.length} paths`,
      };
    })(),
    {
      id: "beyond",
      title: "Beyond: 5 to 8 more paths",
      done: "Besides How We Got the Bible. Plus the books outside the 66 (the Apocrypha, the Pseudepigrapha, the New Testament apocrypha) as history, not hydrated like the books.",
      n: beyondEras,
      of: 5,
      detail: "Counted as Beyond eras written",
    },
    {
      id: "deep-dives",
      title: "Deep dives for the top 10",
      done: "The 10 most important people, events, ideas or places.",
      n: files("content/deep-dives").length,
      of: 10,
      detail: "",
    },
    {
      id: "modes",
      title: "Explorer and Scholar modes, the Journal",
      done: "Both modes, switchable; notes, highlights and a Journal.",
      n: 1,
      of: 2,
      detail: "Modes built; the Journal not yet",
    },
    {
      id: "worlds",
      title: "Worlds: daily life in three eras",
      done: "About 12 to 16 rooms each for three eras.",
      n: existsSync(at("content/worlds"))
        ? readdirSync(at("content/worlds")).length
        : 0,
      of: 3,
      detail: "docs/plans/worlds.md",
    },
    (() => {
      // docs/plans/likenesses.md: rows whose last column starts "yes" are
      // the people whose sketch gets a real face; done when the portrait
      // manifest records the likeness source.
      const plan = existsSync(at("docs/plans/likenesses.md"))
        ? readFileSync(at("docs/plans/likenesses.md"), "utf8")
        : "";
      const want = plan
        .split("\n")
        .filter((l) => /\|\s*yes[^|]*\|\s*$/.test(l)).length;
      const portraits =
        json<{ portraits: Record<string, { likeness?: unknown }> }>(
          "content/art/portraits.json",
        )?.portraits ?? {};
      const drawn = Object.values(portraits).filter((p) => p.likeness).length;
      return {
        id: "likenesses",
        title: "Real faces where we know them",
        done: "Every AI sketch of someone whose likeness survives (coins, busts, portraits from life) has features from that source, named in the caption; everyone else stays faceless.",
        n: drawn,
        of: want,
        detail: "Sources to verify first; list in docs/plans/likenesses.md",
      };
    })(),
    {
      id: "world-events",
      title: "The world around the story",
      done: "Sourced world events on the date card and the Atlas; era borders.",
      n: events,
      detail: `${events} events; era borders on the Atlas`,
    },
  ];
}

/** docs/plans/mvp.md: built and in the MVP as it stands, and what waits on Rob. */
export const BUILT = [
  "The Bible reader (BSB and KJV)",
  "Then & Now",
  "The journey, cards and reviews",
  "Reading settings",
  "Progress kept in the browser",
  "Feedback (/report)",
  "Read-along with music and scene sound",
  "Listen on Bible quotes",
];

/**
 * The site audit (Rob, 2026-12-09: "add the audit reports and fixes to the
 * status page as you conduct them (summaries not individual commits)"): one
 * line per pass or batch of fixes, newest last.
 */
export const AUDIT: readonly {
  date: string;
  title: string;
  summary: string;
}[] = [
  {
    date: "2026-12-09",
    title: "Pro paintings retired",
    summary:
      "The 11 painted Pro portraits and 13 Pro scenes are gone; portraits show their sketch, scenes their public-domain painting, and AI art is one on/off switch. The home hero is the paintings band alone; its photo credit reads on phones.",
  },
  {
    date: "2026-12-09",
    title: "Missing files",
    summary:
      "Every image and audio path the content names has its file (1,504 checked; the 6 without one are examples in code comments and tests).",
  },
];

export const NEEDS_ROB = [
  "Vercel project and DNS for myrtle.tinyforestlabs.com",
  "Check the myrtle-feedback@tinyforestlabs.com mailbox exists",
  "Spend: the quiz checker (about $110 for 3,600 questions) and art",
  "Whether entity paths (goal 3) mean what we took them to mean",
];
