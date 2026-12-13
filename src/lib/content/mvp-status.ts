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
import CARD_GLASS from "../../../content/art/card-back-glass.json";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { BOOKS, bookSlug, type BookInfo } from "@/lib/bible/books";
import { SHEET_TYPES, sheetTypeOf, type SheetType } from "@/lib/one-sheet";
import { chapterScenes } from "@/lib/content/chapter-scenes";
import { elsewhereShown } from "@/lib/content/elsewhere";
import verseIndex from "../../../data/bible/bsb/index.json";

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
    id: "cardBack",
    group: "Pictures",
    label: "Card back",
    hint: "The deck's own back, drawn from the book's painting: the era's mark in a glass diamond, the era's frame line, the cast medallions and the sprig, no new art; uncollected cards show it face down (Rob, 2026-12-10). Done when the painting has its glass picked (npm run art:card-glass)",
  },
  {
    id: "ideaArt",
    group: "Pictures",
    label: "Card fronts",
    hint: "Key ideas with their own picture; the rest show a cast medallion until one is found or made",
  },
  {
    id: "chapterArt",
    group: "Pictures",
    label: "Chapter pictures",
    hint: "Chapters with an outside picture for the panel",
  },
  {
    id: "scenes",
    group: "Pictures",
    label: "Painted scenes",
    hint: "Chapters whose foot shows a painted scene from verse 1: the room where a stretch is set indoors (data/atlas/interiors.json), else the place it names",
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
      cardBack: {
        n: slug in CARD_GLASS ? 1 : 0,
        of: 1,
      },
      ideaArt: {
        n: Object.keys(ideaArt).filter((k) => k.startsWith(`${slug}/`)).length,
        of: ideas.length || undefined,
      },
      chapterArt: {
        n: Object.keys(chapterArt).filter((k) => k.startsWith(`${b.osis} `))
          .length,
        of: ch,
      },
      scenes: {
        n: (
          (verseIndex.chapters as Record<string, number[]>)[b.osis] ?? []
        ).filter(
          (verses, i) => chapterScenes(b.osis, i + 1, verses)[0]?.from === 1,
        ).length,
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
  type Entry = {
    id?: string;
    summary?: string;
    say?: unknown;
    checked?: string;
    portrait?: string;
    claims?: unknown[];
  };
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
      id: "atlas-pins",
      title: "Atlas pins sized by importance, less crowded zoomed out",
      done: "Pins in three sizes by how often Scripture names a place, raised by the ideas it appears in. Zoomed out, the smallest step back until you zoom in; clustering only if that is not enough.",
      n: 1,
      of: 1,
      detail:
        "Rob, 2026-12-13. Built: 46 large, 80 medium, 150 small pins on the Atlas; the small ones come back from zoom 6. Clustering not needed so far. docs/plans/atlas-pins.md",
    },
    {
      id: "next-release",
      title: "Next release: fast pages, and closing the nearly-done rows",
      done: "Part A (fast pages, the last glossary entries, the missing spoken names, pin sizes on every map) and Part B (the 10th path, CC art at path stops, more Elsewhere sheets, the first 5 entity paths) on main.",
      n: 1,
      of: 8,
      detail:
        "Rob approved 2026-12-13. Items done, of 8 (the glossary, on dev). docs/plans/next-release.md",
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
      id: "hard",
      title: "Hard chapters: a note, then the reader decides",
      done: "About 40 to 60 hand-picked chapters carry a one-line note above the text saying what happens and why the Bible tells it, linked to a short page on why the Bible tells hard stories. A Settings switch turns the notes off. In autoplay the narration pauses before a noted chapter, music and sound keep playing, and a card offers I understand or Skip to the next chapter.",
      n: 1,
      of: 1,
      detail:
        "Rob, 2026-12-09: address it for today's audience, but let the reader decide. 52 chapters noted in content/hard-chapters.json, page /about/hard-stories; all draft (2026-12-12)",
    },
    {
      id: "gospels-differ",
      title: "Where and why the Gospels differ",
      done: 'The Jesus era front door has a short "Four Gospels, one life" section, and a full page sets the four accounts side by side where they differ (order, wording, who was there), with what scholars say about why, each view at its strongest. The "Did you know?" notes and the four Gospel book pages link to it.',
      n: 1,
      of: 1,
      detail:
        "Rob, 2026-12-10: yes, on the plan and here. Built 2026-12-12 at /four-gospels: six differences side by side; draft. The reader's own Did you know? notes do not link to it yet",
    },
    {
      id: "hard-sweep",
      title: "Hard passages: key ideas and quizzes swept",
      done: "The key-idea pages and the quizzes follow the hard-passages rule the reader copy already does: name it once in plain words, no graphic detail, nothing pushed under the rug.",
      n: 1,
      of: 1,
      detail:
        "Swept 2026-12-12: Tamar, the Levite's concubine and Bathsheba (named as abuse of power) reworded; no quiz dwells on gore. Draft",
    },
    {
      id: "bible-numbers",
      title: "The Bible by the numbers",
      done: "The Read page and each book show plain counts from the BSB: words, verses, who speaks, people, places, ideas, phrases, the names of God, plus tone by a word list (affirming, neutral, negative), questions asked, reading level and vocabulary; what the verses do (commands, promises, warnings, blessings, woes, prophecy), who God speaks to, where each book's story moves, and the cross-references between books and Testaments, each marked as a heuristic.",
      n: 1,
      of: 1,
      detail:
        "Shipped to dev 2026-12-12 (01147622, tone 7c678eb5): 20% affirming, 59% neutral, 21% negative overall; warmest and hardest verse shown so readers can check the list. 2026-12-13: speech acts, who God speaks to (Moses 183 times), place trails, echoes (Psalms and Isaiah drawn on most). Draft",
    },
    {
      id: "own-domain",
      title: "Its own domain",
      done: "Myrtle lives on its own domain, apart from Tiny Forest Labs, and the site's links and feedback address use it. myrtlebible.org and myrtlebible.com bought 2026-12-10.",
      n: 1,
      of: 1,
      detail:
        "Live on myrtlebible.org. Rob set up support@myrtlebible.org on 2026-12-11 and /report gives it (on dev; live with the next release)",
    },
    {
      id: "keep-free",
      title: "Keep Myrtle free page",
      done: 'A page asking for gifts, one-time or monthly, that says they pay for running Myrtle and building the roadmap, shows the monthly cost beside what came in, and says gifts are not tax-deductible. One gentle mention after finishing a book. A "Want to sponsor Myrtle?" section: one sponsor at a time, a plain credit line, no tracking, no say over content.',
      n: 0,
      of: 1,
      detail:
        "Rob, 2026-12-10: about $50 a month would cover hosting and Supabase",
    },
    {
      id: "roadmap",
      title: "Roadmap page",
      done: "A public /roadmap: the first full release (target early 2027) and what comes after, with no other dates.",
      n: 1,
      of: 1,
      detail: "Built 2026-12-10, marked draft",
    },
    {
      id: "prefetch",
      title: "Trim link prefetching",
      done: "Links prefetch on hover, touch or focus instead of as they scroll into view; only the obvious next step (next chapter, next path session, the header nav) prefetches eagerly. Link-heavy pages no longer fire dozens of requests on scroll, and next-chapter and nav taps still feel instant. Before and after numbers in docs/plans/mvp.md row 19.",
      n: 1,
      of: 1,
      detail:
        "Rob, 2026-12-13. Built: prefetch requests over 8 pages, loaded and scrolled, fell from 240 to 79, and all requests from 1,050 to 850. Lighthouse barely moved (home 76 to 76-78); pictures are the next cut. Draft",
    },
    {
      id: "fast-pages",
      title: "Fast pages",
      done: "Every page is made in under 2 seconds of server time and opens from the cache after that; the build takes under 10 minutes; normal traffic uses under half of the free plan's server time; the home page, a chapter and a book page score 90 or more for speed on a phone. Steps in docs/plans/performance.md.",
      n: 2,
      of: 8,
      detail:
        "Rob, 2026-12-10. Steps 1 and 2 done 2026-12-13: on the live site a page nobody had opened took 3 to 10 s; the reference parser and repeated list-building were most of it, and locally such a page now takes 0.25 to 1 s (was 1.5 to 3.2). Before that, some pages took over a minute to make, so only one page of each kind is made ahead of time. Step 6 begun 2026-12-11: the Atlas page sends 615 KB instead of 1,096 KB; 2026-12-13: book pages load their map only when scrolled near, so Genesis sends 1.4 MB on load instead of 3.4 MB, and each page's first picture is fetched first; the home page facts, fonts and script sizes are next",
    },
    {
      id: "launch-basics",
      title: "Ready to be found",
      done: "The basics from docs/plans/seo-and-launch.md: the site address set (metadataBase), a sitemap of every public page, robots.txt, cookieless analytics, the standard icons and web manifest, share cards for links, and the domain verified in Google Search Console.",
      n: 7,
      of: 7,
      detail:
        "Done 2026-12-10. Share cards: a default card, and books, chapters and eras show their own picture",
    },
    {
      id: "kjv-speech",
      title: "KJV: words of God and Jesus in gold, LORD set right",
      done: "Reading the KJV, the words of God and of Jesus show in gold and LORD in small capitals as reliably as in the BSB. The KJV has no quotation marks, so the BSB's tagged dialogue can't be found by its marks; each tagged chapter needs its speech carried across to the KJV wording and checked, and the KJV's own red-letter words of Jesus imported.",
      // chapters whose BSB tags have been carried onto the KJV wording
      n: BOOKS.reduce(
        (s, b) => s + files("content/speech-kjv", bookSlug(b)).length,
        0,
      ),
      of: rows.reduce((s, r) => s + r.cells.speech.n, 0),
      detail:
        "Rob, 2026-12-09; carried 2026-12-11. Each tagged chapter's speech is placed on the KJV wording by scripts/speech/carry-to-kjv.ts, with the places it could not settle marked unsure for a read-through.",
    },
    {
      id: "world",
      title: "Elsewhere in the world, in one shape",
      done: "Each era front door shows the wider world the same way, not a scatter of facts: a world map with numbered points and cards, the same on every era and book page.",
      n: 1,
      of: 1,
      detail:
        'Rob, 2026-12-09: rework the rest-of-the-world part into a format we can use consistently. Worked out in the /design/world mock on 2026-12-12 and built as "Elsewhere in the world" (see that row)',
    },
    {
      id: "debates",
      title: "Beyond: Where scholars disagree",
      done: "An overview page and a page per debate that talks through each side and lets the reader decide, linked from the Did you know? notes.",
      n: files("content", "debates").length,
      of: 10,
      detail:
        "Part of Beyond, planned with it. First 5: the text debates the notes flag (Mark's ending, John 7:53-8:11, Luke 22:43-44, 1 John 5:7-8, the KJV-only verses). Outline: docs/plans/debates.md",
    },
    (() => {
      // data/names/clips.json: content id → the narrator's span (scripts/audio/name-clips.ts)
      const clips =
        json<Record<string, unknown>>("data/names/clips.json") ?? {};
      const said = glossary.filter((e) => e.say);
      return {
        id: "names-heard",
        title: "Every name said in the narrator's voice",
        done: "Each glossary entry with a pronunciation plays the narrator saying it (BSB, or the KJV reading where the BSB has no clean clip), not the browser's voice.",
        n: said.filter((e) => e.id && e.id in clips).length,
        of: said.length,
        detail:
          "Rerun 2026-12-12 over all 66 timed books, with the KJV narrator as fallback (Rob, 2026-12-09). The rest are names the narrators never say cleanly in a timed verse",
      };
    })(),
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
      done: "Story and topic paths, The Whole Story first. Each stop has one AI sketch with an openly licensed (Commons) art swap, and each path is a passport.",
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
    (() => {
      // Each award's look: true once Rob's design is built and shown to readers.
      const looks: [string, boolean][] = [
        ["book stamp (Explorer)", true],
        ["book seals (Scholar: bronze, silver, gold wax)", true],
        ["testament and Bible awards", false],
        ["path awards (the passport and its seal)", true],
        ["Whole Story arc awards", false],
        ["Whole Story award (placeholder)", false],
      ];
      const done = looks.filter(([, d]) => d);
      return {
        id: "award-looks",
        title: "Every award has its look",
        done: "Each award a reader can earn has a finished design from the stamp and seal family, set with Rob before it is built: book stamp and seals, testament and Bible awards, an award per path, and on The Whole Story an award per arc plus the final one.",
        n: done.length,
        of: looks.length,
        detail: `Done: ${done.map(([l]) => l).join(", ")}. To design: ${looks
          .filter(([, d]) => !d)
          .map(([l]) => l)
          .join(", ")}`,
      };
    })(),
    (() => {
      return {
        id: "passports",
        title: "Paths: a passport for each path",
        done: "Part of the paths goal: making a path includes its passport. Each path is a little flippable passport, and every step (side stops too) stamps a page with its place, its date and a line drawing. The cover tracks the stamps per arc. Finishing a step opens the passport to its page and a wooden hand stamp, the Myrtle flower burned into its knob, presses the new stamp in (a fade with reduced motion). Finishing the path stamps the back page \"Path complete\"; in Scholar mode a seal on a ribbon is set on the cover's corner, bronze, silver or gold by the path's own test, as each book has a test. Mock at /design/passport; Rob approved the drawings, the book, the stamping and the seal 2026-12-11.",
        n: 1,
        of: 1,
        detail:
          "Live on My Journey (2026-12-12): every path's passport on the hub, stamped for the steps done; finishing a path lifts it, presses the hand stamp and sets the Scholar seal. The path test is built (2026-12-13): a Scholar with a full passport takes it at /path/test or /paths/<id>/test, about two questions a step, and its tier turns the cover bronze, silver or gold with the bar's diamonds, the books' rule. Still draft: the parts and places, and the topic paths borrow the Whole Story's stamp drawings until each has its own",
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
      n: 2,
      of: 2,
      detail:
        "Both built: the modes, and the Journal at /journey/marks (verses kept, reflections, every answer by sitting), draft",
    },
    {
      id: "explorer-cards",
      title: "Explorer cards: take a key idea's card without the questions",
      done: "In Explorer mode a reader may skip a key idea's questions and still take its card, an Explorer card with an open diamond in its corner; answering the questions later turns the diamond gold. A full deck with even one Explorer card wears the open diamond on its bar; every card answered makes it gold. Scholar mode still asks every question. Asked by Rob 2026-12-12; mocked at /design/journey-rethink.",
      n: 1,
      of: 1,
      detail:
        "Built 2026-12-12: \"Take the card\" at the end of a key idea's pages and beside its questions, in Explorer mode only; the card shows its open diamond until every question is answered. A Scholar's path still counts only answered cards. Draft",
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
    (() => {
      // an entry counts once it cites a source that isn't Wikipedia or the BSB
      const sources =
        json<{ id: string; url?: string }[]>("content/sources.json") ?? [];
      const plain = new Set(
        sources
          .filter((x) => x.id === "bsb" || x.url?.includes("wikipedia.org"))
          .map((x) => x.id),
      );
      const known = new Set(sources.map((x) => x.id));
      const cites = (o: unknown): boolean =>
        Array.isArray(o)
          ? o.some(cites)
          : !!o &&
            typeof o === "object" &&
            Object.entries(o).some(([k, v]) =>
              k === "sources" && Array.isArray(v)
                ? v.some((id) => known.has(id) && !plain.has(id))
                : cites(v),
            );
      return {
        id: "rigor",
        title: "Scholarly rigor pass",
        done: "Near the end: an agent with no other context reads each glossary entry and one sheet against its sources only, fixes what is wrong or overstated, and adds sources (read, cited to the page) where an entry is thin. Major names (on a path, an era page, or named often; about 100 to 150) get a full one sheet of 500 to 800 words in the sheet layout; the rest 150 to 300 words, only as far as the sources go. Every entry: a tooltip line of 25 words or fewer, a source besides Wikipedia, and an openly licensed picture, credited, or marked none found. Then the era and book pages and Beyond.",
        n: glossary.filter((e) => e.checked).length,
        of: glossary.length,
        detail: `Checked so far, of ${glossary.length}. Cite a source besides Wikipedia: ${glossary.filter(cites).length}. Have a picture: ${glossary.filter((e) => e.portrait).length}. Runs at the end (Rob, 2026-12-12)`,
      };
    })(),
    (() => {
      const shown = elsewhereShown();
      return {
        id: "elsewhere",
        title: "Elsewhere in the world",
        done: 'Each era and book page has an "Elsewhere in the world" map: numbered dots on a small world map, the Bible\'s lands ringed, the events listed below by number, and dots that would overlap merged into one whose card lists them. Up to four great powers of the time (the Maya, the Zhou, the Maurya) before the events, each a glossary entry with a "Kingdom or empire" sheet, so the Atlas and the context pane can use it too. Nothing from the Bible\'s own lands, at most two events to a place, no map for an era with no dates (Creation, Genesis). Every event or power shown has its own one sheet, in the sheet layout, sourced beyond Wikipedia and only as long as the sources go, linked as "Read more" from its card and row.',
        n: shown.filter((e) => e.href).length,
        of: shown.length,
        detail: `Map live on era and book pages. Sheets written, of the ${shown.length} shown; powers on the maps: ${shown.filter((e) => e.power).length}. Marked draft, checked in the rigor pass (Rob, 2026-12-12)`,
      };
    })(),
    (() => {
      // content/reflections/{book}/{arc id}.json, one per arc in the book's book.json
      const arcs = BOOKS.flatMap((b) =>
        (
          json<{ arcs?: { id: string }[] }>(
            "content/books",
            bookSlug(b),
            "book.json",
          )?.arcs ?? []
        ).map((a) => at("content/reflections", bookSlug(b), `${a.id}.json`)),
      );
      // content/reflections/{book}/book.json: the 8-question set at the end of the book
      const books = BOOKS.filter((b) =>
        existsSync(at("content/reflections", bookSlug(b), "book.json")),
      ).length;
      return {
        id: "reflections",
        title: "Guided reflections for every arc, book and path",
        done: "A set of 5 questions, with no right answers, when the reader finishes each arc of a book and in each path session, and a set of 8 at the end of each book. They climb from Notice (what the text says) to Wonder (why it says it so) to Weigh (what it means, where readers disagree), and every set ends with a personal spiritual question. Answers save to the Journal, and a later read can add a new answer beside the old one.",
        n: arcs.filter((f) => existsSync(f)).length,
        of: arcs.length,
        detail: `Rob, 2026-12-13. Arcs so far; book sets ${books} of ${BOOKS.length}. None per chapter. Each arc's and book's existing reflection prompt becomes its closing question. The card is built (2026-12-13): wherever a book has a set, the arc's or book's finishing card offers its questions or a blank page, each answer saved on its own and dated, and the Journal groups them by book and arc with re-answers stacked (/design/reflections); all 66 books have sets (2026-12-13), each checked verse by verse against the BSB by a second agent. Written by Opus a book at a time in quiz order, marked draft. All optional: the Explorer stamp is every chapter read, and an answer on the book of 20 words, or 75 across its answers, adds Explorer plus, a small diamond inside the open one (Rob, 2026-12-13). Saving needs the Journal (row 9)`,
      };
    })(),
  ];
}

/**
 * Every design mock under /design, and whether Rob has approved it
 * (Rob, 2026-12-12: "a directory of design mocks ... with an approved or
 * draft tag"). Approved means the look is settled; draft means it waits on
 * him. Add each new mock here when it lands.
 */
export const DESIGN_MOCKS: {
  title: string;
  href: string;
  status: "approved" | "draft";
  note: string;
  made: string;
}[] = [
  {
    title: "Guided reflection",
    href: "/design/reflections",
    status: "draft",
    note: "The end of Ruth 2: five questions or a blank page, every box optional, then Any other thoughts?. States: fresh, answered today, answered on an earlier read (the old answer shown dated above a new box), blank page",
    made: "2026-12-13",
  },
  {
    title: "A book's states on the shelf",
    href: "/design/book-states",
    status: "draft",
    note: "Ruth unread, in progress, stamped, and with the Scholar seal in bronze, silver and gold. The stamp is every chapter read; a reflection of 20 words, or 75 across the book's, adds Explorer plus; the book test adds the seal",
    made: "2026-12-12",
  },
  {
    title: "My Journey, rethought",
    href: "/design/journey-rethink",
    status: "approved",
    note: "Road page cut, levels kept: pick a portrait, two or three new ones a level, named people from level 10, never Jesus or God. The row turns over to sets: cards to decks, chapters to books, stamps to passports, each a fan with the latest on top and one progress bar; a leather cover for every book, its words and framing by kind of book; awards for using Myrtle: days in a row, listening, watching, questions answered, reflections, notes, highlights, saved verses, words looked up, places visited. All ten are counted since 2026-12-13: listening and Watch mode by the hour, each glossary entry and Atlas place once",
    made: "2026-12-12",
  },
  {
    title: "Passports on My Journey",
    href: "/design/journey-passports",
    status: "draft",
    note: "Every path its own passport, as every book its own card back: own leather, foil emblem and border; started ones open to flip through, the rest lie dim. A: a shelf on the hub; B: larger, on their own page",
    made: "2026-12-12",
  },
  {
    title: "Home path card as a passport",
    href: "/design/home-path",
    status: "draft",
    note: "C, the lead: a small plain passport beside the next stamp, that grows out of the card and opens to flip through; A and B were the first tries",
    made: "2026-12-12",
  },
  {
    title: "Elsewhere in the world",
    href: "/design/world",
    status: "approved",
    note: "Numbered dots on a small world map, events listed below; built on era and book pages",
    made: "2026-12-12",
  },
  {
    title: "Passport and path awards",
    href: "/design/passport",
    status: "approved",
    note: "Approved 2026-12-11; the path test that sets the Scholar seal is built (2026-12-13)",
    made: "2026-12-11",
  },
  {
    title: "Deck cards",
    href: "/design/deck",
    status: "approved",
    note: "Lift and flip, 240 in grids and 300 alone; live on My Journey, the Cards page, the review and the paths (approved 2026-12-12)",
    made: "2026-12-11",
  },
  {
    title: "Quiz stamp and sources",
    href: "/design/quiz-and-sources",
    status: "draft",
    note: "The Explorer stamp in the quiz, and quiet places for an idea's sources",
    made: "2026-12-11",
  },
  {
    title: "Rolodex picker",
    href: "/design/rolodex",
    status: "approved",
    note: "Live on book and era pages",
    made: "2026-12-11",
  },
  {
    title: "Design review: one recipe per job",
    href: "/design/consolidation",
    status: "approved",
    note: "Each job done more than one way, today beside the one kept; Rob approved 2026-12-13, being applied",
    made: "2026-12-13",
  },
  {
    title: "At a glance",
    href: "/design/glance",
    status: "draft",
    note: "Waiting on you",
    made: "2026-12-11",
  },
  {
    title: "Music under each chapter",
    href: "/design/sound-beds",
    status: "draft",
    note: "Listen and mark the music to keep",
    made: "2026-12-11",
  },
  {
    title: "Book stamps and seals",
    href: "/design/stamps",
    status: "approved",
    note: "Green globe stamp for Explorers; bronze, silver and red-wax gold seals for Scholars",
    made: "2026-12-10",
  },
  {
    title: "Card backs: Genesis deck",
    href: "/design/card-backs",
    status: "approved",
    note: "Deck back from the book's scene and cast medallions",
    made: "2026-12-10",
  },
  {
    title: "Card backs by era, and the path card",
    href: "/design/path-card",
    status: "draft",
    note: "Superseded: the home path card moves to the passport instead (Rob, 2026-12-12)",
    made: "2026-12-10",
  },
];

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
  "Speaking poses in Watch mode",
  "Paths as passports, with stamps and the path test's Scholar seal",
  "Book awards: the Explorer stamp, Explorer plus and the Scholar seals",
  "Key-idea decks and chapter quizzes for all 66 books",
  "The Atlas, with eras, journeys and pins sized by importance",
  "Era front doors and Elsewhere in the world",
  "The glossary: people, places and words",
  "Guided reflections and the Journal",
  "Look it up (the mini reader)",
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
  {
    date: "2026-12-09",
    title: "Atlas on this page",
    summary:
      "The Atlas now has its own section here. It showed one gap: the 94 powers in the era borders have no cards (content/powers.json was planned on 2026-12-07 but never written), so clicking a power opens nothing. To bring to Rob after the audit.",
  },
  {
    date: "2026-12-09",
    title: "Lighter pages",
    summary:
      "Every page carried the whole journey catalog (about 460 KB) for the header badge; it now loads once per visit from /api/journey, so a page like /beyond fell from 643 KB to 141 KB. The art page no longer downloads all 164 full-size scene images up front (16 MB); each loads when opened. Small medallions use a new 192px file instead of the 640px one (1.7 MB for all 217, against 12 MB). Production builds read the content once instead of once per page. My Journey loads its review questions and card faces only on the sections that use them: /journey fell from 2.9 MB to 156 KB.",
  },
  {
    date: "2026-12-09",
    title: "Atlas panels from the one sheets",
    summary:
      "A place's panel on the Atlas now shows the same short lines as its glossary hover card (Then, Today, Known for) and links to its glossary page, so the facts are written once. Powers work the same way: a border whose empire has a glossary sheet of type power opens a card from that sheet (Assyria is the first, for the Neo-Assyrian Empire), instead of the separate powers file planned on 2026-12-07. The other powers need their sheets written.",
  },
  {
    date: "2026-12-09",
    title: "Award wording and My Journey layout",
    summary:
      "The book award said bookmark in five places a reader sees (chapter end, book test, My Journey books, the new-award moment); it now says stamp, or seal for the tiered Scholar award. My Journey's loading state keeps a screen's height, so the footer no longer jumps (layout shift was 0.77).",
  },
  {
    date: "2026-12-09",
    title: "Still open from the audit",
    summary:
      "Updated 2026-12-13. Fixed since: the glossary page sends only the links each entry shows; the Atlas sends only what the map draws (its details load later); image resizing is back on with Pro, so pictures come at the size a phone needs. Still open: about 330 KB of script on every page (fast pages, step 6), and a full link and console crawl of every page. None of these breaks a page.",
  },
];

/**
 * Rob's home base for reviewing (Rob, 2026-12-11: "with a link to the review
 * pages so i have home base? make a review table"): every page waiting on his
 * eye or his call, what to decide there, and where it stands. Counts are read
 * off disk; the rest is kept by hand as reviews open and close.
 */
export type Review = {
  title: string;
  href: string;
  decide: string;
  state: string;
  /** Holding up other work, or the next go-live. */
  blocks?: string;
  /** Set once the review is settled: how it closed. Shown under Completed. */
  closed?: string;
};

export function reviews(): Review[] {
  const beds = json<{
    approved?: string[];
    chapters?: Record<string, unknown>;
  }>("data/audio/beds.json");
  const placed = Object.keys(beds?.chapters ?? {}).length;
  const kept = beds?.approved?.length ?? 0;
  const whole = json<{ sessions?: { status?: string }[] }>(
    "content/paths/whole-story.json",
  );
  const steps = whole?.sessions ?? [];
  const drafts = steps.filter((x) => x.status === "draft").length;
  return [
    {
      title: "Guided reflections: the Genesis and Ruth sets",
      href: "/design/reflections",
      decide:
        "Read the questions for tone and length, and whether they land; say what to change.",
      state: "2 of 66 books written, as drafts",
      blocks: "the sets for the other 64 books",
    },
    {
      title: "Tier metal colours",
      href: "/design/consolidation#tiers",
      decide: "The award metals disagree between files: pick one set.",
      state: "Shown side by side",
    },
    {
      title: "58 new stand-in faces",
      href: "/generated-art#pro-stand-ins",
      decide: "Flag any face that looks wrong; Claude picked them.",
      state: "Live; picks moved without asking, as agreed",
    },
    {
      title: "The Whole Story, Arcs 1 to 7",
      href: "/path/in-the-beginning",
      decide:
        "Read the path from creation to new creation; say what to change, and whether it goes live as a draft now.",
      state: `${steps.length} steps written, ${drafts} marked draft; on dev only`,
      blocks: "the next go-live, and the path test",
      closed: "Live as a draft on main, 2026-12-13 (a32ad038)",
    },
    {
      title: "Passport and path awards",
      href: "/design/passport",
      decide:
        "Approved 2026-12-11. Next: the path test that sets the Scholar seal.",
      state: "Mock done; on dev only",
      closed:
        "Approved 2026-12-11; passports and the path test live 2026-12-13",
    },
    {
      title: "Elsewhere in the world: live on an era",
      href: "/eras/divided-kingdom#elsewhere",
      decide:
        'See the map with powers among the events, and "Part of:" linking an event to its power.',
      state: "On dev, waiting on you",
      closed: "Live on main 2026-12-13; the mock was approved 2026-12-12",
    },
    {
      title: "A power sheet",
      href: "/glossary/place-han-dynasty",
      decide:
        'One of the 47 "Kingdom or empire" sheets, with "Events in its time". Powers with no link to Israel also get "Meanwhile in the Bible\'s story" (try /glossary/place-olmec).',
      state: "47 drafts; on dev only",
      closed: "Live as drafts on main 2026-12-13",
    },
    {
      title: "Music under each chapter",
      href: "/design/sound-beds",
      decide: "Listen and mark the music to keep.",
      state: `${kept} of ${placed.toLocaleString()} chapters kept`,
    },
    {
      title: "Key-idea check findings",
      href: "https://github.com/rchipman/myrtle/pull/2",
      decide: "Read the scripture and sources findings; keep, fix or close.",
      state: "Draft PR 2",
    },
    {
      title: "Quiz check findings",
      href: "https://github.com/rchipman/myrtle/pull/1",
      decide: "The fixes are applied; close the PR if you agree.",
      state: "Draft PR 1",
    },
  ];
}

/** What should be on dev and checked before the next go-live to main. */
export const NEXT_LIVE: readonly {
  item: string;
  state: string;
  /** Set once it is on main. Shown under Completed. */
  shipped?: string;
}[] = [
  {
    item: "Fast pages: every page made in under 2 s, popular pages made ahead of time (docs/plans/next-release.md, Part A)",
    state: "Steps 1 and 2 of 8 done on dev: unopened pages 3 to 4 times faster",
  },
  {
    item: "Glossary: the last 38 entries get a summary and a sourced claim",
    state: "Done on dev; live with the release",
  },
  {
    item: "The 71 missing names in the narrator's voice",
    state: "Quote sent: under $0.10; waiting on Rob",
  },
  {
    item: "Atlas pin sizes on the book, era and place maps",
    state: "To do",
  },
  {
    item: "Click through the production build, then npm run build:main",
    state: "Once, when Parts A and B are both done (about 2026-12-23)",
  },
  {
    item: "Speed pass: art through the image resizer, home hero loads first",
    state: "On dev, ready",
    shipped: "a32ad038, 2026-12-13",
  },
  {
    item: "Explorer stamp inks in through the quiz; an idea's sources behind a quiet link",
    state: "On dev, ready",
    shipped: "a32ad038, 2026-12-13",
  },
  {
    item: "The Whole Story, Arcs 1 to 7, as a draft",
    state: "Your call: now or later",
    shipped: "a32ad038, 2026-12-13",
  },
  {
    item: "Vercel builds main only (vercel.json)",
    state: "On dev, ready",
    shipped: "a32ad038, 2026-12-13",
  },
  {
    item: "Passports live: the Whole Story and each path get theirs, and My Journey shows them",
    state:
      "On dev, ready (the topic paths borrow the Whole Story's stamp drawings for now)",
    shipped: "a32ad038, 2026-12-13",
  },
  {
    item: "Key-idea cards flip: the card back on the deck and in My Journey, one card size, every idea checked to fit",
    state: "Mock first",
  },
  {
    item: "Page skeletons: each page holds its shape while it loads, so nothing jumps (less layout shift)",
    state: "On dev: 8 pages measured, only the book page jumped, now fixed",
    shipped: "a32ad038, 2026-12-13",
  },
  {
    item: "Four new faces: Solomon, Jeremiah, Baruch and Jonah get their own sketch",
    state: "On dev, on the portraits page for you",
    shipped: "a32ad038, 2026-12-13",
  },
  {
    item: "Click through dev: home, a chapter, a book, an idea, the quiz, the Whole Story and a step",
    state: "To do before the build",
    shipped: "a32ad038, 2026-12-13",
  },
  {
    item: "npm run build:main passes, then main moves and the live site is checked",
    state: "To do",
    shipped: "a32ad038, 2026-12-13",
  },
];

/**
 * The two halves of the work, side by side at the top of /status: what Claude
 * needs from Rob, and what Claude is tracking for itself. Kept by hand (Rob,
 * 2026-12-13); a line leaves when it is settled. Reviews with a page to look
 * at live in reviews() instead.
 */
export type Ask = {
  item: string;
  /** What it holds up, or why it matters. */
  why?: string;
  /** A page or link to act on. */
  href?: string;
};

export const NEEDS_ROB: readonly Ask[] = [
  {
    item: "Read the reflection sets, now in all 66 books (draft). Tone calls flagged by the writers: Nahum 3, Joel 3:3, Malachi 2 (divorce), Judges 19, 2 Samuel 13 (Tamar), Ezra 10 (foreign wives)",
    why: "Draft until Rob has read them; any change of tone is a rewrite pass",
    href: "/design/reflections",
  },
  {
    item: "Voice the 71 missing names (12 people, 59 places) with Gemini Flash TTS through Batch, in the Whole Story voice (Sulafat): under $0.10 for two takes each. Yes or no?",
    why: "Holds up the names row (Part A). It will not be Bob Souer's voice: his reading never says these names cleanly, and his voice can't be made",
  },
  {
    item: "Set the deep-dive format together (about 45 minutes)",
    why: "Holds up deep dives 2 to 10 (after this release)",
  },
  {
    item: "The look for the testament and whole-Bible awards (about 30 minutes)",
    why: "Holds up the awards row (after this release)",
  },
  {
    item: "The donation account (Ko-fi or GitHub Sponsors)",
    why: "Holds up the Keep Myrtle free page",
  },
  {
    item: "Before the donation button goes live: a Myrtle team on Vercel Pro, paid personally, with the project and domains moved into it",
    why: "Tell Claude if this is already done",
  },
  {
    item: "Click the confirmation link the registry emails for myrtlebible.org and .com",
    why: "Tell Claude if this is already done",
  },
  {
    item: "Whether entity paths (goal 3) mean what we took them to mean",
    why: "Before the first 5 are written (Part B)",
  },
  {
    item: "Flag cast portraits or stand-in faces that look wrong",
    why: "Nothing waits; Claude picks and moves them meanwhile",
    href: "/generated-art",
  },
];

/** Claude's own queue, in order; the first line is what it works on next. */
export const CLAUDE_TRACKING: readonly Ask[] = [
  {
    item: "Fast pages, steps 3 to 8, then Atlas pin sizes on the other maps",
    why: "Next. Part A done on dev about 2026-12-19",
  },
  {
    item: "Part B: the 10th path (The Line of David, Rob 2026-12-13), CC art at path stops, Elsewhere sheets, the first 5 entity paths",
    why: "Agents in the background; done about 2026-12-23, then the one release to main",
  },
  {
    item: "The audit's last open item: a link and console crawl of every page",
    why: "Before the release to main",
  },
  {
    item: "Speed Insights stays on the free tier until launch; Plus ($10 a month) reconsidered for launch month",
  },
];

/**
 * What landed on dev, a line per piece of work (summaries, not commits),
 * newest day first. Rob, 2026-12-11: "update the status page from our work
 * today in dev". Dev reaches the live site when it is merged to main.
 */
export const RECENT: readonly {
  date: string;
  title: string;
  summary: string;
}[] = [
  {
    date: "2026-12-13",
    title: "Guided reflections for all 66 books",
    summary:
      "The other 64 books now have reflection sets in the Genesis and Ruth journal-prompt tone: 221 arc sets of 5 and a set of 8 at the end of every book, 1,617 questions in all. Each arc's and book's old reflection prompt closes its set word for word. A second agent then checked every question against the Bible text and corrected 404 of them, mostly quotes put into BSB wording, a few dozen facts (who did what, numbers, refs). Draft, for Rob's read.",
  },
  {
    date: "2026-12-13",
    title: "Reflections rewritten as journal prompts",
    summary:
      "After Rob's first read, every Genesis and Ruth question now names one thing from the passage and gives a short journal prompt about the reader's life or the world now (Rob: “more like journal prompts than a literature class”), with no right answers. Hard passages turn to God or the world, not the reader's own life. Draft, for Rob's second read.",
  },
  {
    date: "2026-12-13",
    title: "Glossary whole: the last 38 entries have a sourced claim",
    summary:
      "The 38 entries left were the Elsewhere civilisations, from the Aztecs to the Zapotecs. Each already had a summary and a sourced sheet, so each now carries one claim taken from its own sheet with its source, chosen so its dates agree with the summary on the same page. Every tagged person, place and word is now whole. On dev; goes live with the next release.",
  },
  {
    date: "2026-12-13",
    title: "Fast pages, steps 1 and 2: unopened pages made 3 to 4 times faster",
    summary:
      "Timed every page kind on myrtlebible.org: a page nobody had opened took 3 to 10 s, cached ones 0.1 to 0.3 s. Profiling showed the scripture reference parser re-reading the same references on every page, and the book list, journey and awards rebuilt again and again. Both are now worked out once and kept. Locally an unopened page takes 0.25 to 1 s (was 1.5 to 3.2) and the build 2 min 27 s (was 3 min 25 s). On dev; goes live with the next release.",
  },
  {
    date: "2026-12-13",
    title: "Next release planned; /status shows what is open",
    summary:
      "Rob approved the next release: Part A (fast pages, the last 38 glossary entries, the 71 missing spoken names, pin sizes on every map) and Part B (the 10th path, CC art at path stops, more Elsewhere sheets, the first 5 entity paths), in docs/plans/next-release.md. /status now opens with Needs Rob and Claude is tracking, and settled items fold into Completed. npm run build:main stops if /status was not updated for the release. On dev.",
  },
  {
    date: "2026-12-13",
    title: "Released to the live site",
    summary:
      "Everything on dev since 2026-12-11 (214 commits) went to main at a32ad038 and is live on myrtlebible.org: passports and path awards, the new award rules, guided reflection cards, the design consolidation, the speed work and skeletons, the sized Atlas pins, portraits for every speaker, the Elsewhere maps and more.",
  },
  {
    date: "2026-12-13",
    title: "Atlas pins sized by importance",
    summary:
      "Pins come in three sizes by how often Scripture names a place, raised by the key ideas it appears in: 46 large, 80 medium, 150 small. Zoomed out, the small pins step back until zoom 6, unless one is the focus or in the moment. Live.",
  },
  {
    date: "2026-12-13",
    title: "Loading skeletons on every page",
    summary:
      'Each kind of page draws its shape while it loads instead of a blank or "Loading…", so nothing jumps. Layout shift measured on the production build at phone size: /journey 0.007 (was 0.77), the Ruth test 0.007, the Atlas 0.054, Genesis 1 0.001. Live.',
  },
  {
    date: "2026-12-13",
    title: "Pictures and maps load for speed",
    summary:
      "The maps on book, era and place pages load only when the reader scrolls near them, and each page's first big picture is fetched first. Genesis now sends 1.4 MB on load instead of 3.4 MB. Links prefetch on hover or touch only. Live.",
  },
  {
    date: "2026-12-13",
    title: "Guided reflection cards",
    summary:
      "At the end of an arc or a book, a short set of questions, one card at a time; answers are dated in the Journal and count toward Explorer plus (20 words in one answer, or 75 across a book). Sets written for Genesis and Ruth; the rest wait on Rob's read. Live, draft.",
  },
  {
    date: "2026-12-13",
    title: "Design review, last pass",
    summary:
      "/design is current: one recipe each for buttons, switches, filter pills, progress bars, panels, headings, toasts, the close button and the draft badge, plus an Atlas pins specimen. The eyebrows mock is gone now its picks are live. Live.",
  },
  {
    date: "2026-12-12",
    title: "The Bible by the numbers",
    summary:
      "The Read page now ends with the whole Bible by the numbers: 727,413 words, every book's length as a bar, where God, Jesus, Moses, David, Job and Solomon speak book by book, who speaks most, the people, places and ideas named most, and how the text names God. The story-in-order cards now show the leather book covers. Draft.",
  },
  {
    date: "2026-12-12",
    title: "Explorer cards",
    summary:
      "In Explorer mode a reader can now take a key idea's card without answering its questions. Look for \"Take the card\" on the last page or beside a question. The card wears an open diamond until its questions are answered, then the diamond turns gold. A full deck with any Explorer card keeps the open diamond on its bar. Scholar mode still asks every question, and a Scholar's path counts only answered cards. Draft.",
  },
  {
    date: "2026-12-12",
    title: "58 new stand-in takes",
    summary:
      "Ten new Flash study sheets gave 58 more faceless takes: young kings, old kings, kings, foreign kings, Babylonians, priests, the high priest, young men, prophets and angels. Now no two named people in one book share a face, and no two named people in one chapter do either. Unnamed speakers, like a messenger or a voice from heaven, may still repeat. Cost about $0.20. Draft.",
  },
  {
    date: "2026-12-12",
    title: "No shared faces in a book or a scene",
    summary:
      "Stand-in faces may repeat across the Bible, but not inside one book's cast, and never among the people who speak in the same chapter. Shadrach, Meshach and Abednego now each have their own face. Book repeats went from 80 to 27 and speaker repeats in a chapter from 311 to 45; the rest need new stand-in takes (angels, kings, priests, Babylonians, crowds). The LORD's own page now shows God's mark, the hand, never a face. Draft.",
  },
  {
    date: "2026-12-12",
    title: "Cast portraits settled",
    summary:
      "Rob went through the 21 portraits Claude was least sure of and agreed its picks: Barabbas now looks like a rough rebel, Diotrephes a plain church leader, and the ear, eye, foot and head of 1 Corinthians 12 a group, one body. With them go the 203 other suggested swaps, 55 people and 148 speakers who wear a better stand-in we already had. The portrait picker is retired. All draft.",
  },
  {
    date: "2026-12-12",
    title: "Four Gospels, one life",
    summary:
      "A new page sets Matthew, Mark, Luke and John side by side where they differ: when Jesus cleared the temple, the two family trees, the woman with the perfume, the day of the Last Supper, the sign on the cross and who came to the tomb. Each gives what scholars say about why, every view at its strongest, and leaves the call to the reader. Linked from the Jesus era front door, the four Gospel book pages and three new Did you know? cards. All draft.",
  },
  {
    date: "2026-12-12",
    title: "Notes on hard chapters",
    summary:
      "52 chapters, from Judges 19 and 2 Samuel 13 to the 2 Kings sieges and Lamentations, now carry a short note above the text: what happens and why the Bible tells it, linked to a new page, Why the Bible tells hard stories. When autoplay reaches one, the reading waits on a card with I understand or Skip to the next chapter, while music and scene sound keep playing. A switch in Reading settings turns the notes and the pause off. All draft.",
  },
  {
    date: "2026-12-12",
    title: "Speaking poses in Watch mode",
    summary:
      "55 people and stand-ins have a second sketch with one hand raised. In the Atlas's Watch mode and the read-along, a speaker's medallion fades to it while they talk, then back. They cover about 96% of the lines spoken by anyone but God, who is still shown only as the hand. Christ on the Damascus road is a light only. All draft; see Speaking poses on /generated-art.",
  },
  {
    date: "2026-12-11",
    title: "Quiz check, applied",
    summary:
      "Every chapter and idea quiz in the 66 books, Beyond and the Abraham deep dive was checked by hand against the BSB (6,410 questions). All 485 questions that needed a fix are fixed: 380 corrected, 105 rewritten so their verse answers them. 45 key ideas got the sentence their quiz asks about, and 582 idea questions now point at the page that answers them, including the pages set one too low in Numbers, Deuteronomy and 2 Samuel. All still draft.",
  },
  {
    date: "2026-12-11",
    title: "Music under every chapter",
    summary:
      "All 1,189 chapters have a music layer (618 had one), placed by mood from the pieces we have, with scene sound only where a scene plainly has one; parallel passages share picks. All draft until Rob hears it. /design/sound-beds plays each stretch, swaps pieces (the new one plays at once), levels each piece in dB, swaps or flags each chapter's painted scenes, marks a chapter heard and exports the changes.",
  },
  {
    date: "2026-12-11",
    title: "A painted scene for every chapter",
    summary:
      "Every chapter now shows a painted scene from verse 1 (323 showed none, 6 more had none at the start): psalms in the temple, letters in their readers' cities, Leviticus at the tabernacle, Revelation on Patmos, and rooms and courts where a stretch is indoors. All draft. The Painted scenes column counts them.",
  },
  {
    date: "2026-12-11",
    title: "Sources for path stops",
    summary:
      "A path stop can now carry sourced claims for its recap, See it caption and reflect question, checked like a key idea's, and the validator flags wording that reads like a fact from outside the Bible with no claim behind it (16 fields in 4 draft paths today). This comes before the Whole Story rewrite.",
  },
  {
    date: "2026-12-11",
    title: "A lighter Atlas page",
    summary:
      "The Atlas page sent 1,096 KB, most of it card data; it now sends 615 KB and fetches the cards' details once the map is up. One font fewer is preloaded on every page. Step 6 of the speed plan, begun.",
  },
  {
    date: "2026-12-11",
    title: "Eyebrow labels, picked and applied",
    summary:
      "The eyebrows review (since retired from /design) laid out the 178 small all-caps labels (about 24 different styles) beside two or three alternatives each, and Rob's picks are now applied through four new type styles: sentence-case section headings, small-caps kickers, icons in place of chip labels, sentence-case counts and badges, and italic headings inside the Bible text. Map labels and the brand are unchanged. Then, at Rob's word, the kickers grew larger, heavier and full ink, with their icons centred.",
  },
  {
    date: "2026-12-11",
    title: "Portraits, to check",
    summary:
      "/design/portraits shows all 320 people in the cast with the AI sketch and the AI-off stand-in side by side, how sure we are the portrait fits (17 under 60 of 100, the least sure first), and a flag, pick and note for each, exported as JSON.",
  },
  {
    date: "2026-12-11",
    title: "Feedback goes to support@myrtlebible.org",
    summary: "The /report page gives the address Rob set up on the new domain.",
  },
];

/**
 * The Atlas on /status (Rob, 2026-12-09: "the atlas is not represented in the
 * status page ... places, powers, journeys, eras... whatever else we add"):
 * each layer the map draws, counted from the content, and every journey on
 * its own row for review.
 */
export type AtlasLayer = {
  id: string;
  title: string;
  /** What the layer is, in a line. */
  what: string;
  total: number;
  /** Measures against the total (or their own `of`). */
  measures: { label: string; cell: Cell }[];
  note?: string;
};

export type JourneyRow = {
  id: string;
  title: string;
  era: string;
  people: string[];
  stops: number;
  located: number;
  status: string;
};

type RawPlace = {
  id: string;
  name: string;
  portrait?: string;
  say?: unknown;
  claims?: unknown[];
  location?: unknown;
  status?: string;
};

const approved = (s?: string) => s === "approved";

export function atlasStatus(): {
  layers: AtlasLayer[];
  journeys: JourneyRow[];
} {
  const places = folder<RawPlace>("places");
  const located = new Set(places.filter((p) => p.location).map((p) => p.id));
  const people = new Map(
    folder<{ id: string; name: string }>("people").map((p) => [p.id, p.name]),
  );
  const journeys = folder<{
    id: string;
    title: string;
    era: string;
    people: string[];
    stops: { place: string }[];
    status?: string;
  }>("journeys");
  const events =
    json<{ events: { status?: string; image?: unknown; detail?: string }[] }>(
      "content/world-events.json",
    )?.events ?? [];
  const powerCards =
    json<{ powers: { name: string; status?: string }[] }>("content/powers.json")
      ?.powers ?? [];
  const doors =
    json<{ eras: Record<string, unknown> }>("content/era-doors.json")?.eras ??
    {};
  const maps = BOOKS.flatMap((b) => {
    const m = json<{
      events: { place?: string; location?: unknown; status?: string }[];
    }>("content/books", bookSlug(b), "map.json");
    return m ? [m.events] : [];
  });
  const mapEvents = maps.flat();

  // the powers the map draws: every realm in the era borders and the event shapes
  const drawn = new Set<string>();
  for (const f of files("public/atlas/borders")) {
    const d = json<{
      features?: { properties?: { name?: string } }[];
      shapes?: Record<string, unknown>;
    }>("public/atlas/borders", f);
    for (const ft of d?.features ?? [])
      if (ft.properties?.name) drawn.add(ft.properties.name);
    for (const k of Object.keys(d?.shapes ?? {})) drawn.add(k.split("@")[0]);
  }
  const cards = new Set(powerCards.map((p) => p.name));

  const of = (n: number, total: number): Cell => ({ n, of: total });
  const eraIds = [
    "creation",
    "patriarchs",
    "exodus",
    "conquest-judges",
    "kingdom",
    "divided-kingdom",
    "exile",
    "return",
    "jesus",
    "early-church",
    "after-the-bible",
  ];
  const withBorders = eraIds.filter((e) =>
    existsSync(at("public/atlas/borders", `${e}.json`)),
  ).length;

  const journeyRows: JourneyRow[] = journeys
    .map((j) => ({
      id: j.id,
      title: j.title,
      era: j.era,
      people: j.people.map((id) => people.get(id) ?? id),
      stops: j.stops.length,
      located: j.stops.filter((s) => located.has(s.place)).length,
      status: j.status ?? "draft",
    }))
    .sort(
      (a, b) =>
        eraIds.indexOf(a.era) - eraIds.indexOf(b.era) ||
        a.title.localeCompare(b.title),
    );

  return {
    layers: [
      {
        id: "places",
        title: "Places",
        what: "Pins with a sheet: where it was and how sure we are",
        total: places.length,
        measures: [
          { label: "Located", cell: of(located.size, places.length) },
          {
            label: "Pronunciation",
            cell: of(places.filter((p) => p.say).length, places.length),
          },
          {
            label: "Sourced claims",
            cell: of(
              places.filter((p) => (p.claims?.length ?? 0) > 0).length,
              places.length,
            ),
          },
          {
            label: "Picture",
            cell: of(places.filter((p) => p.portrait).length, places.length),
          },
          {
            label: "Approved",
            cell: of(
              places.filter((p) => approved(p.status)).length,
              places.length,
            ),
          },
        ],
        note: "Some can't be located by anyone (Eden); they stay off the map.",
      },
      {
        id: "powers",
        title: "Powers",
        what: "Empires and kingdoms in the era borders, each with a card",
        total: drawn.size,
        measures: [
          {
            label: "Card written",
            cell: of([...drawn].filter((n) => cards.has(n)).length, drawn.size),
          },
          {
            label: "Approved",
            cell: of(
              powerCards.filter((p) => approved(p.status)).length,
              drawn.size,
            ),
          },
        ],
        note: powerCards.length
          ? undefined
          : "Planned 2026-12-07 (content/powers.json); no cards written yet, so a click on a power has nothing to open.",
      },
      {
        id: "journeys",
        title: "Journeys",
        what: "Routes drawn stop by stop through located places",
        total: journeys.length,
        measures: [
          {
            label: "Every stop located",
            cell: of(
              journeyRows.filter((j) => j.located === j.stops).length,
              journeys.length,
            ),
          },
          {
            label: "Approved",
            cell: of(
              journeys.filter((j) => approved(j.status)).length,
              journeys.length,
            ),
          },
        ],
        note: "Rob wants to review how journeys work and animate.",
      },
      {
        id: "eras",
        title: "Eras",
        what: "The timeline along the bottom, each with a front door",
        total: eraIds.length,
        measures: [
          {
            label: "Front door",
            cell: of(eraIds.filter((e) => e in doors).length, eraIds.length),
          },
          { label: "Borders", cell: of(withBorders, eraIds.length) },
        ],
      },
      {
        id: "world-events",
        title: "World events",
        what: "What else was happening, pinned where it happened",
        total: events.length,
        measures: [
          {
            label: "Picture",
            cell: of(events.filter((e) => e.image).length, events.length),
          },
          {
            label: "Detail",
            cell: of(events.filter((e) => e.detail).length, events.length),
          },
          {
            label: "Approved",
            cell: of(
              events.filter((e) => approved(e.status)).length,
              events.length,
            ),
          },
        ],
      },
      {
        id: "map-events",
        title: "Book map events",
        what: "Each book's own story events, pinned to their verses",
        total: mapEvents.length,
        measures: [
          { label: "Books with a map", cell: of(maps.length, BOOKS.length) },
          {
            label: "Pinned",
            cell: of(
              mapEvents.filter((e) => e.place || e.location).length,
              mapEvents.length,
            ),
          },
          {
            label: "Approved",
            cell: of(
              mapEvents.filter((e) => approved(e.status)).length,
              mapEvents.length,
            ),
          },
        ],
      },
    ],
    journeys: journeyRows,
  };
}
