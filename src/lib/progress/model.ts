/**
 * The progress model: what the browser remembers about a reader, stored as one
 * versioned JSON value under `myrtle-progress-2` (version 1 lived under
 * `myrtle-progress` and is merged in on load).
 *
 * It holds timestamped records, never counters. XP, stations, streaks, review
 * schedules and awards are all derived from the records (see rules.ts), so
 * nothing can be counted twice and the rules can change without a migration.
 * Two copies (this browser and a cloud copy, or an imported file) merge by
 * the union of their records by id: see `mergeProgress` and
 * docs/plans/sync-design.md, which sets the rule. In short: every record has
 * an `id`; which edit wins goes by a Lamport counter (`seq`), never the
 * device's clock alone; a reset generation (`g`, `reset`) keeps a Start over
 * done; and fields this build doesn't know are carried through, not dropped.
 */
import { z } from "zod/mini";
import { DAY_RE, dayNumber, fromDayNumber, localDay } from "./dates";

export const PROGRESS_KEY = "myrtle-progress-2";
/** Where version 1 lived. Left for a tab still open on an older build. */
export const PROGRESS_V1_KEY = "myrtle-progress";
export const PROGRESS_VERSION = 2;
/** The `kind` written into exported files, so an import can recognise one. */
export const EXPORT_KIND = "myrtle-progress";

const Slug = z.string().check(z.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/));
const Day = z.string().check(z.regex(DAY_RE));
const At = z.int().check(z.nonnegative());
const Count = At;
const opt = z.optional;
/** A point in the merge order: `[seq, at]`. */
const Stamp = z.tuple([At, At]);
type Stamp = [number, number];
const stampOf = (r: { seq?: number; at: number }): Stamp => [r.seq ?? 0, r.at];
const afterStamp = (a: Stamp, b: Stamp) => a[0] - b[0] || a[1] - b[1];
const laterStamp = (a: Stamp | undefined, b: Stamp | undefined) =>
  !a ? b : !b ? a : afterStamp(a, b) >= 0 ? a : b;

/** A record's id: lower-case letters and digits. */
export const ID_RE = /^[a-z0-9]{6,24}$/;
const Id = z.string().check(z.regex(ID_RE));

/**
 * What every record carries for sync: an `id` (given on load to records from
 * before ids, hashed from their old key), the Lamport `seq` it was made at
 * (0 or absent before), and the reset generation `g` it was made in (absent
 * is 0).
 */
const meta = { id: opt(Id), seq: opt(Count), g: opt(Count) };
export type Meta = { id?: string; seq?: number; g?: number };

/** An idea read with enough time on the card to earn credit. At most one per idea per day on a device. */
export const ReadRecord = z.object({
  ...meta,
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
  ...meta,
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
  choice: Count.check(z.maximum(50)),
  correct: z.boolean(),
  at: At,
  day: Day,
});
export type AnswerRecord = z.infer<typeof AnswerRecord>;

