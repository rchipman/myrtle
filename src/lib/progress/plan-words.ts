/**
 * Reading plans as a reader sees them (reading-plans-page): the starts the
 * panel offers, how long each may take, and a day's reading in words. What a
 * plan holds and which day holds what are ./plans.ts's. Pure.
 */
import { BOOKS, bookSlug } from "@/lib/bible/books";
import { bibleHref } from "@/lib/bible/bible-href";
import { dayMonth } from "@/lib/group-plan";
import { ideaHref } from "@/lib/idea-href";
import { addDays, daysBetween, type Day } from "./dates";
import type { PlanRecord, ProgressState } from "./model";
import type { PathInfo } from "./path";
import {
  moveEnd,
  planDone,
  daysAway,
  leftFrom,
  planPace,
  planParts,
  planStatus,
  spreadLeft,
  type PlanCatalog,
  type PlanDay,
  type PlanDone,
  type PlanPart,
} from "./plans";

// ---------- the starts ----------

export const PLAN_STARTS = ["bible", "paths", "nt", "ideas", "own"] as const;
export type PlanStart = (typeof PLAN_STARTS)[number];

export const START_TITLE: Record<PlanStart, string> = {
  bible: "The whole Bible",
  paths: "A path a week",
  nt: "The New Testament",
  ideas: "Every key idea",
  own: "Choose your own",
};

/** What a start reads, as PlanRecord names it ("own" is the reader's to say). */
export function startWhat(
  start: Exclude<PlanStart, "own">,
  paths: readonly PathInfo[],
): string[] {
  if (start === "bible") return ["bible"];
  if (start === "nt") return ["testament:nt"];
  if (start === "ideas") return ["ideas"];
  return paths.map((p) => `path:${p.id}`);
}

export type PlanLength = { days: number; label: string };

const many = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
const months = (n: number): PlanLength => ({
  days: n * 30,
  label: many(n, "month"),
});
const years = (n: number): PlanLength => ({
  days: n * 365,
  label: many(n, "year"),
});
const weeks = (n: number): PlanLength => ({
  days: n * 7,
  label: many(n, "week"),
});

export const minutesIn = (parts: readonly PlanPart[]) =>
  parts.reduce((n, p) => n + p.minutes, 0);

/** Minutes a day, whole and never none. */
export const perDay = (parts: readonly PlanPart[], days: number) =>
  Math.max(1, Math.round(minutesIn(parts) / days));

/** Too much for most days: the setup says so, once, and offers longer. */
export const HEAVY_MINUTES = 25;

/** Up to three lengths to choose from, shortest first. */
export function planLengths(
  start: PlanStart,
  parts: readonly PlanPart[],
  paths: readonly PathInfo[],
): PlanLength[] {
  if (start === "bible") return [years(1), years(2), years(3)];
  if (start === "nt" || start === "ideas")
    return [months(1), months(2), months(3)];
  if (start === "paths") {
    const n = Math.max(1, paths.length);
    return [weeks(n), weeks(2 * n), weeks(3 * n)];
  }
  // Their own: lengths that ask half an hour a day at most, with something
  // to read on most of the days.
  const ladder = [
    { days: 1, label: "1 day" },
    { days: 2, label: "2 days" },
    { days: 4, label: "4 days" },
    weeks(1),
    weeks(2),
    months(1),
    months(2),
    months(3),
    months(6),
    years(1),
    years(2),
    years(3),
  ];
  const fits = ladder.filter(
    (l) => l.days <= parts.length && minutesIn(parts) / l.days <= 30,
  );
  if (fits.length > 0) return fits.slice(0, 3);
  // A few long parts: one a day.
  const n = Math.max(1, parts.length);
  return [{ days: n, label: many(n, "day") }];
}

/** The length first chosen: the start's own, or the first that is an easy day. */
export function firstLength(
  start: PlanStart,
  parts: readonly PlanPart[],
  lengths: readonly PlanLength[],
): PlanLength {
  if (start !== "own") return lengths[0];
  return (
    lengths.find((l) => perDay(parts, l.days) <= 15) ??
    lengths[lengths.length - 1]
  );
}

