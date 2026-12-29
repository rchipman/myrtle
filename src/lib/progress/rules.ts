/**
 * Everything the Journey shows is derived here from the progress records:
 * XP, the current station, streaks, the spaced-review schedule, quiz scores,
 * book completion and awards. All functions are pure; `today` is passed in.
 *
 * The rules (recorded in docs/DECISIONS.md):
 *  - Reading credit: READ_CREDIT_SECONDS of the idea on screen in a focused,
 *    visible tab (counted by `useReadCredit`). First credit per idea: XP.read.
 *  - Quizzes: XP.firstTry for each question answered right on its first try.
 *    Retakes never earn quiz XP, so fast clicking earns nothing.
 *  - Spaced review (Leitner): a miss puts the question in box 1. A right answer
 *    on or after its due day moves it up a box; right answers before the due day
 *    change nothing; any miss sends it back to box 1. After box 4 it leaves the
 *    schedule. Each right answer to a due question earns XP.review.
 *  - Active days: a day with any read credit, answer or chapter marked read.
 *    XP.activeDay each.
 *  - Book complete: every key idea in the book read. XP.bookComplete.
 *  - Bookmarks (a book of the Bible, or one arc of a long book): every chapter
 *    in it marked read in the Bible reader, then its reflection written. No
 *    XP for the award itself, and a tap earns none: a chapter heard or read
 *    through does (below).
 *  - Milestone review passed (see milestones.ts): XP.milestone, first pass only.
 *  - Deep dive complete: the latest answer to every one of its questions is
 *    right (misses can be answered again). XP.deepDive.
 *  - Chapter finished (Rob, 2026-12-07: "reading should feel as rewarding as
 *    completing a path or quiz"): heard to the end or read through, which
 *    Myrtle sees rather than a tap. XP.chapter once per chapter.
 *  - Notes, highlights and saved verses (Rob, 2026-12-07): XP.firstMark for
 *    the first of each kind only; after that they climb their own badges
 *    ("marks" awards), not XP.
 */
import {
  bookTestStanding,
  type BookTestStanding,
  type ChapterQuizRef,
} from "./chapters";
import {
  testamentTestStanding,
  type TestamentTestStanding,
} from "./testament-test";
import type { Award, Station } from "@/lib/content/schema";
import { BOOKS, bookSlug, type Testament } from "@/lib/bible/books";
import { addDays, daysBetween, weekStart, type Day } from "./dates";
import {
  bookSide,
  sessionSide,
  type AnswerRecord,
  type ChapterWay,
  type ProgressState,
  type ReaderMode,
} from "./model";
export { bookSide, sessionSide };

export const READ_CREDIT_SECONDS = 20;

export const XP = {
  read: 10,
  firstTry: 5,
  review: 4,
  activeDay: 2,
  bookComplete: 25,
  milestone: 15,
  deepDive: 25,
  chapter: 10,
  firstMark: 5,
} as const;

/** The kinds of mark a badge counts. */
export type MarkKind = "note" | "highlight" | "saved";

/**
 * Marks ever made of each kind, by id: a note written, a tone chosen, or the
 * verses simply saved. Removing a mark later doesn't take a badge back.
 */
export function markCounts(state: ProgressState): Record<MarkKind, number> {
  const ids: Record<MarkKind, Set<string>> = {
    note: new Set(),
    highlight: new Set(),
    saved: new Set(),
  };
  for (const m of state.marks) {
    if (m.gone) continue;
    if (m.note?.trim()) ids.note.add(m.id);
    if (m.tone) ids.highlight.add(m.id);
    if (!m.tone && !m.note?.trim()) ids.saved.add(m.id);
  }
  return {
    note: ids.note.size,
    highlight: ids.highlight.size,
    saved: ids.saved.size,
  };
}

/** Chapters Myrtle saw finished (heard to the end or read through). */
export function chaptersFinished(state: ProgressState): number {
  const done = new Set<string>();
  for (const c of state.chapters)
    if (c.how?.length) done.add(`${c.book}/${c.chapter}`);
  return done.size;
}

/** A milestone review is passed with at least this share right. */
export const PASS_SHARE = 0.8;

/** Days until the next review, for boxes 1–4. */
export const REVIEW_INTERVALS = [1, 3, 7, 21] as const;
/** A review answered up to this many days after it fell due is "on time". */
export const ON_TIME_GRACE_DAYS = 2;