/** The last thing the reader opened, for the Continue pill. Only site-internal links. */
export const ViewRecord = z.object({
  seq: opt(Count),
  g: opt(Count),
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
export const MilestoneRecord = z
  .object({
    ...meta,
    milestone: z
      .string()
      .check(z.regex(/^[a-z]+:[a-z0-9-]+$/), z.maxLength(80)),
    right: Count,
    total: z.int().check(z.positive()),
    /** Ideas whose cards were in this sitting. */
    shown: z.array(Slug).check(z.maxLength(40)),
    /** Ideas with at least one item answered wrong. */
    missed: z.array(Slug).check(z.maxLength(40)),
    at: At,
    day: Day,
  })
  .check(z.refine((m) => m.right <= m.total, "more right than asked"));
export type MilestoneRecord = z.infer<typeof MilestoneRecord>;

/**
 * A private note written in a Path session's Reflect step, or at the end of a
 * book of the Bible (session "book-<slug>"). It never leaves the browser
 * except in an export the reader makes. One note per session and day on a
 * device (saving again edits it); an empty note means the reader cleared it.
 */
export const ReflectionRecord = z.object({
  ...meta,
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
  ...meta,
  /** The book's slug: "genesis", "1-samuel", "song-of-songs". */
  book: Slug,
  chapter: z.int().check(z.minimum(1), z.maximum(150)),
  read: z.boolean(),
  /** How it was finished, when Myrtle saw it through rather than a tap:
   * the reading heard to the end, or the text read through (the chapter's
   * awards; Rob, 2026-12-07). */
  how: opt(z.array(z.enum(["listened", "read"])).check(z.maxLength(2))),
  /** For sync: when each way was last seen (`[seq, at]`), and when the chapter
   * was last unmarked (`cut`). A way counts while it is later than the cut,
   * so a merge keeps a way another device saw and still clears an unmark,
   * in any grouping. Absent on records from before. */
  ways: opt(z.object({ listened: opt(Stamp), read: opt(Stamp) })),
  cut: opt(Stamp),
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
export const ModeRecord = z.object({
  seq: opt(Count),
  mode: z.enum(READER_MODES),
  at: At,
});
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
    ...meta,
    id: Id,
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
  ...meta,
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
 * A card earned by reading every page of its idea, its questions still to
 * answer (Rob, 2026-12-29; at first an Explorer's choice, 2026-12-12). Only
 * the first take of an idea counts; answering every question later turns it
 * into an answered card. `given`: the book's deck gave it for the reading, so
 * it says nothing of a Path stop. One without it was taken by choice, and
 * keeps the stop's stamp it earned (sessionSide).
 */
export const TakeRecord = z.object({
  ...meta,
  idea: Slug,
  at: At,
  day: Day,
  given: z.optional(z.literal(true)),
});
export type TakeRecord = z.infer<typeof TakeRecord>;

/**
 * Using Myrtle, for its usage awards (Rob, 2026-12-12): time spent hearing a
 * reading or in the Atlas's Watch mode, kept as seconds a day on each device
 * (`dev`) and summed when counted; and the first opening of each glossary
 * entry and each Atlas place.
 */
export const TIME_USES = ["listen", "watch"] as const;
export const OPEN_USES = ["glossary", "atlas"] as const;
export type TimeUse = (typeof TIME_USES)[number];
export type OpenUse = (typeof OPEN_USES)[number];
/** Most seconds a day can count, whatever the devices add up to. */
export const DAY_SECS = 86_400;
export const UseRecord = z.union([
  z.object({
    ...meta,
    kind: z.enum(TIME_USES),
    secs: z.int().check(z.minimum(0), z.maximum(DAY_SECS)),
    /** The device that spent the time (absent before devices were told apart). */
    dev: opt(Id),
    at: At,
    day: Day,
  }),
  z.object({
    ...meta,
    kind: z.enum(OPEN_USES),
    /** The glossary key ("person-abraham") or the place's id. */
    key: z.string().check(z.regex(/^[a-z0-9][a-z0-9-]{0,80}$/)),
    at: At,
    day: Day,
  }),
]);
export type UseRecord = z.infer<typeof UseRecord>;

/** A day that is really in the calendar ("2027-02-30" isn't). */
const RealDay = Day.check(
  z.refine((d) => fromDayNumber(dayNumber(d)) === d, "no such day"),
);
/** The longest a plan can run: the whole Bible at five minutes a day fits. */
export const PLAN_MAX_DAYS = 3660;

/**
 * A reading plan (reading-plans-engine): what to read and between which days.
 * Which day holds what, and what is done, are worked out from it and never
 * stored (./plans.ts). Each edit is a new record with the same id and the
 * latest counts, as marks are.
 */
export const PlanRecord = z
  .object({
    ...meta,
    id: Id,
    /** What to read, in reading order: "bible", "testament:nt",
     * "book:ruth", "ideas", "path:whole-story". A name this build doesn't
     * know is kept and adds nothing. */
    what: z
      .array(
        z
          .string()
          .check(
            z.regex(/^[a-z]+(?::[a-z0-9]+(?:-[a-z0-9]+)*)?$/),
            z.maxLength(80),
          ),
      )
      .check(z.minLength(1), z.maxLength(100)),
    start: RealDay,
    /** The last day, itself a reading day. */
    end: RealDay,
    /** The minutes a day it was made for, when the reader chose that. */
    minutes: opt(z.int().check(z.minimum(1), z.maximum(600))),
    /** Dated by the church year, not evenly: Lent's weeks (group-plan.ts). */
    shape: opt(z.enum(["lent"])),
    /** The day what was left was last spread out again (catching up). */
    from: opt(RealDay),
    /** The day the reader paused it, while it is paused. */
    paused: opt(RealDay),
    /** Days spent paused, which its day count leaves out ("day 3 of 60"). */
    rested: opt(z.int().check(z.minimum(1), z.maximum(PLAN_MAX_DAYS))),
    /** Over: read to the end, or stopped by the reader. */
    closed: opt(z.enum(["finished", "ended"])),
    /** When it was started, the same in every edit: the plan started last is
     * the one running. */
    begun: Stamp,
    at: At,
    day: Day,
  })
  .check(
    z.refine((p) => {
      const days = dayNumber(p.end) - dayNumber(p.start);
      return days >= 0 && days < PLAN_MAX_DAYS;
    }, "ends before it starts, or runs too long"),
    z.refine(
      (p) => !p.from || (p.from >= p.start && p.from <= p.end),
      "spread out from a day outside it",
    ),
  );
export type PlanRecord = z.infer<typeof PlanRecord>;

/**
 * How many times the reader has started over (Start over, or Replace on
 * import). A merge keeps the higher generation and drops what was made in a
 * lower one, so a union can't bring old progress back.
 */
export const ResetRecord = z.object({
  gen: z.int().check(z.positive()),
  id: Id,
  at: At,
});
export type ResetRecord = z.infer<typeof ResetRecord>;

/**
 * A celebration key is always "kind:id" ("station:ur", "seal:ruth:gold",
 * "opened:ruth:2"), so no key can be a name every object inherits
 * ("constructor", "__proto__"), which would break the merge.
 */
export const SEEN_KEY_RE = /^[a-z]+(?::[a-z0-9][a-z0-9_.-]*)+$/;
const SeenKey = z.string().check(z.maxLength(80), z.regex(SEEN_KEY_RE));

/** The entries of a stored `seen` map that are valid, the rest dropped. */
function keepValidSeen(v: unknown): {
  seen: Record<string, number>;
  dropped: boolean;
} {
  if (!isObject(v)) return { seen: {}, dropped: v !== undefined };
  const seen: Record<string, number> = {};
  let dropped = false;
  for (const [k, at] of Object.entries(v))
    if (SeenKey.safeParse(k).success && At.safeParse(at).success)
      seen[k] = at as number;
    else dropped = true;
  return { seen, dropped };
}

export type ProgressState = {
  v: typeof PROGRESS_VERSION;
  reads: ReadRecord[];
  answers: AnswerRecord[];
  milestones: MilestoneRecord[];
  reflections: ReflectionRecord[];
  chapters: ChapterRecord[];
  marks: MarkRecord[];
  takes: TakeRecord[];
  echoes: EchoRecord[];
  uses: UseRecord[];
  plans: PlanRecord[];
  lastViewed: ViewRecord | null;
  mode: ModeRecord | null;
  /** Celebrations already shown: "station:ur", "award:seven-days" → when. */
  seen: Record<string, number>;
  /** The highest `seq` this copy has seen (the Lamport clock). */
  clock?: number;
  /** The latest Start over or Replace, or none. */
  reset?: ResetRecord | null;
  /**
   * Values a newer build wrote that this one doesn't know (a future list, or
   * the reserved `settings`): carried through untouched.
   */
  extra?: Record<string, unknown>;
};

/** The record lists, by name, with the schema of one record. */
const LISTS = {
  reads: ReadRecord,
  answers: AnswerRecord,
  milestones: MilestoneRecord,
  reflections: ReflectionRecord,
  chapters: ChapterRecord,
  marks: MarkRecord,
  takes: TakeRecord,
  echoes: EchoRecord,
  uses: UseRecord,
  plans: PlanRecord,
} as const;
type ListName = keyof typeof LISTS;
const LIST_NAMES = Object.keys(LISTS) as ListName[];
const KNOWN_KEYS = new Set<string>([
  "v",
  ...LIST_NAMES,
  "lastViewed",
  "mode",
  "seen",
  "clock",
  "reset",
]);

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
  // a card the book's deck gave was not earned on a stop
  takes: s.takes.filter((t) => !t.given),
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
  plans: [],
  lastViewed: null,
  mode: null,
  seen: {},
}) as ProgressState;

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

// ---------- ids and order ----------

/** A fresh id: 12 random lower-case letters and digits, without modulo bias. */
export function newId(length = 12): string {
  let out = "";
  while (out.length < length) {
    for (const b of crypto.getRandomValues(new Uint8Array(length * 2))) {
      // 252 = 7 × 36: bytes above it would favour the first few characters.
      if (b < 252 && out.length < length) out += (b % 36).toString(36);
    }
  }
  return out;
}

/** A 53-bit string hash (cyrb53), as base 36: an id for a record from before ids. */
function hashId(key: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < key.length; i++) {
    const c = key.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const n = 4294967296 * (2097151 & h2) + (h1 >>> 0);
  return n.toString(36).padStart(11, "0");
}

/** The key a record had before ids: what its id is hashed from. */
const naturalKey: { [K in ListName]: (r: ProgressState[K][number]) => string } =
  {
    reads: (r) => `read|${r.idea}|${r.session ?? ""}|${r.day}`,
    answers: (a) => `answer|${a.quiz}|${a.q}|${a.at}`,
    milestones: (m) => `milestone|${m.milestone}|${m.at}`,
    reflections: (r) => `reflection|${r.session}|${r.day}`,
    chapters: (c) => `chapter|${c.book}|${c.chapter}|${c.at}|${c.read}`,
    marks: (m) => `mark|${m.id}`,
    takes: (t) => `take|${t.idea}`,
    echoes: (e) => `echo|${echoId(e)}|${e.at}|${e.gone ?? ""}`,
    uses: (u) =>
      "secs" in u ? `use|${u.kind}|${u.day}` : `use|${u.kind}|${u.key}`,
    plans: (p) => `plan|${p.id}`,
  };

type Ordered = { seq?: number; at: number; id?: string };

/**
 * Which of two edits came later: the Lamport counter first, then the device's
 * clock only between equal counters, then the id, so the answer never
 * depends on which copy was read first. Negative when `a` is earlier.
 */
export function compareOrder(a: Ordered, b: Ordered): number {
  return (
    (a.seq ?? 0) - (b.seq ?? 0) ||
    a.at - b.at ||
    (a.id ?? "").localeCompare(b.id ?? "")
  );
}

/** The last to lose every tie: a stable order for otherwise equal records. */
const byJson = (a: unknown, b: unknown) => {
  const x = JSON.stringify(a);
  const y = JSON.stringify(b);
  return x < y ? -1 : x > y ? 1 : 0;
};

/** The highest `seq` in a state, or its clock if that is higher. */
function highestSeq(s: ProgressState): number {
  let max = s.clock ?? 0;
  for (const name of LIST_NAMES)
    for (const r of s[name] as Meta[]) max = Math.max(max, r.seq ?? 0);
  max = Math.max(max, s.lastViewed?.seq ?? 0, s.mode?.seq ?? 0);
  return max;
}

const genOf = (s: ProgressState) => s.reset?.gen ?? 0;

/** A record (or last view) put in generation `gen`; 0 is left out. */
function withGen<T extends { g?: number }>(r: T, gen: number): T {
  const { g: _g, ...rest } = r;
  return (gen > 0 ? { ...rest, g: gen } : rest) as T;
}

/**
 * Celebration keys keep the first time they were shown; a chapter's opening
 * (`opened:...`) keeps the latest, as markOpened writes it.
 */
const keepsLatest = (key: string) => key.startsWith("opened:");

/**
 * Two copies of a value this build doesn't know: lists are joined (one entry
 * per id, or per value when entries have no id), anything else keeps one of
 * the two the same way whichever copy came first.
 */
function mergeUnknown(x: unknown, y: unknown): unknown {
  if (JSON.stringify(x) === JSON.stringify(y)) return x;
  if (!Array.isArray(x) || !Array.isArray(y)) return byJson(x, y) >= 0 ? x : y;
  const key = (e: unknown) =>
    isObject(e) && typeof e.id === "string"
      ? `id:${e.id}`
      : `json:${JSON.stringify(e)}`;
  const out = new Map<string, unknown>();
  for (const e of [...x, ...y]) {
    const k = key(e);
    if (!out.has(k) || byJson(e, out.get(k)) > 0) out.set(k, e);
  }
  return [...out.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([, e]) => e);
}

// ---------- reading a stored or imported value ----------

/** A record that passed its schema, with the fields this build doesn't know kept. */
function keepFields<T>(raw: unknown, data: T): T {
  return isObject(raw) ? ({ ...raw, ...data } as T) : data;
}

type Parsed = { state: ProgressState; dropped: boolean; ok: boolean };

/**
 * Reads a progress value of version 1 or 2 (or a newer one, as far as it
 * goes). `strict` fails the whole value on any bad record; otherwise a bad
 * record is dropped and `dropped` says so. Unknown fields on records and
 * unknown top-level values are carried through.
 */
function readValue(v: Record<string, unknown>, strict: boolean): Parsed {
  let dropped = false;
  let ok = true;
  const list = <T>(schema: z.ZodMiniType<T>, items: unknown): T[] => {
    if (items === undefined) return [];
    if (!Array.isArray(items)) {
      dropped = true;
      ok = false;
      return [];
    }
    return items.flatMap((item) => {
      const r = schema.safeParse(item);
      if (r.success) return [keepFields(item, r.data)];
      dropped = true;
      ok = false;
      return [];
    });
  };
  const one = <T>(schema: z.ZodMiniType<T>, raw: unknown): T | null => {
    if (raw === undefined || raw === null) return null;
    const r = schema.safeParse(raw);
    if (r.success) return keepFields(raw, r.data);
    dropped = true;
    ok = false;
    return null;
  };
  const lists = Object.fromEntries(
    LIST_NAMES.map((name) => [
      name,
      list(LISTS[name] as z.ZodMiniType<unknown>, v[name]),
    ]),
  ) as unknown as Pick<ProgressState, ListName>;
  if (
    strict &&
    lists.chapters.some((c) =>
      [...Object.values(c.ways ?? {}), ...(c.cut ? [c.cut] : [])].some(
        (at) => afterStamp(at as Stamp, stampOf(c)) > 0,
      ),
    )
  )
    ok = false;
  const seen = keepValidSeen(v.seen);
  if (seen.dropped) {
    dropped = true;
    ok = false;
  }
  if (strict && !isObject(v.seen)) ok = false;
  const clock = Count.safeParse(v.clock);
  const extra = Object.fromEntries(
    Object.entries(v).filter(([k]) => !KNOWN_KEYS.has(k)),
  );
  const state: ProgressState = {
    v: PROGRESS_VERSION,
    ...lists,
    lastViewed: one(ViewRecord, v.lastViewed),
    mode: one(ModeRecord, v.mode),
    seen: seen.seen,
    ...(clock.success && clock.data > 0 && { clock: clock.data }),
    ...(isObject(v.reset) && { reset: one(ResetRecord, v.reset) }),
    ...(Object.keys(extra).length > 0 && { extra }),
  };
  return { state: normalize(state), dropped, ok };
}

/**
 * Reads the stored value. Never throws: unreadable JSON or a value that isn't
 * progress is a fresh start (`corrupt: true`); a single bad record is dropped
 * rather than losing the rest (`dropped: true`, so the store keeps a copy of
 * the raw value before writing over it); a value from a newer version is read
 * as far as this build can (`newer: true`, so the store never writes over
 * it); and anything dated more than a day after `now` is brought back to
 * `now`.
 */
export function parseStored(
  raw: string | null | undefined,
  now: number = Date.now(),
): {
  state: ProgressState;
  corrupt: boolean;
  dropped?: boolean;
  newer?: boolean;
} {
  if (!raw) return { state: EMPTY_PROGRESS, corrupt: false };
  let v: unknown;
  try {
    v = JSON.parse(raw);
  } catch {
    return { state: EMPTY_PROGRESS, corrupt: true };
  }
  if (!isObject(v) || !Number.isInteger(v.v) || (v.v as number) < 1)
    return { state: EMPTY_PROGRESS, corrupt: true };
  const { state, dropped } = readValue(v, false);
  return {
    state: clampFuture(state, now),
    corrupt: false,
    ...(dropped && { dropped }),
    ...((v.v as number) > PROGRESS_VERSION && { newer: true }),
  };
}

/** A record dated further ahead than this is a wrong clock or a forged file. */
export const MAX_AHEAD_MS = 86_400_000;

/** Every list of timestamped records in a state. */
function recordLists(
  s: ProgressState,
): Array<Array<{ at: number; day?: string }>> {
  return LIST_NAMES.map((name) => s[name]);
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

const HOUR = 3_600_000;
const utcDay = (at: number) => new Date(at).toISOString().slice(0, 10);

/**
 * True when a record's calendar day could be its time's day somewhere: from
 * UTC minus 12 hours to plus 14. A day that fits no time zone is a hand-made
 * file (finding 8 of the 2026-12-18 review).
 */
export function dayFits(day: string, at: number): boolean {
  return day >= utcDay(at - 12 * HOUR) && day <= utcDay(at + 14 * HOUR);
}

/**
 * Brings anything dated more than a day ahead back to now, so a record from a
 * wrong clock can't keep a review waiting for a day years off. Future times
 * keep their order a millisecond apart, so two answers to one question stay
 * two answers.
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
  const lists = Object.fromEntries(
    LIST_NAMES.map((name) => [name, (s[name] as Ordered[]).map(fix)]),
  ) as Pick<ProgressState, ListName>;
  return normalize({
    ...s,
    ...lists,
    lastViewed: s.lastViewed && fix(s.lastViewed),
    mode: s.mode && fix(s.mode),
    seen: Object.fromEntries(
      Object.entries(s.seen).map(([k, at]) => [k, time(at)]),
    ),
  });
}

/** The stored form: unknown values go back to the top level, as they came. */
export function serialize(state: ProgressState): string {
  const { extra, ...rest } = state;
  return JSON.stringify({ ...extra, ...rest });
}

// ---------- normalize and merge ----------

/** One record per key: `wins(r, prev)` says whether `r` replaces the one kept. */
function keepOne<T>(
  list: T[],
  key: (r: T) => string,
  wins: (r: T, prev: T) => boolean,
): T[] {
  const out = new Map<string, T>();
  for (const r of list) {
    const k = key(r);
    const prev = out.get(k);
    if (!prev || wins(r, prev)) out.set(k, r);
  }
  return [...out.values()];
}

const earlier = <T extends Ordered>(r: T, prev: T) =>
  (compareOrder(r, prev) || byJson(r, prev)) < 0;
const idOf = (r: Meta) => r.id!;

/**
 * Gives every record an id (hashed from its old key when it has none), drops
 * what a Start over left behind, keeps one record per key, and sorts by time,
 * so equal states serialize equally. The winners are set in
 * docs/plans/sync-design.md.
 */
export function normalize(s: ProgressState): ProgressState {
  const gen = genOf(s);
  const ready = <K extends ListName>(name: K): ProgressState[K] => {
    const key = naturalKey[name] as (r: ProgressState[K][number]) => string;
    return ((s[name] ?? []) as ProgressState[K])
      .filter((r) => (r.g ?? 0) >= gen)
      .map((r) => {
        // A record can't belong to a generation its copy hasn't reached.
        const own = (r.g ?? 0) > gen ? withGen(r, gen) : r;
        return own.id ? own : { ...own, id: hashId(key(own)) };
      }) as ProgressState[K];
  };
  // Events: every one kept, one copy of each.
  const reads = keepOne(ready("reads"), idOf, earlier);
  const answers = keepOne(ready("answers"), idOf, earlier);
  const milestones = keepOne(ready("milestones"), idOf, earlier);
  // A note per session and day on a device: the last edit (ties: the longer
  // text, so merging is order-independent).
  const reflections = keepOne(
    ready("reflections"),
    idOf,
    (r, p) =>
      (compareOrder(r, p) || r.text.length - p.text.length || byJson(r, p)) > 0,
  );
  // The latest mark per chapter (ties: "read" wins). A way it was finished
  // counts while it is later than the last unmark, from whichever device saw
  // it: the latest of each way and of the unmark are kept, so the merge is
  // the same in any grouping and nothing either device saw is lost.
  const chapterKey = (c: ChapterRecord) => `${c.book}|${c.chapter}`;
  const chapterWins = (c: ChapterRecord, p: ChapterRecord) =>
    (compareOrder({ ...c, id: undefined }, { ...p, id: undefined }) ||
      Number(c.read) - Number(p.read) ||
      byJson(c, p)) > 0;
  const trail = new Map<
    string,
    { ways: Partial<Record<ChapterWay, Stamp>>; cut?: Stamp }
  >();
  for (const c of ready("chapters")) {
    const t = trail.get(chapterKey(c)) ?? { ways: {} };
    // A record's history can't be later than the record itself (a forged
    // file, or a parent brought back from a wrong clock): held to its stamp.
    const self = stampOf(c);
    const held = (at: Stamp) => (afterStamp(at, self) > 0 ? self : at);
    const own =
      c.ways ??
      (c.read ? Object.fromEntries((c.how ?? []).map((w) => [w, self])) : {});
    for (const [w, at] of Object.entries(own) as [ChapterWay, Stamp][])
      t.ways[w] = laterStamp(t.ways[w], held(at));
    const cut = c.cut && held(c.cut);
    t.cut = laterStamp(t.cut, c.read ? cut : laterStamp(cut, self));
    trail.set(chapterKey(c), t);
  }
  const chapters = keepOne(ready("chapters"), chapterKey, chapterWins).map(
    (c) => {
      const { ways, cut } = trail.get(chapterKey(c))!;
      // Keys in a fixed order, so equal states serialize equally.
      const live = Object.fromEntries(
        Object.entries(ways)
          .filter(([, at]) => !cut || afterStamp(at, cut) > 0)
          .sort(([x], [y]) => (x < y ? -1 : 1)),
      ) as Partial<Record<ChapterWay, Stamp>>;
      const how = (Object.keys(live) as ChapterWay[]).sort();
      const { how: _how, ways: _ways, cut: _cut, ...rest } = c;
      return {
        ...rest,
        ...(c.read && how.length ? { how } : {}),
        ...(Object.keys(live).length ? { ways: live } : {}),
        ...(cut ? { cut } : {}),
      } as ChapterRecord;
    },
  );
  // The latest edit per mark and per echo (ties: removed wins).
  const goneFirst = <T extends Ordered & { gone?: true }>(r: T, p: T) =>
    (compareOrder({ ...r, id: undefined }, { ...p, id: undefined }) ||
      Number(!!r.gone) - Number(!!p.gone) ||
      byJson(r, p)) > 0;
  const marks = keepOne(ready("marks"), (m) => m.id, goneFirst);
  const echoes = keepOne(ready("echoes"), echoId, goneFirst);
  // The latest edit per plan. Its beginning can't be later than the edit
  // itself (a forged file), or it would outrank every plan started after it.
  const plans = keepOne(
    ready("plans").map((p) =>
      afterStamp(p.begun, stampOf(p)) > 0 ? { ...p, begun: stampOf(p) } : p,
    ),
    (p) => p.id,
    (r, p) => (compareOrder(r, p) || byJson(r, p)) > 0,
  );
  // The first take of each idea; one taken by choice outranks one the deck
  // gave, or a merge could lose the Path stamp it earned.
  const takes = keepOne(
    ready("takes"),
    (t) => t.idea,
    (t, p) => (!t.given === !p.given ? earlier(t, p) : !t.given),
  );
  // A day's time on a device: the larger count. An opening: the first.
  const uses = keepOne(
    ready("uses"),
    (u) => ("secs" in u ? `t|${u.id}` : `o|${u.kind}|${u.key}`),
    (u, p) =>
      "secs" in u && "secs" in p
        ? u.secs !== p.secs
          ? u.secs > p.secs
          : earlier(u, p)
        : earlier(u, p),
  );
  const byTime = <T extends Ordered>(a: T, b: T) =>
    a.at - b.at || compareOrder(a, b);
  const out: ProgressState = {
    ...s,
    v: PROGRESS_VERSION,
    reads: reads.sort(byTime),
    answers: answers.sort(byTime),
    milestones: milestones.sort(byTime),
    reflections: reflections.sort(byTime),
    chapters: chapters.sort(byTime),
    marks: marks.sort(byTime),
    takes: takes.sort(byTime),
    echoes: echoes.sort(byTime),
    uses: uses.sort(byTime),
    plans: plans.sort(byTime),
    lastViewed:
      s.lastViewed && (s.lastViewed.g ?? 0) >= gen ? s.lastViewed : null,
    mode: s.mode ?? null,
    seen: s.seen,
  };
  const clock = highestSeq(out);
  if (clock > 0) out.clock = clock;
  else delete out.clock;
  if (!out.reset) delete out.reset;
  if (!out.extra || Object.keys(out.extra).length === 0) delete out.extra;
  return out;
}

/** The later of two single values (last view, mode), by order. */
function laterOf<T extends Ordered>(a: T | null, b: T | null): T | null {
  if (!a || !b) return a ?? b;
  return (compareOrder(a, b) || byJson(a, b)) >= 0 ? a : b;
}

/**
 * Combines two copies of a reader's progress: the union of their records by
 * id, each kind's winner picked as `normalize` says, the later "last viewed"
 * and mode, the earlier time each celebration was seen, and the higher clock.
 * The higher reset generation wins, and what the other copy made before it is
 * dropped. Values a newer build wrote are kept. Merging is order-independent,
 * merging a copy with itself changes nothing, and three copies merge to the
 * same state in any grouping.
 */
export function mergeProgress(
  a: ProgressState,
  b: ProgressState,
): ProgressState {
  const gen = Math.max(genOf(a), genOf(b));
  const reset =
    genOf(a) !== genOf(b)
      ? genOf(a) > genOf(b)
        ? a.reset
        : b.reset
      : a.reset && b.reset && b.reset.id > a.reset.id
        ? b.reset
        : (a.reset ?? b.reset);
  // Celebrations and the last view belong to a generation: an older copy's
  // don't come back after a Start over.
  const current = [a, b].filter((s) => genOf(s) === gen);
  const seen: Record<string, number> = {};
  for (const s of current)
    for (const [k, at] of Object.entries(s.seen))
      seen[k] = !Object.hasOwn(seen, k)
        ? at
        : keepsLatest(k)
          ? Math.max(seen[k], at)
          : Math.min(seen[k], at);
  const lastViewed = current
    .map((s) => s.lastViewed)
    .reduce((x, y) => laterOf(x, y), null as ViewRecord | null);
  const extra: Record<string, unknown> = {};
  for (const [k, val] of [
    ...Object.entries(a.extra ?? {}),
    ...Object.entries(b.extra ?? {}),
  ])
    extra[k] = Object.hasOwn(extra, k) ? mergeUnknown(extra[k], val) : val;
  const lists = Object.fromEntries(
    LIST_NAMES.map((name) => [
      name,
      [...((a[name] ?? []) as Meta[]), ...((b[name] ?? []) as Meta[])],
    ]),
  ) as Pick<ProgressState, ListName>;
  return normalize({
    v: PROGRESS_VERSION,
    ...lists,
    lastViewed,
    mode: laterOf(a.mode ?? null, b.mode ?? null),
    seen,
    clock: Math.max(a.clock ?? 0, b.clock ?? 0),
    ...(reset && { reset }),
    ...(Object.keys(extra).length > 0 && { extra }),
  });
}

/**
 * Combine on import, which the reader chose: everything from both copies is
 * kept, whatever either had started over from. Both are lifted to the higher
 * generation first, so `mergeProgress` drops nothing. (A sync uses
 * `mergeProgress` itself, so a Start over stays done.)
 */
export function combinedWith(
  here: ProgressState,
  incoming: ProgressState,
): ProgressState {
  const gen = Math.max(genOf(here), genOf(incoming));
  const lift = (s: ProgressState): ProgressState => {
    if (genOf(s) === gen) return s;
    const lists = Object.fromEntries(
      LIST_NAMES.map((name) => [
        name,
        (s[name] as Meta[]).map((r) => withGen(r, gen)),
      ]),
    ) as Pick<ProgressState, ListName>;
    return {
      ...s,
      ...lists,
      lastViewed: s.lastViewed && withGen(s.lastViewed, gen),
      reset: genOf(here) >= genOf(incoming) ? here.reset : incoming.reset,
    };
  };
  return mergeProgress(lift(here), lift(incoming));
}

/**
 * The state after Replace: the incoming copy, made in a new generation above
 * both, so a later merge with anything this browser or the file held before
 * can't bring it back.
 */
export function replacedBy(
  here: ProgressState,
  incoming: ProgressState,
  now: number,
): ProgressState {
  const gen = Math.max(genOf(here), genOf(incoming)) + 1;
  const lists = Object.fromEntries(
    LIST_NAMES.map((name) => [
      name,
      (incoming[name] as Meta[]).map((r) => ({ ...r, g: gen })),
    ]),
  ) as Pick<ProgressState, ListName>;
  return normalize({
    ...incoming,
    ...lists,
    lastViewed: incoming.lastViewed && { ...incoming.lastViewed, g: gen },
    clock: Math.max(here.clock ?? 0, incoming.clock ?? 0),
    reset: { gen, id: newId(), at: now },
  });
}

/**
 * Start over: every record, celebration and last view gone, in a new
 * generation, so no merge brings them back. The mode and the clock stay, and
 * so do values a newer build wrote.
 */
export function startedOver(here: ProgressState, now: number): ProgressState {
  return normalize({
    ...EMPTY_PROGRESS,
    mode: here.mode,
    clock: here.clock,
    reset: { gen: genOf(here) + 1, id: newId(), at: now },
    ...(here.extra && { extra: here.extra }),
  });
}

// ---------- export and import ----------

/** The file a reader downloads: the state wrapped with what it is and when it was made. */
export function toExportFile(state: ProgressState, now: number): string {
  return JSON.stringify(
    {
      kind: EXPORT_KIND,
      exportedAt: new Date(now).toISOString(),
      progress: JSON.parse(serialize(state)),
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
 * file must be a valid Myrtle progress file (version 1 or 2), or nothing is
 * imported. The error is plain English for the reader.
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
  const p = v.progress;
  if (p.v !== 1 && p.v !== PROGRESS_VERSION)
    return {
      ok: false,
      error: "This progress file is from a version of Myrtle we can't read.",
    };
  if (
    LIST_NAMES.some((k) => Array.isArray(p[k]) && p[k].length > MAX_RECORDS) ||
    (isObject(p.seen) && Object.keys(p.seen).length > MAX_RECORDS)
  )
    return { ok: false, error: "This file has too many records." };
  const damaged = {
    ok: false as const,
    error:
      "Some of the records in this file are damaged, so it wasn't imported.",
  };
  if (
    !Array.isArray(p.reads) ||
    !Array.isArray(p.answers) ||
    !("lastViewed" in p)
  )
    return damaged;
  const { state, ok } = readValue(p, true);
  if (!ok) return damaged;
  if (hasFuture(state, now))
    return {
      ok: false,
      error:
        "Some records in this file are dated in the future, so it wasn't imported. Check the date and time on the device that saved it.",
    };
  if (
    recordLists(state).some((l) =>
      l.some((r) => r.day !== undefined && !dayFits(r.day, r.at)),
    )
  )
    return damaged;
  return {
    ok: true,
    state,
    exportedAt: typeof v.exportedAt === "string" ? v.exportedAt : null,
    counts: { reads: state.reads.length, answers: state.answers.length },
  };
}