// ---------- days ----------

/** "26 January", with the year when it is most of a year off. */
export function dayWords(day: Day, today: Day): string {
  const words = dayMonth(new Date(`${day}T00:00:00Z`));
  return Math.abs(daysBetween(today, day)) >= 330
    ? `${words} ${day.slice(0, 4)}`
    : words;
}

/** The latest day a plan may be set to start. */
export const lastStart = (today: Day) => addDays(today, 365);

/** A day typed as the start, if it is one from today to a year ahead. */
export const goodStart = (raw: string, today: Day): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(raw) && raw >= today && raw <= lastStart(today);

// ---------- what is read, in words ----------

const BOOK = new Map(BOOKS.map((b) => [bookSlug(b), b]));
const bookName = (id: string) => BOOK.get(id)?.name ?? id;

/** "Matthew 10", "Psalm 3", "Jude". */
function chapterName(book: string, chapter: number): string {
  const b = BOOK.get(book);
  if (!b) return `${book} ${chapter}`;
  return b.chapters === 1
    ? b.name
    : `${b.osis === "Ps" ? "Psalm" : b.name} ${chapter}`;
}

const listed = (xs: string[]) =>
  xs.length < 2
    ? xs.join("")
    : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;

/** 10, 11, 12, 14 → "10 to 12 and 14". */
function runs(ns: readonly number[]): string {
  const out: number[][] = [];
  for (const n of ns) {
    const last = out[out.length - 1];
    if (last && last[last.length - 1] === n - 1) last.push(n);
    else out.push([n]);
  }
  return listed(
    out.flatMap((r) =>
      r.length > 2 ? [`${r[0]} to ${r[r.length - 1]}`] : r.map(String),
    ),
  );
}

/** Neighbours with the same `by`, together. */
function groups<T>(xs: readonly T[], by: (x: T) => string): T[][] {
  const out: T[][] = [];
  for (const x of xs) {
    const last = out[out.length - 1];
    if (last && by(last[0]) === by(x)) last.push(x);
    else out.push([x]);
  }
  return out;
}

export type PlanNames = {
  paths: readonly PathInfo[];
  /** Key-idea titles by id. */
  ideas?: Record<string, string>;
};

type Of<K extends PlanPart["kind"]> = Extract<PlanPart, { kind: K }>;

const pathName = (id: string, names: PlanNames) =>
  (names.paths.find((p) => p.id === id)?.title ?? id).split(":")[0];

const stepOf = (p: Of<"stop">, names: PlanNames) =>
  (names.paths
    .find((x) => x.id === p.path)
    ?.sessions.findIndex((s) => s.id === p.stop) ?? 0) + 1;

/** Whether `b` is the very next chapter of the Bible after `a`. */
function followsOn(a: Of<"chapter">, b: Of<"chapter">): boolean {
  if (a.book === b.book) return b.chapter === a.chapter + 1;
  const book = BOOK.get(a.book);
  return (
    !!book &&
    a.chapter === book.chapters &&
    b.chapter === 1 &&
    BOOKS[BOOKS.indexOf(book) + 1] === BOOK.get(b.book)
  );
}

function chaptersLabel(parts: Of<"chapter">[]): string {
  const books = groups(parts, (p) => p.book);
  if (books.length > 1) {
    // named end to end only when nothing between is left out
    if (!parts.every((p, i) => i === 0 || followsOn(parts[i - 1], p)))
      return listed(books.map(chaptersLabel));
    const last = parts[parts.length - 1];
    return `${chapterName(parts[0].book, parts[0].chapter)} to ${chapterName(last.book, last.chapter)}`;
  }
  const { book } = parts[0];
  if (parts.length === 1 || BOOK.get(book)?.chapters === 1)
    return chapterName(book, parts[0].chapter);
  return `${bookName(book)} ${runs(parts.map((p) => p.chapter))}`;
}

