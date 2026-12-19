/**
 * "Return to Session N": when a reader follows a link out of a Path session
 * (to the full idea, say), the session and the step they were on are kept in
 * sessionStorage under `myrtle-return`, so the pages they land on can offer
 * the way back to that exact step. It lasts for this tab only, and clears when
 * they go back or close it. Small pieces only; nothing here is progress.
 *
 * It also runs out: an hour after the reader left the step, and, for the
 * read-along's Return card, once that card has shown on one chapter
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
  /** The chapter page whose reading ended on the Return card, once it has. */
  ended?: string;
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
      (v.ended === undefined ||
        (typeof v.ended === "string" && v.ended.length <= 200))
    )
      return {
        session: v.session,
        n: v.n as number,
        title: v.title,
        step: v.step,
        at: v.at,
        ...(v.ended ? { ended: v.ended } : {}),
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

export function setReturn(target: Omit<ReturnTarget, "at" | "ended">) {
  write({ ...target, at: Date.now() });
}

/** Whether a reading ending on `page` should end on the Return card: only
 * the first chapter's, so a reader who read on gets the next one as usual. */
export const returnCardDue = (t: ReturnTarget | null, page: string) =>
  !!t && (!t.ended || t.ended === page);

/** The reading on `page` ended on the Return card: later chapters don't. */
export function markReturnEnded(page: string) {
  const t = getReturn();
  if (t && !t.ended) write({ ...t, ended: page });
}

export function clearReturn() {
  try {
    sessionStorage.removeItem(RETURN_KEY);
  } catch {
    // nothing to clear
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
}

/** The way back into a session, or null (always null on the server and during hydration). */
export function useReturn(): ReturnTarget | null {
  return useSyncExternalStore(subscribe, getReturn, () => null);
}

export const returnHref = (t: ReturnTarget) => `/path/${t.session}#${t.step}`;
