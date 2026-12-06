/**
 * "Return to Session N": when a reader follows a link out of a Path session
 * (to the full idea, say), the session and the step they were on are kept in
 * sessionStorage under `myrtle-return`, so the pages they land on can offer
 * the way back to that exact step. It lasts for this tab only, and clears when
 * they go back or close it. Small pieces only; nothing here is progress.
 */
import { useSyncExternalStore } from "react";

export const RETURN_KEY = "myrtle-return";
const CHANGE_EVENT = "myrtle-return-change";

export type ReturnTarget = {
  session: string;
  n: number;
  title: string;
  /** The step's anchor ("read", "check"…). */
  step: string;
  at: number;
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
      typeof v.at === "number"
    )
      return {
        session: v.session,
        n: v.n as number,
        title: v.title,
        step: v.step,
        at: v.at,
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

export function getReturn(): ReturnTarget | null {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parseReturn(raw);
  }
  return cached;
}

export function setReturn(target: Omit<ReturnTarget, "at">) {
  try {
    sessionStorage.setItem(
      RETURN_KEY,
      JSON.stringify({ ...target, at: Date.now() }),
    );
  } catch {
    // storage refused: the way back simply isn't offered
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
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
