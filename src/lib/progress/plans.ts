/**
 * Reading plans, the workings (reading-plans-engine). A plan record says what
 * to read and between which days (PlanRecord, ./model.ts); everything else is
 * worked out here from it, the content's sizes and the reader's records:
 *
 *  - What it holds is a list of parts in reading order, each a whole chapter,
 *    key idea or Path stop. A part is never split and never comes twice.
 *  - The parts are shared out over the days so each day's minutes come as near
 *    even as whole parts allow.
 *  - A part is done when the reader's own records say it was read on or after
 *    the plan's first day. Nothing about a plan is ticked by hand or stored,
 *    so reading ahead counts by itself, on any device.
 *  - Behind is never a debt: what is left is spread over the days that remain
 *    (spreadLeft), or the end moves and the pace stays (moveEnd).
 *
 * Pure. The sizes come from lib/content/plan-catalog.ts.
 */
import { lentSpans } from "@/lib/group-plan";
import { addDays, daysBetween, localDay, type Day } from "./dates";
import {
  EMPTY_PROGRESS,
  PLAN_MAX_DAYS,
  type PlanRecord,
  type ProgressState,
  bookSide,
  compareOrder,
  sessionSide,
} from "./model";
import {
  asCatalog,
  pathProgress,
  stopFinishedKey,
  type PathInfo,
} from "./path";
import { collectedCards } from "./rules";

/** Words read in a minute: one pace for everything a plan holds. */
export const WORDS_A_MINUTE = 200;

/** One thing to read whole. `key` names it once across every kind. */
export type PlanPart = { key: string; minutes: number } & (
  | { kind: "chapter"; book: string; chapter: number }
  | { kind: "idea"; book: string; idea: string }
  | { kind: "stop"; path: string; stop: string }
);

/** Everything a plan can hold, in reading order, with its minutes. */
export type PlanCatalog = {
  /** The Bible's books; `chapters[0]` is chapter 1's minutes. */
  books: Array<{ id: string; testament: "OT" | "NT"; chapters: number[] }>;
  ideas: Array<{ id: string; book: string; minutes: number }>;
  paths: PathInfo[];
};

/** The parts of a plan's `what`, in order, each once. A name that isn't in the content adds none. */
export function planParts(
  what: readonly string[],
  catalog: PlanCatalog,
): PlanPart[] {
  const chapters = (books: PlanCatalog["books"]): PlanPart[] =>
    books.flatMap((b) =>
      b.chapters.map((minutes, i) => ({
        key: `chapter:${b.id}:${i + 1}`,
        kind: "chapter" as const,
        book: b.id,
        chapter: i + 1,
        minutes,
      })),
    );
  const of = (name: string): PlanPart[] => {
    const [kind, id] = name.split(":");
    // The whole Bible and every idea take no id: with one, it is a name from
    // a newer build.
    switch (id === undefined ? name : `${kind}:`) {
      case "bible":
        return chapters(catalog.books);
      case "testament:":
        return chapters(
          catalog.books.filter((b) => b.testament.toLowerCase() === id),
        );
      case "book:":
        return chapters(catalog.books.filter((b) => b.id === id));
      case "ideas":
        return catalog.ideas.map((i) => ({
          key: `idea:${i.book}:${i.id}`,
          kind: "idea",
          book: i.book,
          idea: i.id,
          minutes: i.minutes,
        }));
      case "path:":
        // The road only: a side stop is never required (./path.ts).
        return catalog.paths
          .filter((p) => p.id === id)
          .flatMap((p) =>
            p.sessions.map((s) => ({
              key: `stop:${p.id}:${s.id}`,
              kind: "stop",
              path: p.id,
              stop: s.id,
              minutes: s.minutes,
            })),
          );
      default:
        return [];
    }
  };
  const once = new Map(what.flatMap(of).map((p) => [p.key, p]));
  return [...once.values()];
}

const minutesOf = (parts: ReadonlyArray<{ minutes: number }>) =>
  parts.reduce((n, p) => n + p.minutes, 0);

/**
 * Shares parts out over `days` days, in order. With a part or more for each
 * day, every day gets some, and each ends at the part nearest to its even
 * share of the minutes, so no day is off by more than a part. With fewer
 * parts than days, each has a day of its own, spaced by the minutes before it.
 */