function ideasLabel(parts: Of<"idea">[], names: PlanNames): string {
  const first = parts[0];
  if (parts.length === 1)
    return names.ideas?.[first.idea] ?? `A key idea in ${bookName(first.book)}`;
  const last = parts[parts.length - 1];
  return first.book === last.book
    ? `${parts.length} key ideas in ${bookName(first.book)}`
    : `${parts.length} key ideas, ${bookName(first.book)} to ${bookName(last.book)}`;
}

function stopsLabel(parts: Of<"stop">[], names: PlanNames): string {
  return listed(
    groups(parts, (p) => p.path).map((some) => {
      const steps = some.map((p) => stepOf(p, names));
      return `${pathName(some[0].path, names)}, step${steps.length > 1 ? "s" : ""} ${runs(steps)}`;
    }),
  );
}

/** A day's reading: "Matthew 10 to 12", "25 key ideas in Genesis", "Abraham, step 2". */
export function partsLabel(
  parts: readonly PlanPart[],
  names: PlanNames,
): string {
  return listed(
    groups(parts, (p) => p.kind).map((some) =>
      some[0].kind === "chapter"
        ? chaptersLabel(some as Of<"chapter">[])
        : some[0].kind === "idea"
          ? ideasLabel(some as Of<"idea">[], names)
          : stopsLabel(some as Of<"stop">[], names),
    ),
  );
}

/** What is read of today's, when some is: "Chapter 10 is read." */
export function readLabel(
  read: readonly PlanPart[],
  of: number,
  names: PlanNames,
): string {
  const be = read.length === 1 ? "is" : "are";
  const [first] = read;
  if (first.kind === "chapter") {
    const chapters = read as Of<"chapter">[];
    const one = chapters.every((p) => p.book === first.book);
    if (one && BOOK.get(first.book)?.chapters !== 1)
      return `Chapter${read.length > 1 ? "s" : ""} ${runs(chapters.map((p) => p.chapter))} ${be} read.`;
    return `${chaptersLabel(chapters)} ${be} read.`;
  }
  if (first.kind === "idea")
    return of === 1
      ? "It is read."
      : `${read.length} of ${of} key ideas ${be} read.`;
  return `${stopsLabel(read as Of<"stop">[], names)} ${be} done.`;
}

/** The button that opens a part: what it says, and where it goes. */
export function openPart(
  part: PlanPart,
  names: PlanNames,
): { label: string; href: string } {
  if (part.kind === "chapter") {
    const b = BOOK.get(part.book);
    return {
      label: `Read ${chapterName(part.book, part.chapter)}`,
      href: bibleHref(b?.osis ?? part.book, part.chapter),
    };
  }
  if (part.kind === "idea")
    return {
      label: "Read the next idea",
      href: ideaHref(part.book, part.idea),
    };
  return {
    label: `Go to step ${stepOf(part, names)}`,
    href: `/path/${part.stop}`,
  };
}

const UNIT = { chapter: "chapter", idea: "key idea", stop: "step" } as const;

/** "10 of 260 chapters". */
function countOf(done: number, parts: readonly PlanPart[]): string {
  const kind = parts[0]?.kind;
  const mixed = parts.some((p) => p.kind !== kind);
  return `${done} of ${many(parts.length, mixed || !kind ? "part" : UNIT[kind])}`;
}

/** What is said of a part once it is over: a step is done, the rest are read. */
const verb = (parts: readonly PlanPart[]) =>
  parts[0]?.kind === "stop" ? "done" : "read";

/** "10 of 260 chapters read". */
export const countLabel = (done: number, parts: readonly PlanPart[]): string =>
  `${countOf(done, parts)} ${verb(parts)}`;

/** Longer than this, what is read is counted, not named. */
const NAMED_MAX = 60;

/** What a reader has read of a plan: "You have read Matthew 1 to 12." Nothing when none. */
export function soFarLabel(
  read: readonly PlanPart[],
  all: readonly PlanPart[],
  names: PlanNames,
): string {
  if (read.length === 0) return "";
  const named =
    read.length === all.length || read.some((p) => p.kind === "idea")
      ? null
      : partsLabel(read, names);
  return `You have ${verb(all)} ${named && named.length <= NAMED_MAX ? named : countOf(read.length, all)}.`;
}

