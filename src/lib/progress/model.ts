/**
 * The progress model: what the browser remembers about a reader, stored as one
 * versioned JSON value under `myrtle-progress`.
 *
 * It holds timestamped records, never counters. XP, stations, streaks, review
 * schedules and awards are all derived from the records (see rules.ts), so
 * nothing can be counted twice and the rules can change without a migration.
 * Records are append-only and keyed, so two copies (this browser and a future
 * cloud copy, or an imported file) merge by union: see `mergeProgress`.
 */
import { z } from "zod/mini";
import { DAY_RE, localDay } from "./dates";

export const PROGRESS_KEY = "myrtle-progress";
export const PROGRESS_VERSION = 1;
/** The `kind` written into exported files, so an import can recognise one. */
export const EXPORT_KIND = "myrtle-progress";

const Slug = z.string().check(z.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/));
const Day = z.string().check(z.regex(DAY_RE));
const At = z.int().check(z.nonnegative());
const Count = At;
const opt = z.optional;

/** An idea read with enough time on the card to earn credit. At most one per idea per day. */
export const ReadRecord = z.object({
  idea: Slug,
  book: Slug,
  /** Read inside a Path session: counts for that session, not for the book. */
  session: opt(Slug),
  at: At,
  day: Day,
});
export type ReadRecord = z.infer<typeof ReadRecord>;

/** One answer to one quiz question. Every answer is kept; rules.ts decides what counts. */
export const AnswerRecord = z.object({
  quiz: Slug,
  /** Question id, unique within its quiz. */
  q: Slug,
  /** The book, for a book's quizzes; a deep dive's questions have `dive` instead. */
  book: opt(Slug),
  idea: opt(Slug),
  dive: opt(Slug),
  /** Answered inside a Path session: counts for that session, not for the
   * book's quizzes (the card and reviews count either way). */
  session: opt(Slug),
  choice: Count,
  correct: z.boolean(),
  at: At,
  day: Day,
});
export type AnswerRecord = z.infer<typeof AnswerRecord>;

/** The last thing the reader opened, for the Continue pill. Only site-internal links. */
export const ViewRecord = z.object({
  kind: z.enum(["idea", "book", "page"]),
  id: z.string().check(z.minLength(1), z.maxLength(120)),
  title: z.string().check(z.minLength(1), z.maxLength(200)),
  href: z
    .string()
    .check(z.regex(/^\/(?![/\\])[^\s\\]*$/, "must be a site path")),
  at: At,
});
export type ViewRecord = z.infer<typeof ViewRecord>;

/** True when `href` opens a page on `origin` (the site), never another site. */
export function isSiteHref(href: string, origin: string): boolean {
  try {
    return new URL(href, origin).origin === origin;
  } catch {
    return false;
  }
}

/**
 * One sitting of a milestone review ("station:ur", "cards:10", "book:ruth").
 * Kept for every sitting, passed or not: the latest pass opens the way on,
 * and `shown`/`missed` drive each card's strength and "practice" mark.
 */
export const MilestoneRecord = z.object({
  milestone: z.string().check(z.regex(/^[a-z]+:[a-z0-9-]+$/), z.maxLength(80)),
  right: Count,
  total: z.int().check(z.positive()),
  /** Ideas whose cards were in this sitting. */
  shown: z.array(Slug).check(z.maxLength(40)),
  /** Ideas with at least one item answered wrong. */
  missed: z.array(Slug).check(z.maxLength(40)),
  at: At,
  day: Day,
});
export type MilestoneRecord = z.infer<typeof MilestoneRecord>;

/**
 * A private note written in a Path session's Reflect step, or at the end of a
 * book of the Bible (session "book-<slug>"). It never leaves the browser
 * except in an export the reader makes. Only the latest note for each
 * session is kept; an empty note means the reader cleared it.
 */