/** What the rules need to know about the content: ids only. */
export type CatalogBook = {
  id: string;
  title: string;
  ideas: string[];
  /** Every question in the book's quizzes, idea quizzes and the review quiz. */
  questions: Array<{ quiz: string; q: string }>;
  /** Collectible cards: ideas with an idea quiz, and that quiz's question ids. */
  cards?: Array<{ idea: string; quiz: string; questions: string[] }>;
  /** Chapter quizzes on the Bible text, in chapter order (chapters.ts). */
  chapters?: ChapterQuizRef[];
};
/** A deep dive: its quiz id (one per dive) and every question id in it. */
export type CatalogDive = {
  id: string;
  quiz: string;
  questions: string[];
  /** Each sitting's questions, for a dive that earns a weaving (weaving.ts). */
  sittings?: Array<{ id: string; questions: string[] }>;
};
/** A path, for its award: each session's ideas, and the ids of those with a card. */
export type CatalogPath = {
  id: string;
  sessions: Array<{ id?: string; ideas: string[]; cards: string[] }>;
};
export type Catalog = {
  books: CatalogBook[];
  /** Beyond's eras: cards and Path ideas only, never book progress or bookmarks. */
  eras?: CatalogBook[];
  dives?: CatalogDive[];
  paths?: CatalogPath[];
};

export const questionKey = (quiz: string, q: string) => `${quiz}/${q}`;

// ---------- days and streaks ----------

/** Every local day with a read credit or an answer, oldest first. */
export function activeDays(state: ProgressState): Day[] {
  const days = new Set<Day>();
  for (const r of state.reads) days.add(r.day);
  for (const a of state.answers) days.add(a.day);
  for (const c of state.chapters) if (c.read) days.add(c.day);
  return [...days].sort();
}

/**
 * The current streak counts back from today, or from yesterday if today has no
 * activity yet (a streak isn't broken until a whole day is missed).
 */
export function streaks(
  days: Day[],
  today: Day,
): { current: number; longest: number } {
  const set = new Set(days);
  let longest = 0;
  let run = 0;
  let prev: Day | null = null;
  for (const d of [...set].sort()) {
    run = prev !== null && daysBetween(prev, d) === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = d;
  }
  let current = 0;
  let cursor = set.has(today) ? today : addDays(today, -1);
  while (set.has(cursor)) {
    current++;
    cursor = addDays(cursor, -1);
  }
  return { current, longest };
}

/**
 * The longest run of consecutive weeks (Monday to Sunday) that each have read
 * credit on at least `perWeek` different days.
 */
export function steadyWeeks(state: ProgressState, perWeek: number): number {
  const perWeekDays = new Map<Day, Set<Day>>();
  for (const r of state.reads) {
    const w = weekStart(r.day);
    if (!perWeekDays.has(w)) perWeekDays.set(w, new Set());
    perWeekDays.get(w)!.add(r.day);
  }
  const weeks = [...perWeekDays]
    .filter(([, days]) => days.size >= perWeek)
    .map(([w]) => w)
    .sort();
  let best = 0;
  let run = 0;
  let prev: Day | null = null;
  for (const w of weeks) {
    run = prev !== null && daysBetween(prev, w) === 7 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = w;
  }
  return best;
}

// ---------- spaced review ----------

export type ReviewCard = {
  quiz: string;
  q: string;
  book?: string;
  idea?: string;
  /** 1–4. */
  box: number;
  due: Day;
};

export type ReviewLog = {
  /** Questions still in the schedule, by questionKey. */
  cards: Map<string, ReviewCard>;
  /** Answers to due questions (right or wrong) given within the grace period. */
  onTime: number;
  /** Right answers to due questions; each earns XP.review. */
  correctReviews: number;
};

/** Replays every answer in time order to build the Leitner schedule. */
export function reviewLog(answers: AnswerRecord[]): ReviewLog {
  const cards = new Map<string, ReviewCard>();
  let onTime = 0;
  let correctReviews = 0;
  const ordered = [...answers].sort((a, b) => a.at - b.at);
  for (const a of ordered) {
    const key = questionKey(a.quiz, a.q);
    const card = cards.get(key);
    const isDue = card !== undefined && daysBetween(card.due, a.day) >= 0;
    if (isDue && daysBetween(card.due, a.day) <= ON_TIME_GRACE_DAYS) onTime++;
    if (!a.correct) {
      cards.set(key, {
        quiz: a.quiz,
        q: a.q,
        book: a.book,
        idea: a.idea,
        box: 1,
        due: addDays(a.day, REVIEW_INTERVALS[0]),
      });
      continue;
    }
    if (!card || !isDue) continue;
    correctReviews++;
    const box = card.box + 1;
    if (box > REVIEW_INTERVALS.length) cards.delete(key);
    else
      cards.set(key, {
        ...card,
        box,
        due: addDays(a.day, REVIEW_INTERVALS[box - 1]),
      });
  }
  return { cards, onTime, correctReviews };
}

