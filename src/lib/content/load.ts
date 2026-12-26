/**
 * Loads every content file under content/ and parses it against the schema.
 *
 *   content/sources.json                 Source[]
 *   content/sources/<batch>.json         Source[] (one file per drafting batch)
 *   content/{people,places,objects,themes}/<id>.json   Entity
 *   content/books/<id>/book.json         Book
 *   content/books/<id>/ideas/<id>.json   KeyIdea
 *   content/books/<id>/quizzes/<id>.json Quiz
 *   content/books/<id>/chapters/<id>.json Quiz (a chapter quiz, `chapter` set)
 *   content/books/<id>/map.json          BookMap (its key events on the Atlas)
 *   content/books/<id>/reception.json    Reception (Through the ages)
 *   content/beyond/<era>/era.json        BeyondEra
 *   content/beyond/<era>/ideas/<id>.json BeyondIdea
 *   content/beyond/<era>/quizzes/<id>.json BeyondQuiz
 *   content/art/portraits.json           PortraitAsset[]
 *   content/art/scenes.json              SceneManifest
 *   content/art/cards.json               CardArtManifest (idea-card tiles)
 *   content/art/books.json               BookArtManifest (opened-book pictures)
 *   content/art/chapters.json            ChapterArtManifest (outside pictures for chapters)
 *   content/art/ideas.json               IdeaArtManifest (pictures for each key idea's pages)
 *   content/did-you-know/<id>.json       DidYouKnow
 *   content/verses.json                  VerseList (verses for the Did you know card)
 *   content/world-events.json            WorldEventList (the date card's "Around the same time")
 *   content/event-sheets/<id>.json       EventSheet (a world event's one sheet)
 *   content/hard-chapters.json           HardChapterList (notes above hard chapters, and their page)
 *   content/four-gospels.json            FourGospels (where and why the Gospels differ)
 *   content/powers.json                  PowerList (the Atlas's powers, by Cliopatria name)
 *   content/echoes/<id>.json             Echo (modern media asides)
 *   content/reference/<id>.json          ThenNow
 *   content/paths/<id>.json              Path
 *   content/journeys/<id>.json           Journey (Atlas routes)
 *   content/deep-dives/<id>.json         DeepDive
 *   content/journey/stations.json        Station[]
 *   content/journey/awards.json          Award[]
 *
 * Problems are collected rather than thrown, so the validator can report them all
 * at once; the app calls `loadContentOrThrow`.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join, relative } from "node:path";
import { z } from "zod";
import { ERA_PLACE, standInTake } from "../art";
import {
  Award,
  BeyondEra,
  BeyondIdea,
  BeyondQuiz,
  Book,
  CardArtManifest,
  BookArtManifest,
  ChapterArtManifest,
  type ChapterArtImage,
  IdeaArtManifest,
  type BookArtImage,
  type CardTile,
  DidYouKnow,
  VerseList,
  type VerseOfTheDay,
  WorldEventList,
  type WorldEvent,
  EventSheet,
  HardChapterList,
  type HardChapter,
  type HardStoriesPage,
  PowerList,
  BookMap,
  Reception,
  type Power,
  type BookMapEvent,
  Echo,
  Entity,
  KeyIdea,
  Path,
  Journey,
  DeepDive,
  FourGospels,
  PortraitAsset,
  Quiz,
  SceneManifest,
  Source,
  Station,
  ThenNow,
} from "./schema";
import { SHOW_DRAFTS } from "../drafts";
import { liftCites } from "./footnotes";

export type Located<T> = T & { file: string };
export type Issue = {
  file: string;
  path?: string;
  message: string;
  level: "error" | "warning";
};

export type Content = {
  sources: Located<Source>[];
  entities: Located<Entity>[];
  books: Located<Book>[];
  ideas: Located<KeyIdea>[];
  quizzes: Located<Quiz>[];
  /** Beyond: eras, and their key ideas and quizzes (kept apart from the books'). */
  eras: Located<BeyondEra>[];
  beyondIdeas: Located<BeyondIdea>[];
  beyondQuizzes: Located<BeyondQuiz>[];
  portraits: Located<PortraitAsset>[];
  scenes: Located<SceneManifest["scenes"][number]>[];
  /** Scene ids for the opening-screen rotation. */
  openingScenes: string[];
  /** Idea-card tiles, one entry per "<book>/<idea>" key. */
  cardArt: Located<{ key: string; tiles: CardTile[] }>[];
  /** Pictures for opened books, one entry per book (content/art/books.json). */
  bookArt: Located<{ book: string; slots: BookArtManifest["books"][string] }>[];
  chapterArt: Located<{ chapter: string; image: ChapterArtImage }>[];
  ideaArt: Located<{
    idea: string;
    slots: { brief: string; image?: BookArtImage }[];
  }>[];
  facts: Located<DidYouKnow>[];
  /** Verses for the Did you know card, and the source they were picked from. */
  verses: { source: string; list: VerseOfTheDay[]; file: string } | null;
  worldEvents: { list: WorldEvent[]; file: string } | null;
  eventSheets: Located<EventSheet>[];
  /** Notes above hard chapters, and the page on why the Bible tells them. */
  hardChapters: {
    list: HardChapter[];
    page: HardStoriesPage;
    file: string;
  } | null;
  powers: { list: Power[]; file: string } | null;
  /** Each book's key events on the Atlas, by book id. */
  bookMaps: Located<{ book: string; events: BookMapEvent[] }>[];
  receptions: Located<Reception>[];
  echoes: Located<Echo>[];
  reference: Located<ThenNow>[];
  paths: Located<Path>[];
  journeys: Located<Journey>[];
  deepDives: Located<DeepDive>[];
  /** Where and why the four Gospels differ (content/four-gospels.json). */
  fourGospels: Located<FourGospels> | null;
  /** Journey stations, in file order (the validator checks `order`). */
  stations: Located<Station>[];
  awards: Located<Award>[];
};

