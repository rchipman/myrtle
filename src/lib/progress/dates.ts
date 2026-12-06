/**
 * Local calendar days as "YYYY-MM-DD" strings. Streaks and reviews count in the
 * reader's own days, so every record stores the local day it happened on as
 * well as its timestamp. Day arithmetic runs in UTC on the date alone, so
 * daylight-saving changes can't make a day 23 or 25 hours long.
 */

export type Day = string;

export const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

const pad = (n: number) => String(n).padStart(2, "0");

/** The reader's local calendar day for a timestamp or Date. */
export function localDay(at: number | Date): Day {
  const d = typeof at === "number" ? new Date(at) : at;
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Whole days since 1970-01-01 for a day string. */
export function dayNumber(day: Day): number {
  const [y, m, d] = day.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
}

export function fromDayNumber(n: number): Day {
  const d = new Date(n * 86_400_000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function addDays(day: Day, n: number): Day {
  return fromDayNumber(dayNumber(day) + n);
}

/** `b - a` in days. */
export function daysBetween(a: Day, b: Day): number {
  return dayNumber(b) - dayNumber(a);
}

/** The Monday that starts the week containing `day`. */
export function weekStart(day: Day): Day {
  const n = dayNumber(day);
  // 1970-01-01 was a Thursday: (n + 3) % 7 is 0 on Mondays.
  return fromDayNumber(n - ((n + 3) % 7));
}