/** Questions due today or earlier, the longest-waiting first. */
export function dueReviewsFor(state: ProgressState, today: Day): ReviewCard[] {
  return [...reviewLog(state.answers).cards.values()]
    .filter((c) => daysBetween(c.due, today) >= 0)
    .sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0));
}

/**
 * The due review questions, by questionKey, limited to the ones a page can
 * show (its pool), the most overdue first. A Path stop asks this when it opens
 * to decide whether it has a Review step at all.
 */
export function dueQuestionKeys(
  state: ProgressState,
  today: Day,
  available: Iterable<string>,
): string[] {
  const have = new Set(available);
  return dueReviewsFor(state, today)
    .map((c) => questionKey(c.quiz, c.q))
    .filter((k) => have.has(k));
}

// ---------- quiz scores ----------

/** The latest answer to each question, by questionKey. */
export function latestAnswers(
  answers: AnswerRecord[],
): Map<string, AnswerRecord> {
  const latest = new Map<string, AnswerRecord>();
  for (const a of answers) {
    const key = questionKey(a.quiz, a.q);
    const prev = latest.get(key);
    if (!prev || a.at >= prev.at) latest.set(key, a);
  }
  return latest;
}

/** A quiz's score from the latest answer to each of its questions. */
export function quizScore(
  state: ProgressState,
  quiz: string,
  questionIds: string[],
): { answered: number; correct: number; total: number } {
  state = bookSide(state);
  const latest = latestAnswers(state.answers);
  let answered = 0;
  let correct = 0;
  for (const q of questionIds) {
    const a = latest.get(questionKey(quiz, q));
    if (!a) continue;
    answered++;
    if (a.correct) correct++;
  }
  return { answered, correct, total: questionIds.length };
}

/** The questions of a quiz whose latest answer is right. */
export function latestRight(state: ProgressState, quiz: string): Set<string> {
  const right = new Set<string>();
  for (const a of latestAnswers(bookSide(state).answers).values())
    if (a.quiz === quiz && a.correct) right.add(a.q);
  return right;
}

// ---------- deep dives ----------

export type DiveProgress = {
  id: string;
  /** Questions whose latest answer is right. */
  right: number;
  /** Questions answered at least once. */
  answered: number;
  total: number;
  complete: boolean;
};

/** How far through each deep dive the reader is. */
export function diveProgress(
  state: ProgressState,
  catalog: Catalog,
): DiveProgress[] {
  state = bookSide(state);
  const latest = latestAnswers(state.answers);
  return (catalog.dives ?? []).map((d) => {
    let right = 0;
    let answered = 0;
    for (const q of d.questions) {
      const a = latest.get(questionKey(d.quiz, q));
      if (!a) continue;
      answered++;
      if (a.correct) right++;
    }
    const total = d.questions.length;
    return {
      id: d.id,
      right,
      answered,
      total,
      complete: total > 0 && right === total,
    };
  });
}

// ---------- books ----------

export type BookProgress = {
  id: string;
  title: string;
  ideasRead: number;
  ideasTotal: number;
  /** 0–100, whole numbers. */
  percent: number;
  complete: boolean;
  /** Questions whose latest answer is right. */
  mastered: number;
  questionsTotal: number;
  /** 0–100, whole numbers. */
  mastery: number;
};

const pct = (n: number, of: number) =>
  of === 0 ? 0 : Math.floor((n / of) * 100);

export function bookProgress(
  state: ProgressState,
  catalog: Catalog,
): BookProgress[] {
  state = bookSide(state);
  const read = new Set(state.reads.map((r) => r.idea));
  const latest = latestAnswers(state.answers);
  return catalog.books.map((b) => {
    const ideasRead = b.ideas.filter((i) => read.has(i)).length;
    const mastered = b.questions.filter(
      (x) => latest.get(questionKey(x.quiz, x.q))?.correct,
    ).length;
    return {
      id: b.id,
      title: b.title,
      ideasRead,
      ideasTotal: b.ideas.length,
      percent: pct(ideasRead, b.ideas.length),
      complete: b.ideas.length > 0 && ideasRead === b.ideas.length,
      mastered,
      questionsTotal: b.questions.length,
      mastery: pct(mastered, b.questions.length),
    };
  });
}

// ---------- books of the Bible ----------

/** The key a book's closing reflection is saved under (see store.ts). */
export const bookReflectionKey = (book: string) => `book-${book}`;
/** The key an arc's reflection is saved under: "book-genesis-12" for Genesis 12–25. */
export const arcReflectionKey = (book: string, from: number) =>
  `book-${book}-${from}`;