export const ReflectionRecord = z.object({
  session: Slug,
  text: z.string().check(z.maxLength(2000)),
  at: At,
  day: Day,
  /** The question as it was asked, for the Journal (guided reflections). */
  prompt: opt(z.string().check(z.maxLength(500))),
});
export type ReflectionRecord = z.infer<typeof ReflectionRecord>;

/**
 * A chapter of the Bible marked read (or unmarked) in the reader. Only the
 * latest mark for each chapter counts, so a mis-tap can be undone and two
 * copies still merge by keeping the later mark.
 */
export const ChapterRecord = z.object({
  /** The book's slug: "genesis", "1-samuel", "song-of-songs". */
  book: Slug,
  chapter: z.int().check(z.minimum(1), z.maximum(150)),
  read: z.boolean(),
  /** How it was finished, when Myrtle saw it through rather than a tap:
   * the reading heard to the end, or the text read through (the chapter's
   * awards; Rob, 2026-12-07). */
  how: opt(z.array(z.enum(["listened", "read"])).check(z.maxLength(2))),
  at: At,
  day: Day,
});
export type ChapterRecord = z.infer<typeof ChapterRecord>;
export type ChapterWay = NonNullable<ChapterRecord["how"]>[number];

/**
 * Explorer or Scholar (docs/plans/modes-and-journal.md): how progress is
 * read, never what is kept, so switching loses nothing. The latest choice
 * wins; none yet is Explorer.
 */
export const READER_MODES = ["explorer", "scholar"] as const;
export type ReaderMode = (typeof READER_MODES)[number];
export const ModeRecord = z.object({ mode: z.enum(READER_MODES), at: At });
export type ModeRecord = z.infer<typeof ModeRecord>;

/** The tones a verse can be highlighted in (tokens.css, --mark-*). */
export const MARK_TONES = ["gilt", "sage", "sky", "rose"] as const;
export type MarkTone = (typeof MARK_TONES)[number];

/**
 * A verse or a run of verses the reader kept: highlighted in a tone, with a
 * note, or simply saved (Rob, 2026-12-07: "highlight contiguous verses").
 * Keyed by book and verse numbers, not by translation, so it shows in the
 * BSB and the KJV alike. Each edit is a new record with the same id; the
 * latest counts, and a removed mark is kept as `gone` so a merge can't bring
 * it back.
 */
export const MarkRecord = z
  .object({
    id: z.string().check(z.regex(/^[a-z0-9]{6,24}$/)),
    /** The book's slug: "genesis", "1-samuel". */
    book: Slug,
    chapter: z.int().check(z.minimum(1), z.maximum(150)),
    from: z.int().check(z.minimum(1), z.maximum(200)),
    to: z.int().check(z.minimum(1), z.maximum(200)),
    tone: opt(z.enum(MARK_TONES)),
    note: opt(z.string().check(z.maxLength(4000))),
    gone: opt(z.literal(true)),
    at: At,
    day: Day,
  })
  .check(z.refine((m) => m.to >= m.from, "to before from"));
export type MarkRecord = z.infer<typeof MarkRecord>;

/**
 * An echo the reader kept (Rob, 2026-12-13: "allow the reader to save a
 * connection they like in their journal maybe and add their own connection
 * note"): one link on a pair's echoes page, named by its two references
 * ("Genesis 3:15 > Romans 16:20"), so it holds in any translation. Latest
 * edit counts and a removed one is kept as `gone`, as marks are.
 */
export const EchoRecord = z.object({
  /** The page's own book and the other book: "genesis", "romans". */
  book: Slug,
  other: Slug,
  link: z.string().check(z.minLength(3), z.maxLength(120)),
  /** The chapter of `book` the link starts in, for the page's anchor. */
  chapter: z.int().check(z.minimum(1), z.maximum(150)),
  note: opt(z.string().check(z.maxLength(4000))),
  gone: opt(z.literal(true)),
  at: At,
  day: Day,
});
export type EchoRecord = z.infer<typeof EchoRecord>;
export const echoId = (e: Pick<EchoRecord, "book" | "other" | "link">) =>
  `${e.book}|${e.other}|${e.link}`;

