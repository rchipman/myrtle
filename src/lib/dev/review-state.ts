/**
 * Reader states for review (review-state-presets; Rob, 2026-12-14: open what
 * he is reviewing already in the state it is meant for). Dev only: the
 * presets live in content/dev/review-states.json and the dev-only route
 * /tfl/state?preset=<name>[,<name>]&to=<path> applies them.
 *
 * A preset is a name, one line of what it shows, and the parts it sets:
 *  - `recipe`: progress built from a short list (books read, ideas, cards,
 *    tests, path steps, days of activity), by buildRecipe below;
 *  - `progress`: or a whole progress blob (an exportProgress file's state);
 *  - `prefs`: reader settings (lib/prefs.ts: hideNudity, aiArt, name...);
 *  - `storage`: other reader keys as they are stored ("myrtle-translation":
 *    "KJV", "myrtle-theme": "ink"); null removes one.
 *
 * Presets always start from a fresh reader; a list applies in order, each
 * adding to the one before (progress merged, prefs and keys laid over).
 *
 * The reader's own reading is set aside first, once: every key starting
 * "myrtle" is copied to REVIEW_SAVED_KEY, and a second preset never replaces
 * that copy. "Back to my own reading" puts exactly those keys back.
 *
 * Pure apart from the Storage passed in, so the tests run it on a fake one.
 */
import { BOOKS, bookSlug } from "@/lib/bible/books";
import { bookTestId } from "@/lib/progress/chapters";
import { localDay } from "@/lib/progress/dates";
import { journeySummary } from "@/lib/progress/milestones";
import {
  EMPTY_PROGRESS,
  PROGRESS_KEY,
  mergeProgress,
  normalize,
  type AnswerRecord,
  type ProgressState,
  type ReaderMode,
} from "@/lib/progress/model";
import type { PathInfo } from "@/lib/progress/path";
import { pathTestId } from "@/lib/progress/path-test";
import {
  bookReflectionKey,
  reachedKeys,
  type Catalog,
} from "@/lib/progress/rules";
import type { Award, Station } from "@/lib/content/schema";
import type { Tier } from "@/lib/tiers";
import { PREFS_KEY } from "@/lib/ai-art";
import type { Prefs } from "@/lib/prefs";

/** How many of a book's (or path's) things: the first n, or all of them. */
export type Amount = number | "all";

export type Recipe = {
  /** Explorer or Scholar; left out, the reader has not chosen. */
  mode?: ReaderMode;
  /** Activity spread over this many days up to today (a streak of that length). Default 1. */
  days?: number;
  /** Bible chapters read, from chapter 1, by book slug. "all" earns the book's stamp. */
  chapters?: Record<string, Amount>;
  /** Key ideas read, in reading order, by book. */
  ideas?: Record<string, Amount>;
  /** Cards collected by answering every question right, in reading order, by book. */
  cards?: Record<string, Amount>;
  /** Cards taken as an Explorer without their questions, by book. */
  takes?: Record<string, Amount>;
  /** Books reflected on (an answer long enough to count). */
  reflect?: string[];
  /** The book test passed at this tier: every chapter read and its questions right (the Scholar seal). */
  bookTest?: Record<string, Tier>;
  /** Path steps done along the road, by path id: each step's ideas read and its cards collected. */
  paths?: Record<string, Amount>;
  /** The path test passed at this tier (a Scholar's seal on a finished passport). */
  pathTest?: Record<string, Tier>;
  /** Leave what was reached uncelebrated, so the celebrations play. Default: all seen. */
  celebrate?: boolean;
};

export type ReviewPreset = {
  name: string;
  /** One line: what the state shows. */
  shows: string;
  /** Where it is best looked at, for the list on /tfl/design-system. */
  path?: string;
  recipe?: Recipe;
  progress?: ProgressState;
  prefs?: Partial<Prefs>;
  storage?: Record<string, string | null>;
  /** A first visit: the welcome still to come. Otherwise the welcome counts as answered. */
  welcome?: boolean;
};

/** What the recipe needs from the content: the journey catalog and the paths it names. */
export type RecipeContent = {
  catalog: Catalog;
  paths: PathInfo[];
  /** For marking what was reached as already celebrated. */
  stations?: Station[];
  awards?: Award[];
};

export const REVIEW_SAVED_KEY = "tfl-review:saved";
export const REVIEW_ACTIVE_KEY = "tfl-review:active";
export const REVIEW_CHANGE_EVENT = "tfl-review-change";

/** The reader's own keys: everything Myrtle stores starts "myrtle". */
export const isReaderKey = (k: string) => k.startsWith("myrtle");

const DAY_MS = 86_400_000;
/** A test's size, for the milestone record; the tier is its share right. */
const TEST_SIZE = 10;
const TEST_RIGHT: Record<Tier, number> = { gold: 10, silver: 9, bronze: 8 };
const REFLECTION =
  "This book surprised me. I noticed how often the story turns on a promise kept, and how slowly the people in it learn to trust it.";