/** A guided question's key under a book's or arc's: "book-ruth-2-q3". Its
 * "Any other thoughts?" box is the plain key itself, shared with the open page. */
export const guidedKey = (key: string, n: number) => `${key}-q${n}`;
/** The book, arc and question a reflection key names. */
export function parseReflectionKey(session: string) {
  const m = /^book-(.+?)(?:-(\d+))?(?:-q(\d+))?$/.exec(session);
  if (!m) return null;
  return {
    book: m[1],
    from: m[2] ? Number(m[2]) : undefined,
    q: m[3] ? Number(m[3]) : undefined,
  };
}
/** True when a key, or any guided question under it, has a note. */
export const wroteUnder = (notes: Set<string>, key: string) =>
  notes.has(key) || [...notes].some((s) => s.startsWith(`${key}-q`));
/** Each key's latest note (reflections are kept in time order). */
export function latestReflections(state: ProgressState) {
  const out = new Map<string, ProgressState["reflections"][number]>();
  for (const r of state.reflections) out.set(r.session, r);
  return out;
}

/**
 * Explorer plus (Rob, 2026-12-13): one answer on the book of REFLECT_WORDS
 * words, "or maybe 75 words across all ... some reward for answering on
 * average 10-15 words across the questions". 20 is a couple of real
 * sentences, enough to pass over "Good chapter."; 75 across a book's answers
 * rewards a reader who writes a line to each question.
 */
export const REFLECT_WORDS = 20;
export const REFLECT_WORDS_ALL = 75;

const words = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

/**
 * Books the reader has reflected on: any answer saved under the book's key
 * or one of its arcs' ("book-genesis", "book-genesis-12") reaches
 * REFLECT_WORDS, or all of them together reach REFLECT_WORDS_ALL.
 */
export function booksReflectedOn(state: ProgressState): Set<string> {
  const out = new Set<string>();
  const total = new Map<string, number>();
  // Each question's latest answer: answering again later does not count twice.
  for (const r of latestReflections(state).values()) {
    const book = parseReflectionKey(r.session)?.book;
    if (!book) continue;
    const n = words(r.text);
    const sum = (total.get(book) ?? 0) + n;
    total.set(book, sum);
    if (n >= REFLECT_WORDS || sum >= REFLECT_WORDS_ALL) out.add(book);
  }
  return out;
}

/** Chapters of each book whose latest mark is "read". */
export function chaptersRead(state: ProgressState): Map<string, Set<number>> {
  const out = new Map<string, Set<number>>();
  for (const c of state.chapters) {
    if (!out.has(c.book)) out.set(c.book, new Set());
    const set = out.get(c.book)!;
    if (c.read) set.add(c.chapter);
    else set.delete(c.chapter);
  }
  return out;
}

/** How a chapter was finished (heard, read through), while it is still read. */
export function chapterWays(
  state: ProgressState,
  book: string,
  chapter: number,
): Set<ChapterWay> {
  const last = state.chapters.findLast(
    (c) => c.book === book && c.chapter === chapter,
  );
  return new Set(last?.read ? (last.how ?? []) : []);
}

/** Explorer unless the reader has chosen Scholar. */
export const readerMode = (state: ProgressState): ReaderMode =>
  state.mode?.mode ?? "explorer";

/** Reflection sessions with a note that isn't blank. */
export const reflectedSessions = (state: ProgressState) =>
  new Set(state.reflections.filter((r) => r.text.trim()).map((r) => r.session));

/** The `seen` key a chapter is stamped with when it is first opened. */
export const chapterOpenedKey = (book: string, chapter: number) =>
  `opened:${book}:${chapter}`;

/** A book's chapters opened in the reader, each with when it was opened last. */
export function chaptersOpened(
  state: ProgressState,
  book: string,
): Map<number, number> {
  const prefix = `opened:${book}:`;
  const out = new Map<number, number>();
  for (const [k, at] of Object.entries(state.seen)) {
    if (!k.startsWith(prefix)) continue;
    const n = Number(k.slice(prefix.length));
    if (Number.isInteger(n) && n > 0) out.set(n, at);
  }
  return out;
}

/** How many of chapters `from`–`to` are read. */
const readIn = (read: Set<number> | undefined, from: number, to: number) =>
  read ? [...read].filter((c) => c >= from && c <= to).length : 0;

/**
 * A stretch of a book read: the whole book (its stamp) or one of its arcs.
 * Steps are chapters; `reflected` says whether it was also reflected on,
 * which no longer counts toward complete (Rob, 2026-12-13).
 */