export function splitEvenly<P extends { minutes: number }>(
  parts: readonly P[],
  days: number,
): P[][] {
  const n = parts.length;
  const out: P[][] = Array.from({ length: days }, () => []);
  if (n === 0 || days === 0) return out;
  // before[i]: the minutes ahead of part i
  const before = [0];
  for (const p of parts) before.push(before[before.length - 1] + p.minutes);
  const total = before[n];
  if (n < days) {
    let last = -1;
    parts.forEach((p, i) => {
      const even = Math.floor(
        ((total ? before[i] / total : i / n) || 0) * days,
      );
      last = Math.min(Math.max(even, last + 1), days - (n - i));
      out[last].push(p);
    });
    return out;
  }
  let from = 0;
  for (let d = 0; d < days; d++) {
    const goal = (total * (d + 1)) / days;
    // At least one part today, and one left for every day after.
    const most = n - (days - 1 - d);
    let to = d === days - 1 ? n : from + 1;
    while (
      to < most &&
      Math.abs(before[to + 1] - goal) <= Math.abs(before[to] - goal)
    )
      to++;
    out[d] = parts.slice(from, to);
    from = to;
  }
  return out;
}

/** The last day of a plan read at about `minutes` a day from `start`. */
export function endFor(
  parts: readonly PlanPart[],
  start: Day,
  minutes: number,
): Day {
  const days = Math.ceil(minutesOf(parts) / minutes - 1e-9);
  return addDays(start, Math.min(Math.max(days, 1), PLAN_MAX_DAYS) - 1);
}

/** Each part read since the plan's first day, and the day it was. */
export type PlanDone = ReadonlyMap<string, Day>;

/**
 * What the reader has done of a plan since its first day, from their records:
 * a chapter still marked read, a key idea read on its book's own page, a stop
 * stamped, or read again whole once it had its stamp. The three kinds are kept
 * apart as everywhere else (bookSide, sessionSide).
 */
export function planDone(
  plan: Pick<PlanRecord, "start">,
  parts: readonly PlanPart[],
  state: ProgressState,
  catalog: Pick<PlanCatalog, "paths">,
): PlanDone {
  const { start } = plan;
  /** The first day on or after the start for each key. */
  const first = (rows: Array<[string, Day]>) => {
    const out = new Map<string, Day>();
    for (const [key, day] of rows)
      if (day >= start && !(out.get(key)! <= day)) out.set(key, day);
    return out;
  };
  const chapters = first(
    state.chapters
      .filter((c) => c.read)
      .map((c) => [`chapter:${c.book}:${c.chapter}`, c.day]),
  );
  const ideas = first(
    bookSide(state).reads.map((r) => [`idea:${r.book}:${r.idea}`, r.day]),
  );
  const stops = stopsDone(parts, state, catalog.paths, start, first);
  const done = new Map<string, Day>();
  for (const { key } of parts) {
    const day = chapters.get(key) ?? ideas.get(key) ?? stops.get(key);
    if (day) done.set(key, day);
  }
  return done;
}

function stopsDone(
  parts: readonly PlanPart[],
  state: ProgressState,
  paths: readonly PathInfo[],
  start: Day,
  first: (rows: Array<[string, Day]>) => Map<string, Day>,
): Map<string, Day> {
  const out = new Map<string, Day>();
  const wanted = new Set(
    parts.flatMap((p) => (p.kind === "stop" ? p.path : [])),
  );
  if (wanted.size === 0) return out;
  const side = sessionSide(state);
  const read = first(side.reads.map((r) => [r.idea, r.day]));
  const answers = side.answers.filter((a) => a.day >= start);
  for (const path of paths) {
    if (!wanted.has(path.id)) continue;
    const progress = pathProgress(state, path);
    // Cards won again since the start, by the rule that wins them at first.
    const won = new Map(
      collectedCards(
        { ...EMPTY_PROGRESS, answers },
        asCatalog(path, path.sessions),
      ).map((c) => [c.idea, answers.find((a) => a.at === c.at)?.day]),
    );
    path.sessions.forEach((s, i) => {
      if (!progress.sessions[i].complete) return;
      const key = stopFinishedKey(path.id, s.id);
      const stamped = Object.hasOwn(state.seen, key)
        ? stampDay(state.seen[key], s.id, side)
        : "";
      if (stamped >= start) {
        out.set(key, stamped);
        return;
      }
      // Stamped before the plan, or by its cards: done on the day its last
      // idea was read since, or won by its questions (pathProgress).
      const days = s.ideas.map((idea) => {
        const wonOn = won.get(idea);
        const readOn = read.get(idea);
        return readOn && wonOn
          ? readOn < wonOn
            ? readOn
            : wonOn
          : (readOn ?? wonOn);
      });
      if (days.length && days.every((d) => !!d)) out.set(key, latest(days));
    });
  }
  return out;
}

/**
 * The reader's day for a stop's stamp, which keeps only its time. Read back in
 * another time zone that time can fall on another day, so it takes the day of
 * the stop's last read or answer in the hour before, the same on every device.
 */
function stampDay(at: number, stop: string, side: ProgressState): Day {
  let near: { at: number; day: Day } | null = null;
  for (const r of [...side.reads, ...side.answers])
    if (r.session === stop && r.at <= at && r.at > (near?.at ?? at - 3_600_000))
      near = r;
  return near?.day ?? localDay(at);
}