/** The part to read next, as a sentence's subject: "Matthew 13", "Step 3 of Abraham". */
export function nextName(part: PlanPart, names: PlanNames): string {
  if (part.kind === "chapter") return chapterName(part.book, part.chapter);
  if (part.kind === "idea") return `A key idea in ${bookName(part.book)}`;
  return `Step ${stepOf(part, names)} of ${pathName(part.path, names)}`;
}

/** What a plan reads, named inside a sentence: "the New Testament", "Ruth". */
export function planName(what: readonly string[], names: PlanNames): string {
  if (what.length > 1)
    return what.every((w) => w.startsWith("path:"))
      ? many(what.length, "path")
      : "your plan";
  const [kind, id] = what[0].split(":");
  if (kind === "bible") return "the whole Bible";
  if (kind === "ideas") return "every key idea";
  if (kind === "testament")
    return `the ${id === "ot" ? "Old" : "New"} Testament`;
  if (kind === "book") return bookName(id);
  return kind === "path" ? pathName(id, names) : "your plan";
}

// ---------- welcome back ----------

/** One way to catch up: what to give changePlan, and what it comes to. */
export type CatchUp = {
  change: { from?: Day; end?: Day; shape?: undefined };
  end: Day;
  /** Days from today to its end, today's included. */
  days: number;
  /** About how many minutes a day from now on. */
  each: number;
};

export type WelcomeBack = {
  /** The minutes a day until now. */
  pace: number;
  /** Keep the end date; null once it is past. */
  spread: CatchUp | null;
  /** Keep the pace. */
  move: CatchUp;
};

/** Whole days away before the panel says Welcome back; one is spread out quietly. */
const AWAY_DAYS = 2;

/** The two ways on after days away, or null when there is nothing to choose. */
function welcomeBack(
  plan: PlanRecord,
  all: PlanPart[],
  done: PlanDone,
  today: Day,
): WelcomeBack | null {
  if (daysAway(plan, done, today) < AWAY_DAYS) return null;
  const left = leftFrom(all, done, today);
  const way = (change: CatchUp["change"], end: Day): CatchUp => {
    const days = daysBetween(today, end) + 1;
    return { change, end, days, each: perDay(left, days) };
  };
  const spread = spreadLeft(plan, today);
  const move = moveEnd(plan, all, done, today);
  // Reading again without choosing is spread out quietly.
  if (left.some((p) => done.has(p.key))) return null;
  // The same end either way (what was missed is small): nothing to ask.
  if (!move || (spread && move.end <= plan.end)) return null;
  return {
    pace: Math.max(1, Math.round(planPace(plan, all, done))),
    spread: spread && way(spread, plan.end),
    move: way(move, move.end),
  };
}

const SMALL = ["no", "one", "two", "three", "four", "five", "six"];

/** "Spread what is left to 25 February. About 16 minutes a day, one more than before." */
export function spreadLabel(way: CatchUp, pace: number, today: Day): string {
  const minutes = many(way.each, "minute");
  if (way.days === 1) return `Read what is left today, about ${minutes}.`;
  const more = way.each - pace;
  return `Spread what is left to ${dayWords(way.end, today)}. ${
    more > 0
      ? `About ${minutes} a day, ${SMALL[more] ?? more} more than before.`
      : `Still about ${minutes} a day.`
  }`;
}

/** "Finish on 1 March instead. Still about 15 minutes a day." */
export function moveLabel(
  { spread, move, pace }: WelcomeBack,
  today: Day,
): string {
  const minutes = many(move.each, "minute");
  if (move.days === 1) return `Finish today, about ${minutes}.`;
  return `Finish on ${dayWords(move.end, today)}${spread ? " instead" : ""}. ${move.each === pace ? "Still about" : "About"} ${minutes} a day.`;
}

// ---------- today ----------