export function stretchProgress(
  read: Set<number> | undefined,
  from: number,
  to: number,
  reflected: boolean,
  /** Whether the reflection counts toward complete. Since 2026-12-13 it never does (Rob: reflections are optional). */
  required = false,
) {
  const chaptersRead = readIn(read, from, to);
  const chaptersTotal = to - from + 1;
  const have = chaptersRead + (required && reflected ? 1 : 0);
  const need = chaptersTotal + (required ? 1 : 0);
  return {
    chaptersRead,
    chaptersTotal,
    reflected,
    have,
    need,
    complete: have === need,
  };
}

export type BibleBookProgress = ReturnType<typeof stretchProgress> & {
  /** The book's slug ("1-samuel"), as bookmarks name it. */
  id: string;
  name: string;
};

/** All 66 books: chapters read, and whether the reader has reflected on it
 * (booksReflectedOn: Explorer plus). */
export function bibleBookProgress(
  state: ProgressState,
  chapters: Map<string, Set<number>> = chaptersRead(state),
  reflectedOn: Set<string> = booksReflectedOn(state),
): BibleBookProgress[] {
  return BOOKS.map((info) => {
    const id = bookSlug(info);
    return {
      id,
      name: info.name,
      ...stretchProgress(
        chapters.get(id),
        1,
        info.chapters,
        reflectedOn.has(id),
      ),
    };
  });
}

// ---------- XP ----------

export type XpBreakdown = {
  reads: number;
  quizzes: number;
  reviews: number;
  days: number;
  books: number;
  milestones: number;
  dives: number;
  chapters: number;
  marks: number;
  total: number;
};

/** A milestone review sitting that passed. */
export const isPass = (m: { right: number; total: number }) =>
  m.total > 0 && m.right / m.total >= PASS_SHARE;

export function xpBreakdown(
  state: ProgressState,
  catalog: Catalog,
): XpBreakdown {
  const ideasRead = new Set(state.reads.map((r) => r.idea)).size;
  const firstTry = new Map<string, AnswerRecord>();
  for (const a of [...state.answers].sort((x, y) => x.at - y.at)) {
    const key = questionKey(a.quiz, a.q);
    if (!firstTry.has(key)) firstTry.set(key, a);
  }
  const firstTryRight = [...firstTry.values()].filter((a) => a.correct).length;
  const { correctReviews } = reviewLog(state.answers);
  const days = activeDays(state).length;
  const booksDone = bookProgress(state, catalog).filter(
    (b) => b.complete,
  ).length;
  const divesDone = diveProgress(state, catalog).filter(
    (d) => d.complete,
  ).length;
  const x = {
    dives: divesDone * XP.deepDive,
    reads: ideasRead * XP.read,
    quizzes: firstTryRight * XP.firstTry,
    reviews: correctReviews * XP.review,
    days: days * XP.activeDay,
    books: booksDone * XP.bookComplete,
    milestones:
      new Set(state.milestones.filter(isPass).map((m) => m.milestone)).size *
      XP.milestone,
    chapters: chaptersFinished(state) * XP.chapter,
    marks:
      Object.values(markCounts(state)).filter((n) => n > 0).length *
      XP.firstMark,
  };
  return {
    ...x,
    total:
      x.reads +
      x.quizzes +
      x.reviews +
      x.days +
      x.books +
      x.milestones +
      x.dives +
      x.chapters +
      x.marks,
  };
}

// ---------- stations ----------

export type StationPosition<S extends Pick<Station, "xp">> = {
  /** Index into the stations list (stations are in journey order). */
  index: number;
  current: S;
  next: S | null;
  /** XP still needed for the next station. */
  toNext: number;
  /** 0–100 through the stretch between the current and next station. */
  along: number;
};

/** The furthest station whose XP the reader has reached. */
export function stationFor<S extends Pick<Station, "xp">>(
  xp: number,
  stations: S[],
): StationPosition<S> | null {
  if (stations.length === 0) return null;
  let index = 0;
  stations.forEach((s, i) => {
    if (xp >= s.xp) index = i;
  });
  const current = stations[index];
  const next = stations[index + 1] ?? null;
  return {
    index,
    current,
    next,
    toNext: next ? next.xp - xp : 0,
    along: next ? pct(xp - current.xp, next.xp - current.xp) : 100,
  };
}

// ---------- collected cards ----------

export type CollectedCard = {
  idea: string;
  book: string;
  at: number;
  /** Taken by an Explorer without its questions, and not all answered since. */
  explorer?: true;
};