const latest = (days: Array<Day | null | undefined>): Day =>
  days.reduce<Day>((a, b) => (b && b > a ? b : a), "");

/** One day of a plan and its parts (none on a day of rest). */
export type PlanDay = { day: Day; parts: PlanPart[] };

type Span = { from: Day; to: Day; parts: PlanPart[] };

/** The plan's runs of days, each shared out evenly within itself. */
function spansOf(plan: PlanRecord, parts: readonly PlanPart[]): Span[] {
  if (plan.shape !== "lent")
    return [{ from: plan.start, to: plan.end, parts: [...parts] }];
  const weeks = lentSpans(Number(plan.start.slice(0, 4)));
  const week = new Map(weeks.flatMap((w, i) => w.stops.map((s) => [s, i])));
  // Something the weeks don't name goes with the part before it.
  let at = 0;
  const held: PlanPart[][] = weeks.map(() => []);
  for (const p of parts) {
    if (p.kind === "stop") at = week.get(p.stop) ?? at;
    held[at].push(p);
  }
  return weeks.map((w, i) => ({ from: w.from, to: w.to, parts: held[i] }));
}

/**
 * Every day of a plan, first to last, with its parts: each part on one day,
 * in order. After a catch-up (`from`), the days before it show what was read
 * on them, and what was left then is spread from it on; a run of days already
 * past hands what it still held to the next.
 *
 * Only a chapter's latest mark is kept, so one read again after a catch-up
 * counts as left then: it joins the spread, done, and moves the rest later by
 * at most itself.
 */
export function planDays(
  plan: PlanRecord,
  parts: readonly PlanPart[],
  done: PlanDone,
): PlanDay[] {
  const from = plan.from ?? plan.start;
  const doneBefore = (p: PlanPart) =>
    !!plan.from && (done.get(p.key) ?? plan.from) < plan.from;
  const days = Array.from(
    { length: daysBetween(plan.start, plan.end) + 1 },
    (_, i): PlanDay => ({ day: addDays(plan.start, i), parts: [] }),
  );
  const on = (day: Day) => days[daysBetween(plan.start, day)];
  for (const p of parts) if (doneBefore(p)) on(done.get(p.key)!).parts.push(p);
  let waiting: PlanPart[] = [];
  for (const span of spansOf(plan, parts)) {
    waiting.push(...span.parts.filter((p) => !doneBefore(p)));
    const first = span.from > from ? span.from : from;
    const last = span.to < plan.end ? span.to : plan.end;
    if (last < first) continue;
    splitEvenly(waiting, daysBetween(first, last) + 1).forEach((some, i) =>
      on(addDays(first, i)).parts.push(...some),
    );
    waiting = [];
  }
  // A plan that ends before its last run of days does.
  days[days.length - 1].parts.push(...waiting);
  return days;
}

export type PlanStatus = {
  days: PlanDay[];
  /** Today's entry, or null before the plan begins and after it ends. */
  today: PlanDay | null;
  /** Parts from days before today not read yet, in order. */
  behind: PlanPart[];
  /** Parts from days after today already read. */
  ahead: PlanPart[];
  /** The next part to read, or null when all are done. */
  next: PlanPart | null;
  left: number;
  minutesLeft: number;
  /** Every part is done (or the reader finished it, whatever was added since). */
  finished: boolean;
};

/** Where the reader is in a plan today. */
export function planStatus(
  plan: PlanRecord,
  parts: readonly PlanPart[],
  done: PlanDone,
  today: Day,
): PlanStatus {
  const days = planDays(plan, parts, done);
  const undone = days.flatMap((d) => d.parts).filter((p) => !done.has(p.key));
  return {
    days,
    today: days.find((d) => d.day === today) ?? null,
    behind: days
      .filter((d) => d.day < today)
      .flatMap((d) => d.parts.filter((p) => !done.has(p.key))),
    ahead: days
      .filter((d) => d.day > today)
      .flatMap((d) => d.parts.filter((p) => done.has(p.key))),
    next: undone[0] ?? null,
    left: undone.length,
    minutesLeft: minutesOf(undone),
    finished:
      plan.closed === "finished" || (parts.length > 0 && undone.length === 0),
  };
}

// ---------- catching up ----------

/** What planDays spreads from a day on: reading done that day is part of it. */
export const leftFrom = (
  parts: readonly PlanPart[],
  done: PlanDone,
  from: Day,
): PlanPart[] => parts.filter((p) => !(done.get(p.key)! < from));

/** The minutes a day a plan has now, since it began or was last spread out. */
export function planPace(
  plan: PlanRecord,
  parts: readonly PlanPart[],
  done: PlanDone,
): number {
  const since = plan.from ?? plan.start;
  const planned = planDays(plan, parts, done).filter((d) => d.day >= since);
  return minutesOf(planned.flatMap((d) => d.parts)) / planned.length;
}