/**
 * An Explorer card (Rob, 2026-12-12): a card an Explorer took without its
 * questions, once the idea was read. Only the first take of an idea counts;
 * answering every question later turns it into an answered card.
 */
export const TakeRecord = z.object({ idea: Slug, at: At, day: Day });
export type TakeRecord = z.infer<typeof TakeRecord>;

/**
 * Using Myrtle, for its usage awards (Rob, 2026-12-12): time spent hearing a
 * reading or in the Atlas's Watch mode, kept as seconds a day; and the first
 * opening of each glossary entry and each Atlas place. Two copies of the same
 * day keep the longer time, so a merge never counts a day twice.
 */
export const TIME_USES = ["listen", "watch"] as const;
export const OPEN_USES = ["glossary", "atlas"] as const;
export type TimeUse = (typeof TIME_USES)[number];
export type OpenUse = (typeof OPEN_USES)[number];
export const UseRecord = z.union([
  z.object({
    kind: z.enum(TIME_USES),
    secs: z.int().check(z.minimum(0), z.maximum(86_400)),
    at: At,
    day: Day,
  }),
  z.object({
    kind: z.enum(OPEN_USES),
    /** The glossary key ("person-abraham") or the place's id. */
    key: z.string().check(z.regex(/^[a-z0-9][a-z0-9-]{0,80}$/)),
    at: At,
    day: Day,
  }),
]);
export type UseRecord = z.infer<typeof UseRecord>;

/**
 * A celebration key is always "kind:id" ("station:ur", "seal:ruth:gold",
 * "opened:ruth:2"), so no key can be a name every object inherits
 * ("constructor", "__proto__"), which would break the merge.
 */
export const SEEN_KEY_RE = /^[a-z]+(?::[a-z0-9][a-z0-9_.-]*)+$/;
const SeenKey = z.string().check(z.maxLength(80), z.regex(SEEN_KEY_RE));
const Seen = z.record(SeenKey, At);

/** The entries of a stored `seen` map that are valid, the rest dropped. */
function keepValidSeen(v: unknown): Record<string, number> {
  if (!isObject(v)) return {};
  const out: Record<string, number> = {};
  for (const [k, at] of Object.entries(v))
    if (SeenKey.safeParse(k).success && At.safeParse(at).success)
      out[k] = at as number;
  return out;
}

export const ProgressState = z.object({
  v: z.literal(PROGRESS_VERSION),
  reads: z.array(ReadRecord),
  answers: z.array(AnswerRecord),
  /** Added after v1 shipped as drafts; optional so earlier files still read. */
  milestones: z._default(z.array(MilestoneRecord), []),
  /** Added with the Path engine; optional so earlier files still read. */
  reflections: z._default(z.array(ReflectionRecord), []),
  /** Added with book awards; optional so earlier files still read. */
  chapters: z._default(z.array(ChapterRecord), []),
  /** Added with highlights and notes; optional so earlier files still read. */
  marks: z._default(z.array(MarkRecord), []),
  /** Added with Explorer cards; optional so earlier files still read. */
  takes: z._default(z.array(TakeRecord), []),
  /** Added with saved echoes; optional so earlier files still read. */
  echoes: z._default(z.array(EchoRecord), []),
  /** Added with the usage awards; optional so earlier files still read. */
  uses: z._default(z.array(UseRecord), []),
  lastViewed: z.nullable(ViewRecord),
  /** Added with Explorer and Scholar; optional so earlier files still read. */
  mode: z._default(z.nullable(ModeRecord), null),
  /** Celebrations already shown: "station:ur", "award:seven-days" → when. */
  seen: Seen,
});
export type ProgressState = z.infer<typeof ProgressState>;

// ---------- the book's records and a session's ----------

