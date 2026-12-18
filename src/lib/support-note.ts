/**
 * When Myrtle says "Enjoying Myrtle?" (support-mention, Rob 2026-12-15): one
 * quiet line under the caption of a finished book's stamp or a walked path,
 * never a popup. Not before 7 days of use, at most once in 30 days, never on
 * a chapter page or while audio plays. "Not now" hides it 90 days; "I have
 * tipped" a year. Kept on this device, apart from progress, so it is never
 * exported and nothing about it leaves the browser.
 */
import { addDays, daysBetween, localDay, type Day } from "@/lib/progress/dates";

export const SUPPORT_KEY = "myrtle-support";
export const MIN_USE_DAYS = 7;
export const GAP_DAYS = 30;
export const NOT_NOW_DAYS = 90;
export const TIPPED_DAYS = 365;

/** Where the note showed: the reader's click on Keep Myrtle free is counted by it. */
export type SupportFrom = "book-end" | "path-end";

export type SupportState = { last?: Day; hideUntil?: Day };

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export function readSupport(): SupportState {
  try {
    const v = JSON.parse(localStorage.getItem(SUPPORT_KEY) ?? "{}");
    const ok = (d: unknown) =>
      typeof d === "string" && DAY.test(d) ? d : undefined;
    return { last: ok(v?.last), hideUntil: ok(v?.hideUntil) };
  } catch {
    return {};
  }
}

function write(s: SupportState) {
  try {
    localStorage.setItem(SUPPORT_KEY, JSON.stringify(s));
  } catch {
    /* private mode: it just shows less rarely guarded, never an error */
  }
}

/** Whether the note may show: pure, so the rules are tested. */
export function supportDue(
  state: SupportState,
  firstDay: Day | null,
  today: Day,
): boolean {
  if (!firstDay || daysBetween(firstDay, today) < MIN_USE_DAYS) return false;
  if (state.hideUntil && daysBetween(today, state.hideUntil) > 0) return false;
  if (state.last && daysBetween(state.last, today) < GAP_DAYS) return false;
  return true;
}

/** Where the reader is, or what they hear, that rules the note out. */
export function supportQuietNow(pathname: string, doc: Document): boolean {
  if (/^\/bible\/[^/]+\/\d+/.test(pathname)) return true;
  return [...doc.querySelectorAll("audio")].some((a) => !a.paused);
}

export const markSupportShown = (today: Day = localDay(Date.now())) =>
  write({ ...readSupport(), last: today });

export const hideSupport = (days: number, today: Day = localDay(Date.now())) =>
  write({ ...readSupport(), hideUntil: addDays(today, days) });