export type PlanToday = {
  /** "before" its first day, a day to "read", a day already "done", a day of
   * "rest", "back" after days away, "paused", or all "finished". */
  state: "before" | "read" | "done" | "rest" | "back" | "paused" | "finished";
  /** The ways on, when it is "back". */
  back: WelcomeBack | null;
  /** Its last day, as things stand today. */
  end: Day;
  /** The day each part read was read. */
  done: PlanDone;
  /** What wasn't read before today, in the plan's order. */
  left: PlanPart[];
  /** Today's number in the plan, from 1, and how many days it has. */
  day: number;
  days: number;
  /** What the panel's heading names: today's reading, or the next there is. */
  parts: PlanPart[];
  /** Of those, the ones read. */
  read: PlanPart[];
  minutesToGo: number;
  /** The next part to open, today's or a later day's. */
  next: PlanPart | null;
  /** The next day after today with something still to read. */
  later: PlanDay | null;
  /** Each day from today on with something still to read, and what it is. */
  ahead: PlanDay[];
  doneCount: number;
  all: PlanPart[];
  /**
   * Everything the plan names is in this build's content. When not (a path
   * from a newer build), reading all that is known is not the plan's end.
   */
  whole: boolean;
};

/**
 * Where a plan stands today. Days missed are never a debt: after a day away,
 * or one half read, what is left is shared out again over the days that remain
 * or, past the end, from today at the plan's own pace, so today's reading
 * always follows on from the last. After longer the reader says which (`back`).
 * Null when the content holds nothing the plan names.
 */
export function planToday(
  plan: PlanRecord,
  progress: ProgressState,
  today: Day,
  catalog: PlanCatalog,
): PlanToday | null {
  const all = planParts(plan.what, catalog);
  if (all.length === 0) return null;
  const done = planDone(plan, all, progress, catalog);
  let now = plan;
  let at = planStatus(now, all, done, today);
  let back: WelcomeBack | null = null;
  // Asked of what was read before today, so today's reading stays the same
  // while it is read: catching up on it must not bring on tomorrow's.
  const before = new Map([...done].filter(([, day]) => day < today));
  const missed = planStatus(plan, all, before, today).behind.length > 0;
  if (!at.finished && !plan.paused && missed) {
    back = welcomeBack(plan, all, done, today);
    const change = spreadLeft(plan, today) ?? moveEnd(plan, all, done, today);
    if (change) {
      now = { ...plan, ...change };
      at = planStatus(now, all, done, today);
    }
  }
  const left = (parts: readonly PlanPart[]) =>
    parts.filter((p) => !done.has(p.key));
  const ahead = at.days
    .filter((d) => d.day >= today)
    .map((d) => ({ day: d.day, parts: left(d.parts) }))
    .filter((d) => d.parts.length > 0);
  const later = ahead.find((d) => d.day > today) ?? null;
  const parts = at.today?.parts ?? [];
  const toGo = left(parts);
  const state: PlanToday["state"] = at.finished
    ? "finished"
    : plan.paused
      ? "paused"
      : back
        ? "back"
        : today < plan.start
          ? "before"
          : parts.length === 0
            ? "rest"
            : toGo.length === 0
              ? "done"
              : "read";
  // The days it was paused are not the plan's.
  const rested = plan.rested ?? 0;
  return {
    state,
    back,
    end: now.end,
    done,
    left: leftFrom(all, done, today),
    day: Math.max(1, daysBetween(plan.start, today) + 1 - rested),
    days: Math.max(1, daysBetween(now.start, now.end) + 1 - rested),
    parts: state === "read" || state === "done" ? parts : (later?.parts ?? []),
    read: parts.filter((p) => done.has(p.key)),
    minutesToGo: Math.max(1, Math.round(minutesIn(toGo))),
    next: at.next,
    later,
    ahead,
    doneCount: all.length - at.left,
    all,
    whole: plan.what.every((w) => planParts([w], catalog).length > 0),
  };
}

/** "Tomorrow, Matthew 13 to 15", or by its date; a colon when the reading has its own comma. */
export function laterLabel(
  later: PlanDay,
  today: Day,
  names: PlanNames,
): string {
  const reading = partsLabel(later.parts, names);
  const when =
    daysBetween(today, later.day) === 1
      ? "Tomorrow"
      : dayWords(later.day, today);
  return `${when}${reading.includes(",") ? ":" : ","} ${reading}`;
}