export const allCards = (catalog: Catalog) =>
  [...catalog.books, ...(catalog.eras ?? [])].flatMap((b) =>
    (b.cards ?? []).map((c) => ({ ...c, book: b.id })),
  );

/**
 * Collected cards in the order they were collected: a card whose every
 * question has a right latest answer, never taken away once held, or one an
 * Explorer took without its questions (an Explorer card, until they are all
 * answered right).
 */
export function collectedCards(
  state: ProgressState,
  catalog: Catalog,
): CollectedCard[] {
  const cards = allCards(catalog).filter((c) => c.questions.length > 0);
  const byKey = new Map<string, typeof cards>();
  for (const c of cards)
    for (const q of c.questions) {
      const k = questionKey(c.quiz, q);
      byKey.set(k, [...(byKey.get(k) ?? []), c]);
    }
  const right = new Set<string>();
  const got = new Map<string, CollectedCard>();
  for (const a of [...state.answers].sort((x, y) => x.at - y.at)) {
    const k = questionKey(a.quiz, a.q);
    if (a.correct) right.add(k);
    else right.delete(k);
    if (!a.correct) continue;
    for (const c of byKey.get(k) ?? []) {
      if (got.has(c.idea)) continue;
      if (c.questions.every((q) => right.has(questionKey(c.quiz, q))))
        got.set(c.idea, { idea: c.idea, book: c.book, at: a.at });
    }
  }
  const byIdea = new Map(cards.map((c) => [c.idea, c]));
  for (const t of state.takes) {
    const c = byIdea.get(t.idea);
    if (!c) continue;
    const answered = got.get(t.idea);
    if (!answered)
      got.set(t.idea, { idea: t.idea, book: c.book, at: t.at, explorer: true });
    else if (t.at < answered.at) answered.at = t.at;
  }
  return [...got.values()].sort((a, b) => a.at - b.at);
}

/** Only the cards collected by answering every question (Scholar's cards). */
export const answeredCards = (state: ProgressState, catalog: Catalog) =>
  collectedCards(state, catalog).filter((c) => !c.explorer);

// ---------- awards ----------

export type AwardFacts = {
  longestStreak: number;
  /** steadyWeeks for each daysPerWeek asked for. */
  steady: (perWeek: number) => number;
  onTimeReviews: number;
  /** Each written book's key ideas read, of its total (book-complete). */
  ideaBooks: Map<string, { have: number; need: number }>;
  /** Chapters of each book of the Bible marked read (bookmarks). */
  chapters: Map<string, Set<number>>;
  /** Reflection sessions written (bookmarks). */
  notes: Set<string>;
  /** Books whose every chapter has a quiz: their test standing, for the seal's tier. */
  bookTests?: Map<string, BookTestStanding>;
  /** Each testament's test, for its Scholar tiers (bible-awards.ts). */
  testamentTests?: Record<Testament, TestamentTestStanding>;
  /** Each deep dive's questions answered right, of its total. */
  dives: Map<string, { right: number; total: number }>;
  /** Each path's sessions complete, of its total (the Path's own rule). */
  paths: Map<string, { done: number; total: number }>;
  /** Notes, highlights and saves made (marks badges). */
  marks?: Record<MarkKind, number>;
};

export function isEarned(rule: Award["rule"], f: AwardFacts): boolean {
  switch (rule.type) {
    case "streak":
      return f.longestStreak >= rule.days;
    case "steady-reader":
      return f.steady(rule.daysPerWeek) >= rule.weeks;
    case "faithful-reviewer":
      return f.onTimeReviews >= rule.reviews;
    case "book-complete":
    case "bible-book":
    case "bible-arc": {
      const p = awardProgress(rule, f);
      return p.need > 0 && p.have === p.need;
    }
    case "deep-dive-complete": {
      const d = f.dives.get(rule.dive);
      return d !== undefined && d.total > 0 && d.right === d.total;
    }
    case "path-complete": {
      const p = f.paths.get(rule.path);
      return p !== undefined && p.total > 0 && p.done === p.total;
    }
    case "marks":
      return (f.marks?.[rule.kind] ?? 0) >= rule.count;
  }
}