/**
 * Three kinds of progress are kept apart: a book's key ideas (reads and quiz
 * answers on the book's own pages), the Bible's chapters (marked read), and
 * the Path's sessions (reads and answers made inside a session). The card
 * shelf, reviews, streaks and XP count everything.
 */
export const bookSide = (s: ProgressState): ProgressState => ({
  ...s,
  reads: s.reads.filter((r) => !r.session),
  answers: s.answers.filter((a) => !a.session),
});

/** The marks the reader still has (not removed), in Bible order within a book. */
export const liveMarks = (s: ProgressState) =>
  s.marks
    .filter((m) => !m.gone)
    .sort((a, b) => a.chapter - b.chapter || a.from - b.from || a.to - b.to);

/** The echoes the reader still keeps, newest first. */
export const liveEchoes = (s: ProgressState) =>
  (s.echoes ?? []).filter((e) => !e.gone).sort((a, b) => b.at - a.at);

/** Only what was done inside Path sessions (or inside one, if named). */
export const sessionSide = (
  s: ProgressState,
  session?: string,
): ProgressState => ({
  ...s,
  reads: s.reads.filter((r) => (session ? r.session === session : !!r.session)),
  answers: s.answers.filter((a) =>
    session ? a.session === session : !!a.session,
  ),
});

export const EMPTY_PROGRESS: ProgressState = Object.freeze({
  v: PROGRESS_VERSION,
  reads: [],
  answers: [],
  milestones: [],
  reflections: [],
  chapters: [],
  marks: [],
  takes: [],
  echoes: [],
  uses: [],
  lastViewed: null,
  mode: null,
  seen: {},
}) as ProgressState;

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

function keepValid<T>(schema: z.ZodMiniType<T>, list: unknown): T[] {
  if (!Array.isArray(list)) return [];
  return list.flatMap((item) => {
    const r = schema.safeParse(item);
    return r.success ? [r.data] : [];
  });
}

/**
 * Reads the stored value. Never throws: unreadable JSON or an unknown version
 * is a fresh start (`corrupt: true`), and a single bad record is dropped
 * rather than losing the rest: a bad celebration key drops that key alone,
 * and anything dated more than a day after `now` is brought back to `now`.
 */
export function parseStored(
  raw: string | null | undefined,
  now: number = Date.now(),
): {
  state: ProgressState;
  corrupt: boolean;
} {
  if (!raw) return { state: EMPTY_PROGRESS, corrupt: false };
  let v: unknown;
  try {
    v = JSON.parse(raw);
  } catch {
    return { state: EMPTY_PROGRESS, corrupt: true };
  }
  if (!isObject(v) || v.v !== PROGRESS_VERSION)
    return { state: EMPTY_PROGRESS, corrupt: true };
  const lastViewed = ViewRecord.safeParse(v.lastViewed);
  const mode = ModeRecord.safeParse(v.mode);
  return {
    state: clampFuture(
      normalize({
        v: PROGRESS_VERSION,
        reads: keepValid(ReadRecord, v.reads),
        answers: keepValid(AnswerRecord, v.answers),
        milestones: keepValid(MilestoneRecord, v.milestones),
        reflections: keepValid(ReflectionRecord, v.reflections),
        chapters: keepValid(ChapterRecord, v.chapters),
        marks: keepValid(MarkRecord, v.marks),
        takes: keepValid(TakeRecord, v.takes),
        echoes: keepValid(EchoRecord, v.echoes),
        uses: keepValid(UseRecord, v.uses),
        lastViewed: lastViewed.success ? lastViewed.data : null,
        mode: mode.success ? mode.data : null,
        seen: keepValidSeen(v.seen),
      }),
      now,
    ),
    corrupt: false,
  };
}

/** A record dated further ahead than this is a wrong clock or a forged file. */
export const MAX_AHEAD_MS = 86_400_000;

