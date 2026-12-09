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

export function bookMatrix(): BookRow[] {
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
  const paths = folder<{ kind?: string; title?: string }>("paths");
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
    {
      id: "paths",
      title: "10 to 15 paths",
      done: "Story and topic paths, The Whole Story first.",
      n: paths.filter((p) => !entityKinds.includes(p.kind ?? "")).length,
      of: 10,
      detail: paths
        .filter((p) => !entityKinds.includes(p.kind ?? ""))
        .map((p) => p.title)
        .join(", "),
    },
    {
      id: "beyond",
      title: "Beyond: 5 to 8 more paths",
      done: "Besides How We Got the Bible.",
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

export const NEEDS_ROB = [
  "Vercel project and DNS for myrtle.tinyforestlabs.com",
  "Check the myrtle-feedback@tinyforestlabs.com mailbox exists",
  "Spend: the quiz checker (about $110 for 3,600 questions) and art",
  "Whether entity paths (goal 3) mean what we took them to mean",
];