const firstN = <T>(xs: readonly T[], n: Amount | undefined) =>
  n === undefined ? [] : n === "all" ? [...xs] : xs.slice(0, Math.max(0, n));

/**
 * Progress built from a recipe. `now` is the moment the state is made; the
 * activity runs back from it over `days` days, one record a second, so the
 * order of what was done is the order the recipe lists it.
 */
export function buildRecipe(
  recipe: Recipe,
  content: RecipeContent,
  now: number,
): ProgressState {
  const days = Math.max(1, Math.floor(recipe.days ?? 1));
  const { catalog } = content;
  const allBooks = [...catalog.books, ...(catalog.eras ?? [])];
  const bookOf = new Map<string, string>();
  for (const b of allBooks) for (const i of b.ideas) bookOf.set(i, b.id);

  // Every record, in order; times are given out at the end.
  type Stamp = { at: number; day: string };
  const events: Array<(t: Stamp) => void> = [];
  const s: ProgressState = {
    ...EMPTY_PROGRESS,
    reads: [],
    answers: [],
    milestones: [],
    reflections: [],
    chapters: [],
    takes: [],
    seen: {},
  };
  const answer = (a: Omit<AnswerRecord, "at" | "day" | "choice">) =>
    events.push((t) => s.answers.push({ choice: 0, ...a, ...t }));

  const book = (id: string) => {
    const b = allBooks.find((x) => x.id === id);
    if (!b) throw new Error(`review preset: no book or era "${id}"`);
    return b;
  };
  const bibleChapters = (id: string) => {
    const info = BOOKS.find((b) => bookSlug(b) === id);
    if (!info) throw new Error(`review preset: no book of the Bible "${id}"`);
    return info.chapters;
  };

  const chapters = { ...recipe.chapters };
  for (const id of Object.keys(recipe.bookTest ?? {})) chapters[id] = "all";
  for (const [id, n] of Object.entries(chapters)) {
    const total = bibleChapters(id);
    const upTo = n === "all" ? total : Math.min(total, n);
    for (let c = 1; c <= upTo; c++)
      events.push((t) =>
        s.chapters.push({
          book: id,
          chapter: c,
          read: true,
          how: ["read"],
          ...t,
        }),
      );
  }
  for (const [id, n] of Object.entries(recipe.ideas ?? {}))
    for (const idea of firstN(book(id).ideas, n))
      events.push((t) => s.reads.push({ idea, book: id, ...t }));
  for (const [id, n] of Object.entries(recipe.cards ?? {}))
    for (const c of firstN(book(id).cards ?? [], n))
      for (const q of c.questions)
        answer({ quiz: c.quiz, q, book: id, idea: c.idea, correct: true });
  for (const [id, n] of Object.entries(recipe.takes ?? {}))
    for (const c of firstN(book(id).cards ?? [], n))
      events.push((t) => s.takes.push({ idea: c.idea, ...t }));
  for (const id of recipe.reflect ?? [])
    events.push((t) =>
      s.reflections.push({
        session: bookReflectionKey(id),
        text: REFLECTION,
        ...t,
      }),
    );
  for (const [id, tier] of Object.entries(recipe.bookTest ?? {})) {
    for (const c of book(id).chapters ?? [])
      for (const q of c.questions)
        answer({ quiz: c.quiz, q, book: id, correct: true });
    events.push((t) =>
      s.milestones.push({
        milestone: bookTestId(id),
        right: TEST_RIGHT[tier],
        total: TEST_SIZE,
        shown: [],
        missed: [],
        ...t,
      }),
    );
  }

  const pathById = new Map(content.paths.map((p) => [p.id, p]));
  const path = (id: string) => {
    const p = pathById.get(id);
    if (!p) throw new Error(`review preset: no path "${id}"`);
    return p;
  };
  const pathSteps = { ...recipe.paths };
  for (const id of Object.keys(recipe.pathTest ?? {})) pathSteps[id] = "all";
  for (const [id, n] of Object.entries(pathSteps))
    for (const step of firstN(path(id).sessions, n)) {
      for (const idea of step.ideas)
        events.push((t) =>
          s.reads.push({
            idea,
            book: bookOf.get(idea) ?? "unknown",
            session: step.id,
            ...t,
          }),
        );
      for (const c of step.cards)
        for (const q of c.questions)
          answer({
            quiz: c.quiz,
            q,
            book: bookOf.get(c.idea),
            idea: c.idea,
            session: step.id,
            correct: true,
          });
    }
  for (const [id, tier] of Object.entries(recipe.pathTest ?? {}))
    events.push((t) =>
      s.milestones.push({
        milestone: pathTestId(path(id).id),
        right: TEST_RIGHT[tier],
        total: TEST_SIZE,
        shown: [],
        missed: [],
        ...t,
      }),
    );

  // Spread the records over the days, oldest first, the last one a minute ago.
  const perDay = Math.ceil(events.length / days);
  const n = events.length;
  events.forEach((record, i) => {
    const dayBack = days - 1 - Math.floor(i / Math.max(1, perDay));
    const at = now - 60_000 - dayBack * DAY_MS - (n - i) * 1000;
    record({ at, day: localDay(at) });
  });
  if (recipe.mode) s.mode = { mode: recipe.mode, at: now - 60_000 };
  return normalize(s);
}