/** Every list of timestamped records in a state. */
function recordLists(
  s: ProgressState,
): Array<Array<{ at: number; day?: string }>> {
  return [
    s.reads,
    s.answers,
    s.milestones,
    s.reflections,
    s.chapters,
    s.marks,
    s.takes,
    s.echoes,
    s.uses,
  ];
}

/** Every `at` in a state: its records, celebrations, last view and mode. */
function allTimes(s: ProgressState): number[] {
  return [
    ...recordLists(s).flatMap((l) => l.map((r) => r.at)),
    ...Object.values(s.seen),
    ...(s.lastViewed ? [s.lastViewed.at] : []),
    ...(s.mode ? [s.mode.at] : []),
  ];
}

/**
 * The latest calendar day a record may carry: tomorrow in UTC, which is on or
 * after today in every time zone.
 */
const maxDay = (now: number) =>
  new Date(now + MAX_AHEAD_MS).toISOString().slice(0, 10);

/** True when any record's time or calendar day is more than a day ahead. */
function hasFuture(s: ProgressState, now: number): boolean {
  const limit = now + MAX_AHEAD_MS;
  const last = maxDay(now);
  return (
    allTimes(s).some((at) => at > limit) ||
    recordLists(s).some((l) =>
      l.some((r) => r.day !== undefined && r.day > last),
    )
  );
}

/**
 * Brings anything dated more than a day ahead back to now, so a record from a
 * wrong clock can't outrank every later edit for good ("latest wins"), nor
 * keep a review waiting for a day years off. Future times keep their order a
 * millisecond apart, so two answers to one question stay two answers.
 */
function clampFuture(s: ProgressState, now: number): ProgressState {
  if (!hasFuture(s, now)) return s;
  const limit = now + MAX_AHEAD_MS;
  const last = maxDay(now);
  const ahead = [...new Set(allTimes(s).filter((at) => at > limit))].sort(
    (a, b) => a - b,
  );
  const moved = new Map(ahead.map((at, i) => [at, now + i]));
  const time = (at: number) => moved.get(at) ?? at;
  const fix = <T extends { at: number; day?: string }>(r: T): T => {
    const at = time(r.at);
    const day = r.day !== undefined && r.day > last ? localDay(at) : r.day;
    return at === r.at && day === r.day ? r : { ...r, at, day };
  };
  return normalize({
    ...s,
    reads: s.reads.map(fix),
    answers: s.answers.map(fix),
    milestones: s.milestones.map(fix),
    reflections: s.reflections.map(fix),
    chapters: s.chapters.map(fix),
    marks: s.marks.map(fix),
    takes: s.takes.map(fix),
    echoes: s.echoes.map(fix),
    uses: s.uses.map(fix),
    lastViewed: s.lastViewed && fix(s.lastViewed),
    mode: s.mode && fix(s.mode),
    seen: Object.fromEntries(
      Object.entries(s.seen).map(([k, at]) => [k, time(at)]),
    ),
  });
}

export function serialize(state: ProgressState): string {
  return JSON.stringify(state);
}

