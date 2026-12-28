/**
 * The Lent plan on /groups (group-page): The Whole Story in seven weeks, from
 * Ash Wednesday to Easter Sunday, then the last stops after Easter. Each week
 * is one arc of the path, slowing near the end so the cross falls in Holy
 * Week. Pure: the page joins these stop ids to the path's sessions, and the
 * dates come from Easter, so the plan moves to another year by its number.
 */

export type PlanStop = { id: string; on?: string };

export type PlanWeek = {
  /** The kicker over the week's title: "Week 1 · from Ash Wednesday, 10 February". */
  label: string;
  title: string;
  stops: PlanStop[];
  /** The stop whose Reflect question the group talks about, and whose sketch it shows. */
  ask: string;
  /** Holy Week, set apart by an ink rule. */
  holy?: boolean;
  /** After Easter: the stops that finish the path. */
  after?: boolean;
};

const DAY = 86_400_000;

/** Easter Sunday (Western) for a year, at UTC midnight: the anonymous Gregorian computus. */
export function easterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}

/** "10 February", read in UTC so the server's zone never moves a day. */
export function dayMonth(d: Date): string {
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
}

const plus = (d: Date, days: number) => new Date(d.getTime() + days * DAY);

/** Ash Wednesday, Palm Sunday and Easter Sunday for a year. */
export function lentDates(year: number) {
  const easter = easterSunday(year);
  return {
    ashWednesday: plus(easter, -46),
    palmSunday: plus(easter, -7),
    easter,
  };
}

/** The weeks: which stops, in path order, and the one question each. */
const WEEKS: Array<Omit<PlanWeek, "label">> = [
  {
    title: "In the beginning",
    stops: [
      { id: "in-the-beginning" },
      { id: "flood-and-tower" },
      { id: "abrahams-call" },
      { id: "jacob-becomes-israel" },
      { id: "meant-for-good" },
    ],
    ask: "abrahams-call",
  },
  {
    title: "Out of Egypt",
    stops: [
      { id: "slaves-and-a-fire" },
      { id: "a-road-through-the-sea" },
      { id: "at-sinai" },
      { id: "forty-years-wandering" },
    ],
    ask: "at-sinai",
  },
  {
    title: "A land and a king",
    stops: [
      { id: "into-the-land" },
      { id: "when-the-judges-ruled" },
      { id: "a-king-like-the-nations" },
      { id: "king-after-gods-heart" },
    ],
    ask: "king-after-gods-heart",
  },
  {
    title: "Kingdoms fall and rise",
    stops: [
      { id: "wisdom-and-a-temple" },
      { id: "a-kingdom-splits" },
      { id: "both-kingdoms-fall" },
      { id: "exiles-in-babylon" },
      { id: "coming-home" },
    ],
    ask: "exiles-in-babylon",
  },
  {
    title: "The King has come",
    stops: [{ id: "word-became-flesh" }, { id: "follow-me" }],
    ask: "follow-me",
  },
  {
    title: "Who do you say I am?",
    stops: [{ id: "upside-down-kingdom" }, { id: "who-do-you-say" }],
    ask: "who-do-you-say",
  },
  {
    title: "The cross and the empty tomb",
    stops: [
      { id: "the-cross", on: "Good Friday" },
      { id: "he-is-risen", on: "Easter Sunday" },
    ],
    ask: "he-is-risen",
    holy: true,
  },
  {
    title: "To the ends of the earth, and all things new",
    stops: [
      { id: "the-spirit-comes" },
      { id: "the-door-opens" },
      { id: "to-rome" },
      { id: "the-lamb-on-the-throne" },
      { id: "all-things-new" },
    ],
    ask: "all-things-new",
    after: true,
  },
];

/** A run of days and the stops they hold, in path order. */
export type LentSpan = { from: string; to: string; stops: string[] };

/**
 * The same weeks as days, for a reading plan (lib/progress/plans.ts): each
 * week's days with its stops, Holy Week split so a stop with a day of its own
 * (`on`) falls on that day, and the week after Easter last. Every day from
 * Ash Wednesday to the Sunday after Easter is in one span.
 */
export function lentSpans(year: number): LentSpan[] {
  const { ashWednesday, palmSunday, easter } = lentDates(year);
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const span = (from: Date, to: Date, stops: PlanStop[]): LentSpan => ({
    from: iso(from),
    to: iso(to),
    stops: stops.map((s) => s.id),
  });
  const own: Record<string, Date> = {
    "Good Friday": plus(easter, -2),
    "Easter Sunday": easter,
  };
  return WEEKS.flatMap((w, i) => {
    if (w.after) return [span(plus(easter, 1), plus(easter, 7), w.stops)];
    if (!w.holy) {
      const from = i === 0 ? ashWednesday : plus(easter, -42 + 7 * (i - 1));
      const to = plus(easter, -43 + 7 * i);
      return [span(from, to, w.stops)];
    }
    const out: LentSpan[] = [];
    let next = palmSunday;
    for (const stop of w.stops) {
      const day = own[stop.on!];
      if (day > next) out.push(span(next, plus(day, -1), []));
      out.push(span(day, day, [stop]));
      next = plus(day, 1);
    }
    return out;
  });
}

/**
 * The plan for a year's Lent: week 1 from Ash Wednesday, weeks 2 to 6 from
 * the Sundays after it, week 7 Holy Week (Palm Sunday to Easter Sunday), then
 * after Easter.
 */
export function lentPlan(year: number): PlanWeek[] {
  const { ashWednesday, palmSunday, easter } = lentDates(year);
  return WEEKS.map((w, i) => {
    const n = i + 1;
    let label: string;
    if (w.after) label = "After Easter";
    else if (w.holy) {
      const from =
        palmSunday.getUTCMonth() === easter.getUTCMonth()
          ? String(palmSunday.getUTCDate())
          : dayMonth(palmSunday);
      label = `Week ${n} · Holy Week, ${from} to ${dayMonth(easter)}`;
    } else if (n === 1)
      label = `Week 1 · from Ash Wednesday, ${dayMonth(ashWednesday)}`;
    else
      label = `Week ${n} · from ${dayMonth(plus(easter, -42 + 7 * (n - 2)))}`;
    return { ...w, label };
  });
}