/** How far along an award is, for a quiet "4 of 7 days" under unearned awards. */
export function awardProgress(
  rule: Award["rule"],
  f: AwardFacts,
): { have: number; need: number } {
  switch (rule.type) {
    case "streak":
      return { have: Math.min(f.longestStreak, rule.days), need: rule.days };
    case "steady-reader":
      return {
        have: Math.min(f.steady(rule.daysPerWeek), rule.weeks),
        need: rule.weeks,
      };
    case "faithful-reviewer":
      return {
        have: Math.min(f.onTimeReviews, rule.reviews),
        need: rule.reviews,
      };
    case "book-complete": {
      const b = f.ideaBooks.get(rule.book);
      return { have: b?.have ?? 0, need: b?.need ?? 0 };
    }
    case "bible-book": {
      const info = BOOKS.find((b) => bookSlug(b) === rule.book);
      if (!info) return { have: 0, need: 0 };
      // The stamp, in either mode, is every chapter read (Rob, 2026-12-13:
      // reflections are optional; reflecting adds the small diamond inside
      // the open one, bookReflected in won.ts). The book test earns the
      // Scholar seal on top of it: its tier, never the stamp itself.
      return stretchProgress(
        f.chapters.get(rule.book),
        1,
        info.chapters,
        f.notes.has(bookReflectionKey(rule.book)),
      );
    }
    case "bible-arc": {
      const p = stretchProgress(
        f.chapters.get(rule.book),
        rule.from,
        rule.to,
        f.notes.has(arcReflectionKey(rule.book, rule.from)),
      );
      return { have: p.have, need: p.need };
    }
    case "deep-dive-complete": {
      const d = f.dives.get(rule.dive);
      return { have: d?.right ?? 0, need: d?.total ?? 0 };
    }
    case "path-complete": {
      const p = f.paths.get(rule.path);
      return { have: p?.done ?? 0, need: p?.total ?? 0 };
    }
    case "marks":
      return {
        have: Math.min(f.marks?.[rule.kind] ?? 0, rule.count),
        need: rule.count,
      };
  }
}

/**
 * Sessions complete on each path: stamped in ink, as lib/progress/path.ts has
 * it (reached Reflect, or every idea read and every card collected).
 */
export function pathsDone(
  state: ProgressState,
  catalog: Catalog,
): Map<string, { done: number; total: number }> {
  state = sessionSide(state);
  const read = new Set(state.reads.map((r) => r.idea));
  const cards = collectedCards(state, catalog);
  const got = new Set(cards.map((c) => c.idea));
  // a card won by its questions counts as its idea read, as on the passport
  for (const c of cards) if (!c.explorer) read.add(c.idea);
  return new Map(
    (catalog.paths ?? []).map((p) => [
      p.id,
      {
        done: p.sessions.filter(
          (s) =>
            (s.id !== undefined &&
              Object.hasOwn(state.seen, `stop:${p.id}:${s.id}`)) ||
            (s.ideas.every((id) => read.has(id)) &&
              s.cards.every((id) => got.has(id))),
        ).length,
        total: p.sessions.length,
      },
    ]),
  );
}

// ---------- the whole journey ----------

export type JourneySummary<
  S extends Pick<Station, "id" | "xp">,
  A extends Pick<Award, "id" | "rule">,
> = {
  xp: XpBreakdown;
  station: StationPosition<S> | null;
  streak: { current: number; longest: number };
  days: Day[];
  books: BookProgress[];
  /** All 66 books of the Bible: chapters read and closing reflection. */
  bible: BibleBookProgress[];
  due: ReviewCard[];
  earned: A[];
  facts: AwardFacts;
};

export function summarize<
  S extends Pick<Station, "id" | "xp">,
  A extends Pick<Award, "id" | "rule">,
>(
  state: ProgressState,
  catalog: Catalog,
  stations: S[],
  awards: A[],
  today: Day,
): JourneySummary<S, A> {
  const xp = xpBreakdown(state, catalog);
  const days = activeDays(state);
  const streak = streaks(days, today);
  const books = bookProgress(state, catalog);
  const chapters = chaptersRead(state);
  const notes = reflectedSessions(state);
  const bible = bibleBookProgress(state, chapters);
  const steadyCache = new Map<number, number>();
  const bookTests = new Map(
    catalog.books.flatMap((b) => {
      const info = BOOKS.find((x) => bookSlug(x) === b.id);
      return b.chapters?.length && info && b.chapters.length === info.chapters
        ? [[b.id, bookTestStanding(state, b.id, b.chapters)] as const]
        : [];
    }),
  );
  const facts: AwardFacts = {
    longestStreak: streak.longest,
    steady: (perWeek) => {
      if (!steadyCache.has(perWeek))
        steadyCache.set(perWeek, steadyWeeks(state, perWeek));
      return steadyCache.get(perWeek)!;
    },
    onTimeReviews: reviewLog(state.answers).onTime,
    ideaBooks: new Map(
      books.map((b) => [b.id, { have: b.ideasRead, need: b.ideasTotal }]),
    ),
    chapters,
    notes,
    bookTests,
    testamentTests: {
      OT: testamentTestStanding(state, "OT", bookTests, bible),
      NT: testamentTestStanding(state, "NT", bookTests, bible),
    },
    dives: new Map(
      diveProgress(state, catalog).map((d) => [
        d.id,
        { right: d.right, total: d.total },
      ]),
    ),
    paths: pathsDone(state, catalog),
    marks: markCounts(state),
  };
  return {
    xp,
    station: stationFor(xp.total, stations),
    streak,
    days,
    books,
    bible,
    due: dueReviewsFor(state, today),
    earned: awards.filter((a) => isEarned(a.rule, facts)),
    facts,
  };
}

