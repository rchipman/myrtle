/**
 * The browser side of the progress store: one localStorage value under
 * `myrtle-progress-2`, every access guarded so private mode or blocked storage
 * never breaks reading (progress then lasts for the page view only).
 *
 * Version 1 lived under `myrtle-progress`. It is left alone, because a tab
 * still open on an older build would read version 2 as unreadable and
 * overwrite it; instead each load merges it in (its records get ids hashed
 * from their old keys, so merging it again adds nothing). See
 * docs/plans/sync-design.md.
 *
 * Same shape as lib/reading-settings.ts: a referentially stable snapshot for
 * useSyncExternalStore, a change event for this tab and the storage event for
 * other tabs. Nothing here imports React; the hooks live in hooks.ts.
 *
 * If the stored value can't be read at all, or a record in it is dropped, the
 * old value is copied to `myrtle-progress-corrupt` before anything overwrites
 * it, so it can still be recovered by hand. A value from a newer build is
 * never written over.
 */
import { toDeck } from "@/lib/idea-href";
import { count, currentText } from "@/lib/analytics";
import { localDay, type Day } from "./dates";
import {
  DAY_SECS,
  EMPTY_PROGRESS,
  echoId,
  ID_RE,
  PlanRecord,
  PROGRESS_KEY,
  PROGRESS_V1_KEY,
  combinedWith,
  mergeProgress,
  isSiteHref,
  newId,
  normalize,
  parseStored,
  replacedBy,
  serialize,
  startedOver,
  toExportFile,
  type AnswerRecord,
  type ChapterRecord,
  type ChapterWay,
  type EchoRecord,
  type MarkRecord,
  type Meta,
  type MilestoneRecord,
  type ProgressState,
  type ReaderMode,
  type ReflectionRecord,
  type OpenUse,
  type TakeRecord,
  type TimeUse,
  type ViewRecord,
} from "./model";
import {
  chapterOpenedKey,
  dueReviewsFor,
  isPass,
  type ReviewCard,
} from "./rules";

export const CORRUPT_BACKUP_KEY = "myrtle-progress-corrupt";
/** This browser's own id, for the time it spends (summed across devices). */
export const DEVICE_KEY = "myrtle-device";
const CHANGE_EVENT = "myrtle-progress-change";

let memoryRaw: string | null = null;
let memoryDevice: string | null = null;
let storageBroken = false;
/** The last write didn't fit: this page view's copy is newer than the store's. */
let unsaved = false;
let cachedRaw: string | null | undefined;
let cachedV1: string | null | undefined;
let cached: ProgressState = EMPTY_PROGRESS;
/** The stored value lost something on reading: keep a copy before writing. */
let cachedNeedsBackup = false;
/** The stored value is from a newer build: never write over it. */
let cachedNewer = false;
/** The version 1 value read cleanly, so it is all in `cached` too. */
let v1Merged = false;
/** The version 1 value a successful write of this page view already held. */
let v1Folded: string | null = null;

const hasWindow = () => typeof window !== "undefined";

function readKey(key: string): string | null {
  if (storageBroken || unsaved || !hasWindow()) return null;
  try {
    return localStorage.getItem(key);
  } catch {
    storageBroken = true;
    return null;
  }
}

function readRaw(): string | null {
  if (storageBroken || unsaved || !hasWindow()) return memoryRaw;
  return readKey(PROGRESS_KEY) ?? (storageBroken ? memoryRaw : null);
}