/** Sorted by time and de-duplicated by record key, so equal states serialize equally. */
export function normalize(s: ProgressState): ProgressState {
  const reads = new Map<string, ReadRecord>();
  for (const r of s.reads) {
    const key = `${r.idea}|${r.session ?? ""}|${r.day}`;
    const prev = reads.get(key);
    if (!prev || r.at < prev.at) reads.set(key, r);
  }
  const answers = new Map<string, AnswerRecord>();
  for (const a of s.answers) answers.set(`${a.quiz}|${a.q}|${a.at}`, a);
  const milestones = new Map<string, MilestoneRecord>();
  for (const m of s.milestones ?? [])
    milestones.set(`${m.milestone}|${m.at}`, m);
  // The latest note per session and day: a later day's answer stacks above the
  // earlier ones (Rob, 2026-12-13), while saving again the same day replaces
  // (ties: the longer text, so merging is order-independent).
  const reflections = new Map<string, ReflectionRecord>();
  for (const r of s.reflections ?? []) {
    const key = `${r.session}|${r.day}`;
    const prev = reflections.get(key);
    if (
      !prev ||
      r.at > prev.at ||
      (r.at === prev.at && r.text.length > prev.text.length) ||
      (r.at === prev.at &&
        r.text.length === prev.text.length &&
        r.text > prev.text)
    )
      reflections.set(key, r);
  }
  // The latest mark per chapter (ties: "read" wins, so merging is
  // order-independent). While it stays read, the ways it was finished add up.
  const chapters = new Map<string, ChapterRecord>();
  const inTime = [...(s.chapters ?? [])].sort(
    (a, b) => a.at - b.at || Number(a.read) - Number(b.read),
  );
  for (const c of inTime) {
    const key = `${c.book}|${c.chapter}`;
    const prev = chapters.get(key);
    const how = [
      ...new Set([...(prev?.read ? (prev.how ?? []) : []), ...(c.how ?? [])]),
    ].sort();
    chapters.set(key, c.read && how.length ? { ...c, how } : c);
  }
  // The latest edit per mark (ties: removed wins, then the fuller record,
  // so merging is order-independent).
  const marks = new Map<string, MarkRecord>();
  const later = (m: MarkRecord, p: MarkRecord) =>
    m.at !== p.at
      ? m.at > p.at
      : !!m.gone !== !!p.gone
        ? !!m.gone
        : JSON.stringify(m) > JSON.stringify(p);
  for (const m of s.marks ?? []) {
    const prev = marks.get(m.id);
    if (!prev || later(m, prev)) marks.set(m.id, m);
  }
  // The latest edit per echo, by the same rules as marks.
  const echoes = new Map<string, EchoRecord>();
  const laterEcho = (e: EchoRecord, p: EchoRecord) =>
    e.at !== p.at
      ? e.at > p.at
      : !!e.gone !== !!p.gone
        ? !!e.gone
        : JSON.stringify(e) > JSON.stringify(p);
  for (const e of s.echoes ?? []) {
    const prev = echoes.get(echoId(e));
    if (!prev || laterEcho(e, prev)) echoes.set(echoId(e), e);
  }
  // The first take of each idea.
  const takes = new Map<string, TakeRecord>();
  for (const t of s.takes ?? []) {
    const prev = takes.get(t.idea);
    if (!prev || t.at < prev.at) takes.set(t.idea, t);
  }
  // A day's time: the longest copy. An opening: the first.
  const uses = new Map<string, UseRecord>();
  for (const u of s.uses ?? []) {
    const key = "secs" in u ? `${u.kind}|${u.day}` : `${u.kind}|${u.key}`;
    const prev = uses.get(key);
    if (
      !prev ||
      ("secs" in u && "secs" in prev
        ? u.secs > prev.secs || (u.secs === prev.secs && u.at < prev.at)
        : u.at < prev.at)
    )
      uses.set(key, u);
  }
  const byTime = <T extends { at: number }>(a: T, b: T) => a.at - b.at;
  return {
    v: PROGRESS_VERSION,
    reads: [...reads.values()].sort(byTime),
    answers: [...answers.values()].sort(byTime),
    milestones: [...milestones.values()].sort(byTime),
    reflections: [...reflections.values()].sort(byTime),
    chapters: [...chapters.values()].sort(byTime),
    marks: [...marks.values()].sort(byTime),
    takes: [...takes.values()].sort(byTime),
    echoes: [...echoes.values()].sort(byTime),
    uses: [...uses.values()].sort(byTime),
    lastViewed: s.lastViewed,
    mode: s.mode ?? null,
    seen: s.seen,
  };
}

/**
 * Combines two copies of a reader's progress: the union of their records,
 * the later "last viewed", and the earlier time each celebration was seen.
 * Merging is order-independent and merging a copy with itself changes nothing.
 */