/**
 * Each entity folder and the kind its files hold. The folders are written out
 * in full so the build can see which ones the server reads; a folder name from
 * a variable makes it copy the whole project into every server function.
 */
const entityDirs = (root: string) =>
  [
    [join(root, "people"), "person"],
    [join(root, "places"), "place"],
    [join(root, "objects"), "object"],
    [join(root, "themes"), "theme"],
  ] as const;

export function loadContent(root = join(process.cwd(), "content")): {
  content: Content;
  issues: Issue[];
} {
  const issues: Issue[] = [];
  const content: Content = {
    sources: [],
    entities: [],
    books: [],
    ideas: [],
    quizzes: [],
    eras: [],
    beyondIdeas: [],
    beyondQuizzes: [],
    portraits: [],
    scenes: [],
    openingScenes: [],
    cardArt: [],
    bookArt: [],
    chapterArt: [],
    ideaArt: [],
    facts: [],
    verses: null,
    worldEvents: null,
    eventSheets: [],
    hardChapters: null,
    powers: null,
    bookMaps: [],
    receptions: [],
    echoes: [],
    reference: [],
    paths: [],
    journeys: [],
    deepDives: [],
    fourGospels: null,
    stations: [],
    awards: [],
  };
  const rel = (f: string) => relative(process.cwd(), f);

  function read<S extends z.ZodType>(
    file: string,
    schema: S,
  ): z.infer<S> | undefined {
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(file, "utf8"));
    } catch (e) {
      issues.push({
        file: rel(file),
        message: `invalid JSON: ${(e as Error).message}`,
        level: "error",
      });
      return;
    }
    const r = schema.safeParse(raw);
    if (!r.success) {
      for (const i of r.error.issues)
        issues.push({
          file: rel(file),
          path: i.path.join("."),
          message: i.message,
          level: "error",
        });
      return;
    }
    return r.data;
  }
  const jsonFiles = (dir: string) =>
    existsSync(dir)
      ? readdirSync(dir)
          .filter((f) => f.endsWith(".json"))
          .sort()
          .map((f) => join(dir, f))
      : [];
  const idMatchesFile = (file: string, id: string) => {
    if (basename(file, ".json") !== id)
      issues.push({
        file: rel(file),
        path: "id",
        message: `id "${id}" must match the file name`,
        level: "error",
      });
  };

  const sourceFiles = [join(root, "sources.json")]
    .filter(existsSync)
    .concat(jsonFiles(join(root, "sources")));
  for (const f of sourceFiles)
    content.sources.push(
      ...(read(f, z.array(Source)) ?? []).map((s) => ({ ...s, file: rel(f) })),
    );

  const portraitsFile = join(root, "art/portraits.json");
  if (existsSync(portraitsFile)) {
    const raw = JSON.parse(readFileSync(portraitsFile, "utf8"));
    const list = Array.isArray(raw) ? raw : raw.portraits;
    const r = z.array(PortraitAsset).safeParse(list);
    if (r.success)
      content.portraits = r.data.map((p) => ({
        ...p,
        file: rel(portraitsFile),
      }));
    else
      for (const i of r.error.issues)
        issues.push({
          file: rel(portraitsFile),
          path: i.path.join("."),
          message: i.message,
          level: "error",
        });
  }

  const scenesFile = join(root, "art/scenes.json");
  if (existsSync(scenesFile)) {
    const m = read(scenesFile, SceneManifest);
    if (m) {
      content.scenes = m.scenes.map((s) => ({ ...s, file: rel(scenesFile) }));
      content.openingScenes = m.opening;
    }
  }

  const cardsFile = join(root, "art/cards.json");
  if (existsSync(cardsFile)) {
    const m = read(cardsFile, CardArtManifest);
    if (m)
      content.cardArt = Object.entries(m.ideas).map(([key, tiles]) => ({
        key,
        tiles,
        file: rel(cardsFile),
      }));
  }

  const bookArtFile = join(root, "art/books.json");
  if (existsSync(bookArtFile)) {
    const m = read(bookArtFile, BookArtManifest);
    if (m)
      content.bookArt = Object.entries(m.books).map(([book, slots]) => ({
        book,
        slots,
        file: rel(bookArtFile),
      }));
  }

  const chapterArtFile = join(root, "art/chapters.json");
  if (existsSync(chapterArtFile)) {
    const m = read(chapterArtFile, ChapterArtManifest);
    if (m)
      content.chapterArt = Object.entries(m.chapters).map(
        ([chapter, image]) => ({
          chapter,
          image,
          file: rel(chapterArtFile),
        }),
      );
  }

  const ideaArtFile = join(root, "art/ideas.json");
  if (existsSync(ideaArtFile)) {
    const m = read(ideaArtFile, IdeaArtManifest);
    if (m)
      content.ideaArt = Object.entries(m.ideas).map(([idea, slots]) => ({
        idea,
        slots,
        file: rel(ideaArtFile),
      }));
  }

  for (const file of jsonFiles(join(root, "did-you-know"))) {
    const f = read(file, DidYouKnow);
    if (!f) continue;
    idMatchesFile(file, f.id);
    content.facts.push({ ...f, file: rel(file) });
  }

  const versesFile = join(root, "verses.json");
  if (existsSync(versesFile)) {
    const v = read(versesFile, VerseList);
    if (v)
      content.verses = {
        source: v.source,
        list: v.verses,
        file: rel(versesFile),
      };
  }

  const gospelsFile = join(root, "four-gospels.json");
  if (existsSync(gospelsFile)) {
    const g = read(gospelsFile, FourGospels);
    if (g) content.fourGospels = { ...g, file: rel(gospelsFile) };
  }

  const eventsFile = join(root, "world-events.json");
  if (existsSync(eventsFile)) {
    const w = read(eventsFile, WorldEventList);
    if (w) content.worldEvents = { list: w.events, file: rel(eventsFile) };
  }

  for (const file of jsonFiles(join(root, "event-sheets"))) {
    const f = read(file, EventSheet);
    if (!f) continue;
    idMatchesFile(file, f.id);
    content.eventSheets.push({ ...f, file: rel(file) });
  }

  const hardFile = join(root, "hard-chapters.json");
  if (existsSync(hardFile)) {
    const h = read(hardFile, HardChapterList);
    if (h)
      content.hardChapters = {
        list: h.chapters,
        page: h.page,
        file: rel(hardFile),
      };
  }

  const powersFile = join(root, "powers.json");
  if (existsSync(powersFile)) {
    const p = read(powersFile, PowerList);
    if (p) content.powers = { list: p.powers, file: rel(powersFile) };
  }

  for (const file of jsonFiles(join(root, "echoes"))) {
    const e = read(file, Echo);
    if (!e) continue;
    idMatchesFile(file, e.id);
    content.echoes.push({ ...e, file: rel(file) });
  }

  for (const file of jsonFiles(join(root, "reference"))) {
    const t = read(file, ThenNow);
    if (!t) continue;
    idMatchesFile(file, t.id);
    content.reference.push({ ...t, file: rel(file) });
  }

  for (const file of jsonFiles(join(root, "paths"))) {
    const p = read(file, Path);
    if (!p) continue;
    idMatchesFile(file, p.id);
    content.paths.push({ ...p, file: rel(file) });
  }

  for (const file of jsonFiles(join(root, "journeys"))) {
    const j = read(file, Journey);
    if (!j) continue;
    idMatchesFile(file, j.id);
    content.journeys.push({ ...j, file: rel(file) });
  }

  for (const file of jsonFiles(join(root, "deep-dives"))) {
    const d = read(file, DeepDive);
    if (!d) continue;
    idMatchesFile(file, d.id);
    content.deepDives.push({ ...d, file: rel(file) });
  }

  const stationsFile = join(root, "journey/stations.json");
  if (existsSync(stationsFile))
    content.stations = (read(stationsFile, z.array(Station)) ?? []).map(
      (s) => ({ ...s, file: rel(stationsFile) }),
    );
  const awardsFile = join(root, "journey/awards.json");
  if (existsSync(awardsFile))
    content.awards = (read(awardsFile, z.array(Award)) ?? []).map((a) => ({
      ...a,
      file: rel(awardsFile),
    }));

  for (const [dir, kind] of entityDirs(root)) {
    for (const file of jsonFiles(dir)) {
      const e = read(file, Entity);
      if (!e) continue;
      if (e.kind !== kind)
        issues.push({
          file: rel(file),
          path: "kind",
          message: `a file in ${dir}/ must have kind "${kind}"`,
          level: "error",
        });
      idMatchesFile(file, e.id);
      content.entities.push({ ...e, file: rel(file) });
    }
  }

  const booksDir = join(root, "books");
  if (existsSync(booksDir)) {
    for (const dir of readdirSync(booksDir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort()) {
      const bookFile = join(booksDir, dir, "book.json");
      if (existsSync(bookFile)) {
        const b = read(bookFile, Book);
        if (b) {
          if (b.id !== dir)
            issues.push({
              file: rel(bookFile),
              path: "id",
              message: `id "${b.id}" must match the folder name "${dir}"`,
              level: "error",
            });
          content.books.push({ ...b, file: rel(bookFile) });
        }
      } else
        issues.push({
          file: rel(join(booksDir, dir)),
          message: "book folder has no book.json",
          level: "error",
        });
      const mapFile = join(booksDir, dir, "map.json");
      if (existsSync(mapFile)) {
        const m = read(mapFile, BookMap);
        if (m)
          content.bookMaps.push({
            book: dir,
            events: m.events,
            file: rel(mapFile),
          });
      }
      const receptionFile = join(booksDir, dir, "reception.json");
      if (existsSync(receptionFile)) {
        const r = read(receptionFile, Reception);
        if (r) {
          if (r.book !== dir)
            issues.push({
              file: rel(receptionFile),
              path: "book",
              message: `book "${r.book}" must match the folder name "${dir}"`,
              level: "error",
            });
          content.receptions.push({ ...r, file: rel(receptionFile) });
        }
      }
      for (const file of jsonFiles(join(booksDir, dir, "ideas"))) {
        const k = read(file, KeyIdea);
        if (!k) continue;
        idMatchesFile(file, k.id);
        content.ideas.push({ ...liftCites(k), file: rel(file) });
      }
      for (const sub of ["quizzes", "chapters"])
        for (const file of jsonFiles(join(booksDir, dir, sub))) {
          const q = read(file, Quiz);
          if (!q) continue;
          idMatchesFile(file, q.id);
          content.quizzes.push({ ...q, file: rel(file) });
        }
    }
  }
  const beyondDir = join(root, "beyond");
  if (existsSync(beyondDir)) {
    for (const dir of readdirSync(beyondDir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort()) {
      const eraFile = join(beyondDir, dir, "era.json");
      if (!existsSync(eraFile))
        issues.push({
          file: rel(join(beyondDir, dir)),
          message: "era folder has no era.json",
          level: "error",
        });
      else {
        const e = read(eraFile, BeyondEra);
        if (e) {
          if (e.id !== dir)
            issues.push({
              file: rel(eraFile),
              path: "id",
              message: `id "${e.id}" must match the folder name "${dir}"`,
              level: "error",
            });
          content.eras.push({ ...e, file: rel(eraFile) });
        }
      }
      for (const file of jsonFiles(join(beyondDir, dir, "ideas"))) {
        const k = read(file, BeyondIdea);
        if (!k) continue;
        idMatchesFile(file, k.id);
        content.beyondIdeas.push({ ...liftCites(k), file: rel(file) });
      }
      for (const file of jsonFiles(join(beyondDir, dir, "quizzes"))) {
        const q = read(file, BeyondQuiz);
        if (!q) continue;
        idMatchesFile(file, q.id);
        content.beyondQuizzes.push({ ...q, file: rel(file) });
      }
    }
    content.eras.sort((a, b) => a.order - b.order);
  }
  fillPlaceholders(content, standInFaces(root));
  return { content, issues };
}

/**
 * An entity with no portrait of its own shows its stand-in medallion
 * (PLACEHOLDER_KINDS): objects an artifact, themes a concept, people and
 * places the one they name (or the take they chose, standInTake). Stand-ins still awaiting Rob's review show
 * while drafts do (SHOW_DRAFTS).
 */
/**
 * The stand-in each person and place without art of its own wears, chosen so
 * a book's key players and key places never share one (content/art/stand-in-faces.json, written by
 * npm run art:stand-ins).
 */
function standInFaces(root: string): Map<string, string> {
  const file = join(root, "art/stand-in-faces.json");
  if (!existsSync(file)) return new Map();
  const raw = JSON.parse(readFileSync(file, "utf8")) as {
    faces?: Record<string, string>;
  };
  return new Map(Object.entries(raw.faces ?? {}));
}

function fillPlaceholders(content: Content, faces: Map<string, string>) {
  const ready = new Set(
    content.portraits
      .filter((p) => p.placeholder && (p.review === "approved" || SHOW_DRAFTS))
      .map((p) => p.id),
  );
  for (const e of content.entities) {
    if (e.portrait) continue;
    const kind =
      e.placeholder ??
      (e.kind === "object"
        ? "artifact"
        : e.kind === "theme"
          ? "concept"
          : undefined);
    if (!kind || !ready.has(`placeholder-${kind}`)) continue;
    const face = faces.get(`${e.kind}:${e.id}`) ?? e.standInTake;
    e.portrait =
      face && ready.has(face) ? face : standInTake(`placeholder-${kind}`, e.id);
  }
  // Journey stations without a painting show their era's setting.
  for (const s of content.stations) {
    const kind = ERA_PLACE[s.era];
    if (!s.portrait && kind && ready.has(`placeholder-${kind}`))
      s.portrait = `placeholder-${kind}`;
  }
}

/**
 * The checked content as one file, written before each production build by
 * `npm run content:snapshot` (the prebuild step). A server start reads this
 * in about 25 ms instead of reading and checking every file in content/
 * (about 0.3 s). The build's own pages read it too, so a build and its
 * server always agree. Only production uses it; dev and tests load live.
 */
export const CONTENT_SNAPSHOT = join(process.cwd(), ".snapshot/content.json");

export function readContentSnapshot(): Content | undefined {
  if (!existsSync(CONTENT_SNAPSHOT)) return;
  return JSON.parse(readFileSync(CONTENT_SNAPSHOT, "utf8")) as Content;
}

export function loadContentOrThrow(root?: string): Content {
  const { content, issues } = loadContent(root);
  const errors = issues.filter((i) => i.level === "error");
  if (errors.length)
    throw new Error(
      `content has ${errors.length} error(s); run npm run validate\n${errors.map((e) => `  ${e.file} ${e.path ?? ""}: ${e.message}`).join("\n")}`,
    );
  return content;
}

/** Drafts are visible while SHOW_DRAFTS is on (lib/drafts.ts); otherwise approved content only. */
export const isVisible = (item: { status: "draft" | "approved" }) =>
  item.status === "approved" || SHOW_DRAFTS;