/** The reader's progress. Referentially stable between changes. Empty on the server. */
export function getProgress(): ProgressState {
  const raw = readRaw();
  const v1 = readKey(PROGRESS_V1_KEY);
  if (raw !== cachedRaw || v1 !== cachedV1) {
    cachedRaw = raw;
    cachedV1 = v1;
    const parsed = parseStored(raw);
    cachedNeedsBackup = parsed.corrupt || !!parsed.dropped;
    // Once seen, held for the page view: the copy in memory reads as ours.
    cachedNewer ||= !!parsed.newer;
    // Once a write of this page view held the v1 value, the stored value
    // has it all: no need to read and merge it again on every change.
    const old = v1 && v1 !== v1Folded ? parseStored(v1) : null;
    v1Merged =
      (!!v1 && v1 === v1Folded) ||
      (!!old && !old.corrupt && !old.dropped && !old.newer);
    cached =
      old && !old.corrupt && !cachedNewer
        ? mergeProgress(parsed.state, old.state)
        : parsed.state;
  }
  return cached;
}

/** A full store refuses one write; the next may fit, so it doesn't latch. */
const isQuotaError = (e: unknown) =>
  e instanceof DOMException &&
  (e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED");

function setOrMakeRoom(raw: string) {
  try {
    localStorage.setItem(PROGRESS_KEY, raw);
  } catch (e) {
    // The version 1 copy is already in this one: let it go to make room,
    // and put it back if this still doesn't fit, so nothing is lost.
    const v1 = v1Merged ? localStorage.getItem(PROGRESS_V1_KEY) : null;
    if (!isQuotaError(e) || v1 === null) throw e;
    localStorage.removeItem(PROGRESS_V1_KEY);
    try {
      localStorage.setItem(PROGRESS_KEY, raw);
    } catch (again) {
      localStorage.setItem(PROGRESS_V1_KEY, v1);
      throw again;
    }
    v1Merged = false;
  }
}

/** Saves `next`. False when the browser didn't keep it (it lasts for this page view). */
function write(next: ProgressState): boolean {
  if (!hasWindow()) return false;
  getProgress();
  const raw = serialize(next);
  memoryRaw = raw;
  let saved = false;
  if (!storageBroken && !cachedNewer) {
    try {
      if (cachedNeedsBackup && cachedRaw) {
        if (localStorage.getItem(CORRUPT_BACKUP_KEY) === null)
          localStorage.setItem(CORRUPT_BACKUP_KEY, cachedRaw);
      }
      setOrMakeRoom(raw);
      saved = true;
      if (v1Merged) v1Folded = cachedV1 ?? null;
    } catch (e) {
      if (!isQuotaError(e)) storageBroken = true;
    }
  }
  unsaved = !saved && !storageBroken;
  window.dispatchEvent(new Event(CHANGE_EVENT));
  return saved;
}

/**
 * What a writer is given to mark a new record: an id (unless it brings its
 * own), the next Lamport `seq`, and the reset generation it is made in.
 */
type Stamp = <T extends object>(r: T) => T & Meta;

function update(fn: (s: ProgressState, stamp: Stamp) => ProgressState) {
  const p = getProgress();
  let clock = p.clock ?? 0;
  const g = p.reset?.gen ?? 0;
  const stamp: Stamp = (r) => ({
    ...r,
    id: (r as Meta).id ?? newId(),
    seq: ++clock,
    ...(g > 0 && { g }),
  });
  write(normalize({ ...fn(p, stamp), clock }));
}

/** This browser's id, made on first use (for this page view only if storage is blocked). */
export function deviceId(): string {
  if (memoryDevice) return memoryDevice;
  let id: string | null = null;
  try {
    id = localStorage.getItem(DEVICE_KEY);
    if (!id || !ID_RE.test(id)) {
      id = newId();
      localStorage.setItem(DEVICE_KEY, id);
    }
  } catch {
    id ??= newId();
  }
  memoryDevice = id;
  return id;
}

/**
 * The last thing opened, for a Continue link: only when its link stays on
 * this site, whatever an imported file claimed. A key idea is kept by its
 * page's address and opens its deck.
 */
export function lastViewedOnSite(
  p: ProgressState | null | undefined,
): ViewRecord | null {
  const last = p?.lastViewed;
  if (!last || !hasWindow()) return null;
  return isSiteHref(last.href, window.location.origin)
    ? { ...last, href: toDeck(last.href) }
    : null;
}

/** False once the browser has refused to store progress (private mode, blocked or full storage, or a newer build's copy). */
export function progressIsSaved(): boolean {
  return !storageBroken && !unsaved && !cachedNewer;
}

export function subscribeProgress(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === PROGRESS_KEY || e.key === PROGRESS_V1_KEY)
      onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/**
 * Credits a read of one key idea. Call it once the reader has spent the credit
 * time on the idea (`useReadCredit` does this). At most one record per idea
 * per local day is made here, so calling it again the same day changes
 * nothing. Returns true if this was the first credit for the idea ever.
 */
export function recordIdeaRead(
  idea: string,
  book: string,
  at: number = Date.now(),
  /** Read inside this Path session: kept apart from the book's own reads. */
  session?: string,
): boolean {
  const day = localDay(at);
  const s = getProgress();
  const same = (r: { idea: string; session?: string }) =>
    r.idea === idea && r.session === session;
  if (s.reads.some((r) => same(r) && r.day === day)) return false;
  const first = !s.reads.some(same);
  update((p, stamp) => ({
    ...p,
    reads: [
      ...p.reads,
      stamp({ idea, book, ...(session && { session }), at, day }),
    ],
  }));
  return first;
}

/** Records one answer to one quiz question. Every answer is kept. */
export function recordQuizAnswer(
  answer: Omit<AnswerRecord, "at" | "day" | keyof Meta> & { at?: number },
) {
  const at = answer.at ?? Date.now();
  update((p, stamp) => ({
    ...p,
    answers: [...p.answers, stamp({ ...answer, at, day: localDay(at) })],
  }));
}

/** Records one sitting of a milestone review, passed or not. */
export function recordMilestoneReview(
  sitting: Omit<MilestoneRecord, "at" | "day" | keyof Meta> & { at?: number },
) {
  const at = sitting.at ?? Date.now();
  const record = { ...sitting, at, day: localDay(at) };
  update((p, stamp) => ({
    ...p,
    milestones: [...p.milestones, stamp(record)],
  }));
  if (record.milestone.startsWith("test:"))
    count("book_test_taken", { passed: isPass(record) });
}

/**
 * Saves the reader's private note for a Path session (saving again the same
 * day edits that day's note; at most 2000 characters, longer text is cut).
 */
export function saveReflection(
  session: string,
  text: string,
  at: number = Date.now(),
  prompt?: string,
) {
  const day = localDay(at);
  const today = getProgress().reflections.findLast(
    (r) => r.session === session && r.day === day,
  );
  const record: ReflectionRecord = {
    ...(today?.id ? { id: today.id } : {}),
    session,
    text: text.slice(0, 2000),
    at,
    day,
    ...(prompt ? { prompt: prompt.slice(0, 500) } : {}),
  };
  update((p, stamp) => ({
    ...p,
    reflections: [...p.reflections, stamp(record)],
  }));
}

/**
 * Marks one chapter of the Bible read, or unmarks it (`read: false`). Only the
 * latest mark for a chapter counts.
 */
export function markChapter(
  book: string,
  chapter: number,
  read: boolean,
  at: number = Date.now(),
  how?: ChapterWay,
) {
  const record: ChapterRecord = {
    book,
    chapter,
    read,
    at,
    day: localDay(at),
    ...(how && read ? { how: [how] } : {}),
  };
  // The ways it was finished add up in normalize while it stays read.
  update((p, stamp) => ({ ...p, chapters: [...p.chapters, stamp(record)] }));
  if (read)
    count("chapter_finished", { how: how ?? "marked", text: currentText() });
}

/**
 * Gives the reader an idea's card for reading every page (Rob, 2026-12-29).
 * Answering its questions later turns it gold; a second take is ignored.
 */
export function takeCard(idea: string, at: number = Date.now()) {
  const record: TakeRecord = { idea, at, day: localDay(at), given: true };
  update((p, stamp) => ({ ...p, takes: [...p.takes, stamp(record)] }));
}

/**
 * Adds time spent listening or in Watch mode to this device's total for the
 * day (the usage awards; devices are summed when counted). Called in small
 * slices while it runs (`useTimeSpent`).
 */
export function addUseTime(
  kind: TimeUse,
  secs: number,
  at: number = Date.now(),
) {
  const whole = Math.round(secs);
  if (whole <= 0) return;
  const day = localDay(at);
  const dev = deviceId();
  update((p, stamp) => {
    const gen = p.reset?.gen ?? 0;
    const prev = p.uses.find(
      (u) =>
        u.kind === kind &&
        u.day === day &&
        "secs" in u &&
        u.dev === dev &&
        (u.g ?? 0) === gen,
    );
    const had = prev && "secs" in prev ? prev.secs : 0;
    const rest = p.uses.filter((u) => u !== prev);
    return {
      ...p,
      uses: [
        ...rest,
        stamp({
          ...(prev?.id ? { id: prev.id } : {}),
          kind,
          secs: Math.min(DAY_SECS, had + whole),
          dev,
          at,
          day,
        }),
      ],
    };
  });
}

/** Notes the first opening of a glossary entry or an Atlas place. */
export function recordOpen(
  kind: OpenUse,
  key: string,
  at: number = Date.now(),
) {
  if (!/^[a-z0-9][a-z0-9-]{0,80}$/.test(key)) return;
  const s = getProgress();
  if (s.uses.some((u) => u.kind === kind && "key" in u && u.key === key))
    return;
  update((p, stamp) => ({
    ...p,
    uses: [...p.uses, stamp({ kind, key, at, day: localDay(at) })],
  }));
}

/** Explorer or Scholar, from now on (switching changes no records). */
export function setMode(mode: ReaderMode, at: number = Date.now()) {
  update((p, stamp) => {
    const { seq } = stamp({ id: "mode" });
    return { ...p, mode: { mode, at, seq } };
  });
}

/** A fresh mark id: short, random, lower-case. */
export const newMarkId = () => newId();

/**
 * Saves a highlight, note or saved verse (a new mark, or an edit of one by
 * its id). An empty note is left out.
 */
export function saveMark(
  mark: Omit<MarkRecord, "at" | "day" | "gone" | "seq" | "g">,
  at: number = Date.now(),
) {
  const note = mark.note?.trim().slice(0, 4000);
  const record: MarkRecord = {
    id: mark.id,
    book: mark.book,
    chapter: mark.chapter,
    from: Math.min(mark.from, mark.to),
    to: Math.max(mark.from, mark.to),
    ...(mark.tone && { tone: mark.tone }),
    ...(note && { note }),
    at,
    day: localDay(at),
  };
  update((p, stamp) => ({ ...p, marks: [...p.marks, stamp(record)] }));
}

/** Removes a mark (kept as removed, so a merge can't bring it back). */
export function removeMark(id: string, at: number = Date.now()) {
  const prev = getProgress().marks.find((m) => m.id === id);
  if (!prev || prev.gone) return;
  const record: MarkRecord = {
    id,
    book: prev.book,
    chapter: prev.chapter,
    from: prev.from,
    to: prev.to,
    gone: true,
    at,
    day: localDay(at),
  };
  update((p, stamp) => ({ ...p, marks: [...p.marks, stamp(record)] }));
}

/** Keeps an echo, or edits its note (an empty note is left out). */
export function saveEcho(
  echo: Omit<EchoRecord, "at" | "day" | "gone" | keyof Meta>,
  at: number = Date.now(),
) {
  const note = echo.note?.trim().slice(0, 4000);
  const record: EchoRecord = {
    book: echo.book,
    other: echo.other,
    link: echo.link,
    chapter: echo.chapter,
    ...(note && { note }),
    at,
    day: localDay(at),
  };
  const was = (getProgress().echoes ?? []).find(
    (e) => echoId(e) === echoId(record),
  );
  const kept = !!was && !was.gone;
  update((p, stamp) => ({
    ...p,
    echoes: [...(p.echoes ?? []), stamp(record)],
  }));
  // only a new echo counts, not an edit of its note
  if (!kept) count("echo_saved");
}

/** Lets an echo go (kept as removed, so a merge can't bring it back). */
export function removeEcho(
  echo: Pick<EchoRecord, "book" | "other" | "link" | "chapter">,
  at: number = Date.now(),
) {
  const record: EchoRecord = {
    book: echo.book,
    other: echo.other,
    link: echo.link,
    chapter: echo.chapter,
    gone: true,
    at,
    day: localDay(at),
  };
  update((p, stamp) => ({
    ...p,
    echoes: [...(p.echoes ?? []), stamp(record)],
  }));
}

/** What a reader chooses for a plan (PlanRecord), without its bookkeeping. */
export type PlanChoice = Pick<PlanRecord, "what" | "start" | "end"> &
  Partial<Pick<PlanRecord, "minutes" | "shape">>;

/** Writes one state of a plan. False, with the plans as they were, when it isn't one. */
function writePlan(
  make: (stamp: Stamp) => Omit<PlanRecord, "seq" | "g">,
): boolean {
  let ok = false;
  update((p, stamp) => {
    // without the fields a change took off
    const plan = JSON.parse(JSON.stringify(make(stamp))) as PlanRecord;
    ok = PlanRecord.safeParse(plan).success;
    return ok ? { ...p, plans: [...p.plans, plan] } : p;
  });
  return ok;
}

/**
 * Starts a reading plan and returns its id, or null when its dates make no
 * plan. It is the one running from now on (runningPlan, ./plans.ts); any
 * plan before it is kept.
 */
export function startPlan(
  choice: PlanChoice,
  at: number = Date.now(),
): string | null {
  const id = newId();
  const ok = writePlan((stamp) => {
    const made = stamp({ ...choice, id, at, day: localDay(at) });
    return { ...made, begun: [made.seq ?? 0, at] };
  });
  return ok ? id : null;
}

/**
 * Changes a plan: its dates or minutes, a catch-up (spreadLeft and moveEnd in
 * ./plans.ts say what to change), a pause (`paused`, today; resumePlan picks
 * it up again), or `closed` when it is over. False when
 * there is no such plan, or the change makes no sense.
 */
export function changePlan(
  id: string,
  change: Partial<
    PlanChoice & Pick<PlanRecord, "from" | "closed" | "paused" | "rested">
  >,
  at: number = Date.now(),
): boolean {
  const prev = getProgress().plans.find((p) => p.id === id);
  if (!prev) return false;
  return writePlan((stamp) =>
    stamp({ ...prev, ...change, at, day: localDay(at) }),
  );
}

/** Remembers the page the reader opened last, for "Continue where you left off". */
export function recordView(
  view: Omit<ViewRecord, "at" | "seq" | "g"> & { at?: number },
) {
  const at = view.at ?? Date.now();
  const prev = getProgress().lastViewed;
  if (prev && prev.href === view.href && at - prev.at < 60_000) return;
  update((p, stamp) => {
    const { seq, g } = stamp({ id: "view" });
    return {
      ...p,
      lastViewed: { ...view, at, seq, ...(g !== undefined && { g }) },
    };
  });
}

/** The last page the reader opened, or null. */
export function lastViewed(): ViewRecord | null {
  return getProgress().lastViewed;
}

/** Review questions due on `today` (the reader's local day by default). */
export function dueReviews(today: Day = localDay(Date.now())): ReviewCard[] {
  return dueReviewsFor(getProgress(), today);
}

/**
 * Stamps a chapter as opened in the reader (in `seen`, under
 * chapterOpenedKey), with the latest time, so its book can show where the
 * reader got to and where to pick up. At most once a minute per chapter.
 */
export function markOpened(book: string, chapter: number, at = Date.now()) {
  const key = chapterOpenedKey(book, chapter);
  const prev = getProgress().seen[key];
  if (prev !== undefined && at - prev < 60_000) return;
  update((p) => ({ ...p, seen: { ...p.seen, [key]: at } }));
}

/** Marks celebrations ("station:ur", "award:seven-days") as shown. */
export function markSeen(keys: string[], at: number = Date.now()) {
  const s = getProgress();
  const fresh = keys.filter((k) => !Object.hasOwn(s.seen, k));
  if (fresh.length === 0) return;
  update((p) => ({
    ...p,
    seen: { ...p.seen, ...Object.fromEntries(fresh.map((k) => [k, at])) },
  }));
}

/**
 * Start over: every record, note, celebration and last view gone, in a new
 * reset generation, so no merge (another device, the old version 1 copy, an
 * import with Combine) brings them back. Nothing calls it yet: its button
 * comes with accounts.
 */
export function startOver(now: number = Date.now()): boolean {
  if (!hasWindow()) return false;
  const saved = write(startedOver(getProgress(), now));
  if (saved && v1Merged) {
    try {
      localStorage.removeItem(PROGRESS_V1_KEY);
    } catch {
      // The generation drops it on the next load anyway.
    }
  }
  return saved;
}

/**
 * This browser's progress as it was before the last import, for Undo import,
 * with the progress the import made: Undo only runs while that is unchanged.
 */
export const IMPORT_BACKUP_KEY = "myrtle-progress-before-import";
let memoryBackup: string | null = null;

type ImportBackup = { before: string; after: string };

/**
 * The reader's own work in a state, for telling whether it changed since an
 * import. Celebrations shown and the last page opened are left out: the page
 * marks a new award seen the moment an import earns it.
 */
const work = (p: ProgressState) =>
  serialize({ ...p, seen: {}, lastViewed: null, clock: undefined });

function readBackup(): ImportBackup | null {
  let raw = memoryBackup;
  if (!storageBroken) {
    try {
      raw = localStorage.getItem(IMPORT_BACKUP_KEY) ?? raw;
    } catch {
      // Blocked storage: the page view's copy is all there is.
    }
  }
  try {
    const v = raw === null ? null : JSON.parse(raw);
    return typeof v?.before === "string" && typeof v?.after === "string"
      ? v
      : null;
  } catch {
    return null;
  }
}

function clearBackup() {
  memoryBackup = null;
  try {
    localStorage.removeItem(IMPORT_BACKUP_KEY);
  } catch {
    // Nothing to clear.
  }
}

/**
 * What an import did: `saved`; `no-room` when there wasn't room to keep the
 * copy for Undo (nothing was imported); `not-saved` when the browser refused
 * the imported progress (it lasts for this page view only).
 */
export type ImportOutcome = "saved" | "no-room" | "not-saved";

function importWith(next: (p: ProgressState) => ProgressState): ImportOutcome {
  if (!hasWindow()) return "not-saved";
  const now = getProgress();
  const imported = next(now);
  const backup = JSON.stringify({
    before: serialize(now),
    // As a read will see it, so Undo can tell whether anything changed since.
    after: work(parseStored(serialize(imported)).state),
  } satisfies ImportBackup);
  if (!storageBroken) {
    try {
      // The last import's copy goes first, to make room for this one.
      localStorage.removeItem(IMPORT_BACKUP_KEY);
      localStorage.setItem(IMPORT_BACKUP_KEY, backup);
    } catch (e) {
      if (isQuotaError(e)) return "no-room";
      storageBroken = true;
    }
  }
  memoryBackup = backup;
  return write(imported) ? "saved" : "not-saved";
}

/**
 * Adds an imported copy to what's here: everything from both is kept, whatever
 * either had started over from (a Combine the reader chose, unlike a sync).
 */
export function combineProgress(incoming: ProgressState): ImportOutcome {
  const out = importWith((p) => combinedWith(p, incoming));
  if (out !== "no-room") count("progress_imported", { how: "combine" });
  return out;
}

/**
 * Replaces this browser's progress with an imported copy, in a new reset
 * generation, so a later merge with what was here can't bring it back.
 */
export function replaceProgress(incoming: ProgressState): ImportOutcome {
  const out = importWith((p) => replacedBy(p, incoming, Date.now()));
  if (out !== "no-room") count("progress_imported", { how: "replace" });
  return out;
}

/**
 * Takes in another device's copy, as account sync will: a merge by the sync
 * rule, so a Start over on either side stays done (docs/plans/sync-design.md).
 */
export function syncProgress(incoming: ProgressState): boolean {
  if (!hasWindow()) return false;
  return write(mergeProgress(getProgress(), incoming));
}

/**
 * What Undo import did: `undone`; `none` with no import to undo; `changed`
 * when progress has moved on since the import (here or in another tab), so
 * putting the old copy back would lose it; `not-saved` when the browser
 * refused the old copy (it lasts for this page view, and Undo can run again).
 */
export type UndoOutcome = "undone" | "none" | "changed" | "not-saved";

/**
 * Puts back the progress from before the last import, in a new reset
 * generation (as Replace does), so a sync that already carried the import to
 * the reader's account can't merge it back in (account-sync).
 */
export function undoImport(): UndoOutcome {
  if (!hasWindow()) return "none";
  const backup = readBackup();
  if (!backup) return "none";
  const here = getProgress();
  if (work(here) !== backup.after) return "changed";
  const before = parseStored(backup.before).state;
  if (!write(replacedBy(here, before, Date.now()))) return "not-saved";
  clearBackup();
  return "undone";
}

/**
 * Takes the account's copy as this browser's progress, merging nothing in:
 * for when another account signs in on a browser whose progress belonged to
 * the last one (account-sync), which keeps a copy of it first.
 */
export function takeAccountCopy(incoming: ProgressState): boolean {
  if (!hasWindow()) return false;
  const here = serialize(getProgress());
  const was = { unsaved, v1Folded };
  // The version 1 key is the last reader's too: it would merge back in on
  // the next load. The caller has kept a copy of it all.
  let v1: string | null = null;
  try {
    v1 = localStorage.getItem(PROGRESS_V1_KEY);
    localStorage.removeItem(PROGRESS_V1_KEY);
  } catch {}
  v1Merged = false;
  v1Folded = null;
  if (write(normalize(incoming))) return true;
  // Not stored: put the version 1 value back, so nothing of it is lost, and
  // this page view's copy too, or it would go on showing (and next save) the
  // account's as the last reader's.
  try {
    if (v1 !== null) localStorage.setItem(PROGRESS_V1_KEY, v1);
  } catch {}
  memoryRaw = here;
  ({ unsaved, v1Folded } = was);
  cachedRaw = undefined;
  window.dispatchEvent(new Event(CHANGE_EVENT));
  return false;
}

/** Everything this browser has stored, as a downloadable JSON file's text. */
export function exportProgress(now: number = Date.now()): string {
  count("progress_exported");
  return toExportFile(getProgress(), now);
}

/** For tests only. */
export function _resetStoreForTests() {
  memoryRaw = null;
  memoryDevice = null;
  memoryBackup = null;
  storageBroken = false;
  unsaved = false;
  cachedRaw = undefined;
  cachedV1 = undefined;
  cached = EMPTY_PROGRESS;
  cachedNeedsBackup = false;
  cachedNewer = false;
  v1Merged = false;
  v1Folded = null;
}