export function mergeProgress(
  a: ProgressState,
  b: ProgressState,
): ProgressState {
  const seen: Record<string, number> = { ...a.seen };
  for (const [k, at] of Object.entries(b.seen))
    seen[k] = Object.hasOwn(seen, k) ? Math.min(seen[k], at) : at;
  const lastViewed =
    !a.lastViewed || (b.lastViewed && b.lastViewed.at > a.lastViewed.at)
      ? b.lastViewed
      : a.lastViewed;
  const mode = !a.mode || (b.mode && b.mode.at > a.mode.at) ? b.mode : a.mode;
  return normalize({
    v: PROGRESS_VERSION,
    reads: [...a.reads, ...b.reads],
    answers: [...a.answers, ...b.answers],
    milestones: [...a.milestones, ...b.milestones],
    reflections: [...a.reflections, ...b.reflections],
    chapters: [...a.chapters, ...b.chapters],
    marks: [...a.marks, ...b.marks],
    takes: [...a.takes, ...b.takes],
    echoes: [...(a.echoes ?? []), ...(b.echoes ?? [])],
    uses: [...(a.uses ?? []), ...(b.uses ?? [])],
    lastViewed,
    mode,
    seen,
  });
}

/** The file a reader downloads: the state wrapped with what it is and when it was made. */
export function toExportFile(state: ProgressState, now: number): string {
  return JSON.stringify(
    {
      kind: EXPORT_KIND,
      exportedAt: new Date(now).toISOString(),
      progress: state,
    },
    null,
    2,
  );
}

/**
 * Limits, so a hostile file can't hang the page. A browser keeps about 5
 * million characters for a site, and the download is that store written out
 * with indents, so the cap sits well above any file Myrtle could have made.
 */
export const MAX_IMPORT_BYTES = 12_000_000;
const MAX_RECORDS = 100_000;

export type ImportResult =
  | {
      ok: true;
      state: ProgressState;
      exportedAt: string | null;
      counts: { reads: number; answers: number };
    }
  | { ok: false; error: string };

/**
 * Checks a file before import. Unlike `parseStored`, it is strict: the whole
 * file must be a valid Myrtle progress file, or nothing is imported. The
 * error is plain English for the reader.
 */
export function parseImportFile(
  text: string,
  now: number = Date.now(),
): ImportResult {
  if (text.length > MAX_IMPORT_BYTES)
    return {
      ok: false,
      error: "This file is too large to be a progress file.",
    };
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    return { ok: false, error: "This file isn't readable JSON." };
  }
  if (!isObject(v) || v.kind !== EXPORT_KIND || !isObject(v.progress))
    return {
      ok: false,
      error: "This doesn't look like a Myrtle progress file.",
    };
  if (v.progress.v !== PROGRESS_VERSION)
    return {
      ok: false,
      error: "This progress file is from a version of Myrtle we can't read.",
    };
  const p = v.progress;
  const lists = [
    "reads",
    "answers",
    "milestones",
    "reflections",
    "chapters",
    "marks",
    "takes",
    "echoes",
    "uses",
  ];
  if (
    lists.some((k) => Array.isArray(p[k]) && p[k].length > MAX_RECORDS) ||
    (isObject(p.seen) && Object.keys(p.seen).length > MAX_RECORDS)
  )
    return { ok: false, error: "This file has too many records." };
  const r = ProgressState.safeParse(p);
  if (!r.success)
    return {
      ok: false,
      error:
        "Some of the records in this file are damaged, so it wasn't imported.",
    };
  const state = normalize(r.data);
  if (hasFuture(state, now))
    return {
      ok: false,
      error:
        "Some records in this file are dated in the future, so it wasn't imported. Check the date and time on the device that saved it.",
    };
  return {
    ok: true,
    state,
    exportedAt: typeof v.exportedAt === "string" ? v.exportedAt : null,
    counts: { reads: state.reads.length, answers: state.answers.length },
  };
}
