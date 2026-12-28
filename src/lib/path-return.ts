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
 *
 * A key idea's own page sends readers into the Bible the same way
 * (idea-one-page): its way back is the page's address. When a Path step sent
 * the reader to that page, the step's way back is kept under it (`then`) and
 * offered again once they are back on the idea.
 */
import { useSyncExternalStore } from "react";

export const RETURN_KEY = "myrtle-return";
const CHANGE_EVENT = "myrtle-return-change";
/** How long the way back is offered after the reader left the step. */
export const RETURN_TTL = 60 * 60 * 1000;

type Leaving = {
  title: string;
  at: number;
  /** The first chapter page the reader opened after leaving. */
  chapter?: string;
};

/** Back to a step of a Path session. */
export type StepReturn = Leaving & {
  session: string;
  n: number;
  /** The step's anchor ("read", "check"…). */
  step: string;
};

/** Back to a key idea's page. */
export type PageReturn = Leaving & {
  /** The page's address ("/read/genesis/binding-of-isaac"), or a page of its
   * deck ("/read/genesis/open/binding-of-isaac#chapter"). */
  page: string;
  /** Where the page itself was opened from (came-from.tsx), so its close
   * button still goes there once the reader is back. */
  from?: string;
  /** The Path step the reader had come to that page from. */
  then?: StepReturn;
};

export type ReturnTarget = StepReturn | PageReturn;

const SLUG = /^[a-z0-9-]{1,80}$/;
const IDEA_PAGE =
  /^\/read\/[a-z0-9-]{1,80}(\/open)?\/[a-z0-9-]{1,80}(#[a-z0-9-]{1,40})?$/;
/** An address on this site, never another's ("//x"). */
const OWN = /^\/(?![/\\])[^\s]{0,300}$/;

/** A stored way back, checked; null when it isn't one. */
function target(v: Partial<StepReturn & PageReturn>): ReturnTarget | null {
  if (
    typeof v?.title !== "string" ||
    v.title.length > 120 ||
    typeof v.at !== "number" ||
    (v.chapter !== undefined &&
      (typeof v.chapter !== "string" || v.chapter.length > 200))
  )
    return null;
  const leaving: Leaving = {
    title: v.title,
    at: v.at,
    ...(v.chapter ? { chapter: v.chapter } : {}),
  };
  if (typeof v.page === "string") {
    if (!IDEA_PAGE.test(v.page)) return null;
    const then = v.then && target(v.then);
    return {
      ...leaving,
      page: v.page,
      ...(typeof v.from === "string" && OWN.test(v.from)
        ? { from: v.from }
        : {}),
      ...(then && "session" in then ? { then } : {}),
    };
  }
  if (
    typeof v.session === "string" &&
    SLUG.test(v.session) &&
    typeof v.step === "string" &&
    SLUG.test(v.step) &&
    Number.isInteger(v.n) &&
    (v.n as number) > 0
  )
    return { ...leaving, session: v.session, n: v.n as number, step: v.step };
  return null;
}

export function parseReturn(raw: string | null): ReturnTarget | null {
  if (!raw) return null;
  try {
    return target(JSON.parse(raw));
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

export function setReturn(step: Omit<StepReturn, "at" | "chapter">) {
  write({ ...step, at: Date.now() });
}

/** The reader follows a link from an idea's page into the Bible. A Path step's
 * way back waits under it. */
export function setPageReturn(page: string, title: string, from?: string) {
  const now = getReturn();
  const then = now && ("session" in now ? now : now.then);
  write({
    page,
    title,
    at: Date.now(),
    ...(from ? { from } : {}),
    ...(then ? { then } : {}),
  });
}

const pathOf = (address: string) => address.split("#")[0];

/** The way back, when it leads to the page at `path`. */
export function returnTo(path: string): PageReturn | null {
  const now = getReturn();
  return now && "page" in now && pathOf(now.page) === path ? now : null;
}

/** The reader is on `page` again, whichever of its deck's pages: its way back is done with, and the Path
 * step's under it, if any, is offered again. */
export function arriveAtPage(page: string) {
  const now = returnTo(pathOf(page));
  if (!now) return;
  if (now.then) write(now.then);
  else clearReturn();
}

/** The Path session this way back leads to, at once or by way of an idea. */
export const returnSession = (t: ReturnTarget | null) =>
  t ? ("session" in t ? t.session : t.then?.session) : undefined;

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

export const returnHref = (t: ReturnTarget) =>
  "page" in t ? t.page : `/path/${t.session}#${t.step}`;

/** Names the way back's landmark. */
export const returnLabel = (t: ReturnTarget) =>
  "page" in t ? "Back to the idea" : "Back to your step on the path";