/** What a celebration can be for: stations, awards, collected cards, passed milestone reviews. */
export type CelebrationSource = {
  station: { index: number } | null;
  earned: Array<{ id: string }>;
  /** Collected cards (journeySummary's `cards`). */
  cards?: Array<{ idea: string }>;
  /** Milestone review ids passed at least once (journeySummary's `passed`). */
  passed?: string[];
  /** Finished decks by how far they have climbed (journeySummary's `deckLevels`). */
  deckLevels?: ReadonlyMap<string, string>;
  /** journeySummary's facts: Path sessions done, for the note on saving. */
  facts?: {
    paths?: Map<string, { done: number }>;
    /** Tested books' standing: a book award there is a seal of that tier. */
    bookTests?: Map<string, { tier: BookTestStanding["tier"] }>;
  };
};

/** The one-time note on how saving works, after the first card or Path step. */
export const SAVING_NOTE_KEY = "note:saving";

/**
 * The one-time question after the first award has been celebrated (Rob,
 * 2026-12-07): Explorer or Scholar, and what to call the reader.
 */
export const CHOICE_NOTE_KEY = "note:mode-and-name";

/** The reader has something worth saving: a card collected or a Path step done. */
const hasSomethingSaved = (summary: CelebrationSource) =>
  (summary.cards?.length ?? 0) > 0 ||
  [...(summary.facts?.paths?.values() ?? [])].some((p) => p.done > 0);

/**
 * Celebration keys for what's been reached but not yet celebrated. The first
 * station is never celebrated. Keys: "station:<id>", "award:<id>",
 * "card:<idea>", "milestone:<id>".
 */
export function pendingCelebrations(
  summary: CelebrationSource,
  stations: Array<{ id: string }>,
  seen: Record<string, number>,
): {
  stations: string[];
  awards: string[];
  cards: string[];
  milestones: string[];
  /** Show the note on how saving works (once). */
  saving: boolean;
  /** Ask Explorer or Scholar, and a name (once, after the first award is seen). */
  choice: boolean;
} {
  const reached = summary.station
    ? stations.slice(1, summary.station.index + 1)
    : [];
  return {
    stations: reached
      .map((s) => s.id)
      .filter((id) => !(`station:${id}` in seen)),
    awards: summary.earned
      .map((a) => a.id)
      .filter((id) => !(`award:${id}` in seen)),
    cards: (summary.cards ?? [])
      .map((c) => c.idea)
      .filter((id) => !(`card:${id}` in seen)),
    milestones: (summary.passed ?? []).filter(
      (id) => !(`milestone:${id}` in seen),
    ),
    saving: hasSomethingSaved(summary) && !(SAVING_NOTE_KEY in seen),
    choice:
      Object.keys(seen).some((k) => k.startsWith("award:")) &&
      !(CHOICE_NOTE_KEY in seen),
  };
}

/** Every celebration key the summary has reached, for marking an import as already seen. */
export function reachedKeys(
  summary: CelebrationSource,
  stations: Array<{ id: string }>,
): string[] {
  const reached = summary.station
    ? stations.slice(0, summary.station.index + 1)
    : [];
  return [
    ...reached.map((s) => `station:${s.id}`),
    ...summary.earned.map((a) => `award:${a.id}`),
    ...(summary.cards ?? []).map((c) => `card:${c.idea}`),
    ...(summary.passed ?? []).map((id) => `milestone:${id}`),
    ...(hasSomethingSaved(summary) ? [SAVING_NOTE_KEY] : []),
    ...(summary.earned.length > 0 ? [CHOICE_NOTE_KEY] : []),
    // a finished deck's own keys (components/progress/lifts.ts): one short of
    // gold leaves gold still to celebrate
    ...[...(summary.deckLevels ?? [])].flatMap(([id, level]) => [
      `deck:${id}:open`,
      ...(level === "gold" ? [`deck:${id}`] : []),
    ]),
  ];
}