/**
 * Whole days since the reader last read some of a plan, before today. The
 * days before it began, or was last spread out or picked up, don't count.
 */
export function daysAway(plan: PlanRecord, done: PlanDone, today: Day): number {
  let last = addDays(plan.from ?? plan.start, -1);
  for (const day of done.values()) if (day < today && day > last) last = day;
  return Math.max(0, daysBetween(last, today) - 1);
}

/**
 * Catch up by spreading what is left over the days that remain, today's
 * included: the change to give changePlan, or null when no day remains.
 */
export function spreadLeft(
  plan: PlanRecord,
  today: Day,
): Pick<PlanRecord, "from"> | null {
  if (today > plan.end) return null;
  return { from: today > plan.start ? today : plan.start };
}

/**
 * Catch up by moving the end: what is left, from today, at the minutes a day
 * the plan has now. A Lent plan leaves its weeks behind, which can't move. The
 * change to give changePlan, or null when nothing is left to read.
 */
export function moveEnd(
  plan: PlanRecord,
  parts: readonly PlanPart[],
  done: PlanDone,
  today: Day,
): (Pick<PlanRecord, "from" | "end"> & { shape?: undefined }) | null {
  const pace = planPace(plan, parts, done);
  if (parts.every((p) => done.has(p.key)) || !(pace > 0)) return null;
  const from = today > plan.start ? today : plan.start;
  // No plan may run past its longest, however late it is picked up again.
  const last = lastDay(plan);
  if (from > last) return null;
  const end = endFor(leftFrom(parts, done, from), from, pace);
  return { from, end: end < last ? end : last, shape: undefined };
}

/**
 * A new last day, chosen by the reader: what is left goes evenly over the days
 * to it. Null when the day is past, before the plan begins, or too far off.
 */
export function changeEnd(
  plan: PlanRecord,
  today: Day,
  end: Day,
):
  | (Pick<PlanRecord, "from" | "end"> & {
      minutes?: undefined;
      shape?: undefined;
    })
  | null {
  const from = today > plan.start ? today : plan.start;
  // 31 February and the like are no day at all
  if (!end || addDays(end, 0) !== end) return null;
  if (end < from || end > lastDay(plan)) return null;
  return { from, end, minutes: undefined, shape: undefined };
}

/** The latest day a plan may end. */
export const lastDay = (plan: Pick<PlanRecord, "start">): Day =>
  addDays(plan.start, PLAN_MAX_DAYS - 1);

/**
 * Picks a paused plan up where it was: every day still to come moves on by the
 * days it was paused, so the minutes a day stay. The day it was paused is one of
 * them unless its reading was done. One paused after its last day goes on at its
 * own pace. The change to give changePlan.
 */
export function resumePlan(
  plan: PlanRecord,
  parts: readonly PlanPart[],
  done: PlanDone,
  today: Day,
): Partial<Pick<PlanRecord, "from" | "end" | "rested" | "paused" | "shape">> {
  const since =
    plan.paused && plan.paused > plan.start ? plan.paused : plan.start;
  const read = planDays(plan, parts, done)
    .find((d) => d.day === since)
    ?.parts.every((p) => done.has(p.key) && done.get(p.key)! <= since);
  const away = plan.paused ? daysBetween(since, today) - (read ? 1 : 0) : 0;
  if (away <= 0 || today > lastDay(plan)) return { paused: undefined };
  const rested = (plan.rested ?? 0) + away;
  const end = addDays(plan.end, away);
  if (end < today)
    return {
      ...moveEnd(plan, parts, done, today),
      rested,
      paused: undefined,
    };
  return {
    from: today,
    end: end < lastDay(plan) ? end : lastDay(plan),
    rested,
    paused: undefined,
    shape: undefined,
  };
}

// ---------- which plan ----------

/** When a plan was started, as the merge orders things. */
const begunOrder = (p: PlanRecord) => ({
  seq: p.begun[0],
  at: p.begun[1],
  id: p.id,
});

/** Every plan, the one started last first. */
export const plansByStart = (state: ProgressState): PlanRecord[] =>
  [...state.plans].sort((a, b) => compareOrder(begunOrder(b), begunOrder(a)));

/**
 * The one plan running: the one started last, unless it is over. Two devices
 * that each started one agree on it, and the other never comes back when it
 * closes.
 */
export function runningPlan(state: ProgressState): PlanRecord | null {
  const last = plansByStart(state)[0];
  return last && !last.closed ? last : null;
}

/** The plans before it, finished, ended or set aside, the latest first. */
export function pastPlans(state: ProgressState): PlanRecord[] {
  const running = runningPlan(state);
  return plansByStart(state).filter((p) => p.id !== running?.id);
}