/** The celebration keys the state has reached, so landing on it plays none of them. */
export function reachedSeen(
  state: ProgressState,
  content: RecipeContent,
  now: number,
): Record<string, number> {
  if (!content.stations || !content.awards) return {};
  const sum = journeySummary(
    state,
    content.catalog,
    content.stations,
    content.awards,
    localDay(now),
  );
  return Object.fromEntries(
    reachedKeys(sum, content.stations).map((k) => [k, now]),
  );
}

/** One preset's progress: its blob, its recipe, both merged, or nothing. */
export function presetProgress(
  p: ReviewPreset,
  content: RecipeContent,
  now: number,
): ProgressState | null {
  const built = p.recipe ? buildRecipe(p.recipe, content, now) : null;
  const given = p.progress ? normalize(p.progress) : null;
  if (built && given) return mergeProgress(given, built);
  return built ?? given;
}

/** Every reader key and its stored value, as they stand. */
export function readerKeys(storage: Storage): Record<string, string> {
  const out: Record<string, string> = {};
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (k && isReaderKey(k)) out[k] = storage.getItem(k) ?? "";
  }
  return out;
}

function clearReader(storage: Storage) {
  for (const k of Object.keys(readerKeys(storage))) storage.removeItem(k);
}

export type ActiveReview = { presets: string[]; at: number };

/** The review state in force, or null when the reader is on their own reading. */
export function activeReview(storage: Storage): ActiveReview | null {
  try {
    const v = JSON.parse(storage.getItem(REVIEW_ACTIVE_KEY) ?? "null");
    return v && Array.isArray(v.presets) ? (v as ActiveReview) : null;
  } catch {
    return null;
  }
}

/**
 * Applies presets in order, from a fresh reader, after setting the reader's
 * own keys aside (once: a copy already there is kept).
 */
export function applyPresets(
  storage: Storage,
  presets: ReviewPreset[],
  content: RecipeContent,
  now: number,
) {
  if (storage.getItem(REVIEW_SAVED_KEY) === null)
    storage.setItem(
      REVIEW_SAVED_KEY,
      JSON.stringify({ at: now, keys: readerKeys(storage) }),
    );
  clearReader(storage);

  let progress: ProgressState | null = null;
  let prefs: Partial<Prefs> = {};
  let celebrate = false;
  let welcome = false;
  const keys: Record<string, string | null> = {};
  for (const p of presets) {
    const mine = presetProgress(p, content, now);
    if (mine) progress = progress ? mergeProgress(progress, mine) : mine;
    prefs = { ...prefs, ...p.prefs };
    Object.assign(keys, p.storage);
    celebrate ||= p.recipe?.celebrate === true;
    welcome ||= p.welcome === true;
  }
  if (progress) {
    const seen = celebrate ? {} : reachedSeen(progress, content, now);
    progress = { ...progress, seen: { ...seen, ...progress.seen } };
    storage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  }
  // A review lands on its page, not on the welcome, unless it asks for one.
  const base: Partial<Prefs> = welcome
    ? {}
    : { welcomeShown: 2, chosenAt: now };
  const allPrefs = { ...base, ...prefs };
  if (Object.keys(allPrefs).length)
    storage.setItem(PREFS_KEY, JSON.stringify(allPrefs));
  for (const [k, v] of Object.entries(keys)) {
    if (!isReaderKey(k)) continue;
    if (v === null) storage.removeItem(k);
    else storage.setItem(k, v);
  }
  storage.setItem(
    REVIEW_ACTIVE_KEY,
    JSON.stringify({ presets: presets.map((p) => p.name), at: now }),
  );
}

/** Back to my own reading: exactly the keys set aside, nothing else. */
export function restoreOwnReading(storage: Storage): boolean {
  const raw = storage.getItem(REVIEW_SAVED_KEY);
  if (raw === null) {
    storage.removeItem(REVIEW_ACTIVE_KEY);
    return false;
  }
  const saved = JSON.parse(raw) as { keys: Record<string, string> };
  clearReader(storage);
  for (const [k, v] of Object.entries(saved.keys)) storage.setItem(k, v);
  storage.removeItem(REVIEW_SAVED_KEY);
  storage.removeItem(REVIEW_ACTIVE_KEY);
  return true;
}

/** A site path to land on, never another host. */
export const safeTarget = (to: string | undefined) =>
  to && /^\/(?!\/)[^\s\\]*$/.test(to) ? to : "/";
