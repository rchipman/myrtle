/**
 * "Return to Session N": when a reader follows a link out of a Path session
 * (to the full idea, say), the session and the step they were on are kept in
 * sessionStorage under `myrtle-return`, so the pages they land on can offer
 * the way back to that exact step. It lasts for this tab only, and clears when
 * they go back or close it. Small pieces only; nothing here is progress.
 *
 * It also runs out: an hour after the reader left the step, and, for the
 * read-along's Return card, past the first chapter opened after it
 * (r2-read-along-return-expiry), so later chapters autoplay on as usual.
 */
import { useSyncExternalStore } from "react";

export const RETURN_KEY = "myrtle-return";
const CHANGE_EVENT = "myrtle-return-change";
/** How long the way back is offered after the reader left the step. */
export const RETURN_TTL = 60 * 60 * 1000;

export type ReturnTarget = {
  session: string;
  n: number;
  title: string;
  /** The step's anchor ("read", "check"…). */
  step: string;
  at: number;
  /** The first chapter page the reader opened after leaving the step. */
  chapter?: string;
};

const SLUG = /^[a-z0-9-]{1,80}$/;

export function parseReturn(raw: string | null): ReturnTarget | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<ReturnTarget>;
    if (
      typeof v.session === "string" &&
      SLUG.test(v.session) &&
      typeof v.step === "string" &&
      SLUG.test(v.step) &&
      Number.isInteger(v.n) &&
      (v.n as number) > 0 &&
      typeof v.title === "string" &&
      v.title.length <= 120 &&
      typeof v.at === "number" &&
      (v.chapter === undefined ||
        (typeof v.chapter === "string" && v.chapter.length <= 200))
    )
      return {
        session: v.session,
        n: v.n as number,
        title: v.title,
        step: v.step,
        at: v.at,
        ...(v.chapter ? { chapter: v.chapter } : {}),
      };
  } catch {
    // unreadable: as if there were none
  }
  return null;
}

let cachedRaw: string | null | undefined;
let cached: ReturnTarget | null = null;

function readRaw(): string | null {
  try {
    return sessionStorage.getItem(RETURN_KEY);
  } catch {
    return null;
  }
}

/** Past its hour, the way back is no longer offered. */
export const isStale = (t: ReturnTarget, now: number) =>
  now - t.at > RETURN_TTL;

export function getReturn(): ReturnTarget | null {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parseReturn(raw);
  }
  return cached && !isStale(cached, Date.now()) ? cached : null;
}

function write(target: ReturnTarget) {
  try {
    sessionStorage.setItem(RETURN_KEY, JSON.stringify(target));
  } catch {
    // storage refused: the way back simply isn't offered
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function setReturn(target: Omit<ReturnTarget, "at" | "chapter">) {
  write({ ...target, at: Date.now() });
}

/** The reader opened the chapter on `page`: the first one opened after
 * leaving the step is the passage the way back is for. */
export function claimReturnChapter(page: string) {
  const t = getReturn();
  if (t && !t.chapter) write({ ...t, chapter: page });
}

/** Whether a reading ending on `page` should end on the Return card: only
 * the passage's, so a reader who read on gets the next chapter as usual. */
export const returnCardDue = (t: ReturnTarget | null, page: string) =>
  !!t && (!t.chapter || t.chapter === page);

export function clearReturn() {
  try {
    sessionStorage.removeItem(RETURN_KEY);
  } catch {
    // nothing to clear
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribeReturn(onChange: () => void) {
  // the hour runs out with no write: tell the subscriber when it does
  let timer: ReturnType<typeof setTimeout> | undefined;
  const schedule = () => {
    clearTimeout(timer);
    const t = getReturn();
    if (t) timer = setTimeout(onChange, t.at + RETURN_TTL - Date.now() + 1);
  };
  const changed = () => {
    schedule();
    onChange();
  };
  schedule();
  window.addEventListener(CHANGE_EVENT, changed);
  return () => {
    clearTimeout(timer);
    window.removeEventListener(CHANGE_EVENT, changed);
  };
}

/** The way back into a session, or null (always null on the server and during hydration). */
export function useReturn(): ReturnTarget | null {
  return useSyncExternalStore(subscribeReturn, getReturn, () => null);
}

export const returnHref = (t: ReturnTarget) => `/path/${t.session}#${t.step}`;
