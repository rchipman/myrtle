/**
 * The browser side of the progress store: one localStorage value under
 * `myrtle-progress`, every access guarded so private mode or blocked storage
 * never breaks reading (progress then lasts for the page view only).
 *
 * Same shape as lib/reading-settings.ts: a referentially stable snapshot for
 * useSyncExternalStore, a change event for this tab and the storage event for
 * other tabs. Nothing here imports React; the hooks live in hooks.ts.
 *
 * If the stored value can't be read at all, the reader starts fresh and the
 * old value is copied to `myrtle-progress-corrupt` before anything overwrites
 * it, so it can still be recovered by hand.
 */
import { count, currentText } from "@/lib/analytics";
import { localDay, type Day } from "./dates";
import {
  EMPTY_PROGRESS,
  echoId,
  PROGRESS_KEY,
  mergeProgress,
  isSiteHref,
  normalize,
  parseStored,
  serialize,
  toExportFile,
  type AnswerRecord,
  type ChapterRecord,
  type ChapterWay,
  type EchoRecord,
  type MarkRecord,
  type MilestoneRecord,
  type ProgressState,
  type ReadRecord,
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
const CHANGE_EVENT = "myrtle-progress-change";

let memoryRaw: string | null = null;
let storageBroken = false;
/** The last write didn't fit: this page view's copy is newer than the store's. */
let unsaved = false;
let cachedRaw: string | null | undefined;
let cached: ProgressState = EMPTY_PROGRESS;
let cachedCorrupt = false;

const hasWindow = () => typeof window !== "undefined";

function readRaw(): string | null {
  if (storageBroken || unsaved || !hasWindow()) return memoryRaw;
  try {
    return localStorage.getItem(PROGRESS_KEY);
  } catch {
    storageBroken = true;
    return memoryRaw;
  }
}

/** The reader's progress. Referentially stable between changes. Empty on the server. */
export function getProgress(): ProgressState {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    const parsed = parseStored(raw);
    cached = parsed.state;
    cachedCorrupt = parsed.corrupt;
  }
  return cached;
}

/** A full store refuses one write; the next may fit, so it doesn't latch. */
const isQuotaError = (e: unknown) =>
  e instanceof DOMException &&
  (e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED");

/** Saves `next`. False when the browser didn't keep it (it lasts for this page view). */
function write(next: ProgressState): boolean {
  if (!hasWindow()) return false;
  getProgress();
  const raw = serialize(next);
  memoryRaw = raw;
  let saved = false;
  if (!storageBroken) {
    try {
      if (cachedCorrupt && cachedRaw) {
        if (localStorage.getItem(CORRUPT_BACKUP_KEY) === null)
          localStorage.setItem(CORRUPT_BACKUP_KEY, cachedRaw);
      }
      localStorage.setItem(PROGRESS_KEY, raw);
      saved = true;
    } catch (e) {
      if (!isQuotaError(e)) storageBroken = true;
    }
    unsaved = !saved;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
  return saved;
}

function update(fn: (s: ProgressState) => ProgressState) {
  write(fn(getProgress()));
}

/**
 * The last thing opened, for a Continue link: only when its link stays on
 * this site, whatever an imported file claimed.
 */
export function lastViewedOnSite(
  p: ProgressState | null | undefined,
): ViewRecord | null {
  const last = p?.lastViewed;
  if (!last || !hasWindow()) return null;
  return isSiteHref(last.href, window.location.origin) ? last : null;
}

/** False once the browser has refused to store progress (private mode, blocked or full storage). */
export function progressIsSaved(): boolean {
  return !storageBroken && !unsaved;
}

export function subscribeProgress(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === PROGRESS_KEY) onChange();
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
 * per local day is kept, so calling it again the same day changes nothing.
 * Returns true if this was the first credit for the idea ever.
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
  const same = (r: ReadRecord) => r.idea === idea && r.session === session;
  if (s.reads.some((r) => same(r) && r.day === day)) return false;
  const first = !s.reads.some(same);
  update((p) => ({
    ...p,
    reads: [...p.reads, { idea, book, ...(session && { session }), at, day }],
  }));
  return first;
}

/** Records one answer to one quiz question. Every answer is kept. */
export function recordQuizAnswer(
  answer: Omit<AnswerRecord, "at" | "day"> & { at?: number },
) {
  const at = answer.at ?? Date.now();
  const record: AnswerRecord = { ...answer, at, day: localDay(at) };
  update((p) => ({ ...p, answers: [...p.answers, record] }));
}

/** Records one sitting of a milestone review, passed or not. */
export function recordMilestoneReview(
  sitting: Omit<MilestoneRecord, "at" | "day"> & { at?: number },
) {
  const at = sitting.at ?? Date.now();
  const record: MilestoneRecord = { ...sitting, at, day: localDay(at) };
  update((p) => ({ ...p, milestones: [...p.milestones, record] }));
  if (record.milestone.startsWith("test:"))
    count("book_test_taken", { passed: isPass(record) });
}

/**
 * Saves the reader's private note for a Path session (the latest replaces the
 * last; at most 2000 characters, longer text is cut).
 */
export function saveReflection(
  session: string,
  text: string,
  at: number = Date.now(),
  prompt?: string,
) {
  const record: ReflectionRecord = {
    session,
    text: text.slice(0, 2000),
    at,
    day: localDay(at),
    ...(prompt ? { prompt: prompt.slice(0, 500) } : {}),
  };
  update((p) => normalize({ ...p, reflections: [...p.reflections, record] }));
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
  update((p) => normalize({ ...p, chapters: [...p.chapters, record] }));
  if (read)
    count("chapter_finished", { how: how ?? "marked", text: currentText() });
}

/**
 * Takes an idea's card without its questions: an Explorer card (Rob,
 * 2026-12-12). Answering them later turns it gold; a second take is ignored.
 */
export function takeCard(idea: string, at: number = Date.now()) {
  const record: TakeRecord = { idea, at, day: localDay(at) };
  update((p) => normalize({ ...p, takes: [...p.takes, record] }));
}

/**
 * Adds time spent listening or in Watch mode to the day's total (the usage
 * awards). Called in small slices while it runs (`useTimeSpent`).
 */
export function addUseTime(
  kind: TimeUse,
  secs: number,
  at: number = Date.now(),
) {
  const whole = Math.round(secs);
  if (whole <= 0) return;
  const day = localDay(at);
  update((p) => {
    const prev = p.uses.find((u) => u.kind === kind && u.day === day);
    const had = prev && "secs" in prev ? prev.secs : 0;
    const rest = p.uses.filter((u) => u !== prev);
    return {
      ...p,
      uses: [...rest, { kind, secs: Math.min(86_400, had + whole), at, day }],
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
  update((p) => ({
    ...p,
    uses: [...p.uses, { kind, key, at, day: localDay(at) }],
  }));
}

/** Explorer or Scholar, from now on (switching changes no records). */
export function setMode(mode: ReaderMode, at: number = Date.now()) {
  update((p) => normalize({ ...p, mode: { mode, at } }));
}

/** A fresh mark id: short, random, lower-case. */
export const newMarkId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) =>
    (b % 36).toString(36),
  ).join("");

/**
 * Saves a highlight, note or saved verse (a new mark, or an edit of one by
 * its id). An empty note is left out.
 */
export function saveMark(
  mark: Omit<MarkRecord, "at" | "day" | "gone">,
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
  update((p) => normalize({ ...p, marks: [...p.marks, record] }));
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
  update((p) => normalize({ ...p, marks: [...p.marks, record] }));
}

/** Keeps an echo, or edits its note (an empty note is left out). */
export function saveEcho(
  echo: Omit<EchoRecord, "at" | "day" | "gone">,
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
  const was = (getProgress().echoes ?? [])
    .filter((e) => echoId(e) === echoId(record))
    .sort((x, y) => x.at - y.at)
    .at(-1);
  const kept = !!was && !was.gone;
  update((p) => normalize({ ...p, echoes: [...(p.echoes ?? []), record] }));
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
  update((p) => normalize({ ...p, echoes: [...(p.echoes ?? []), record] }));
}

/** Remembers the page the reader opened last, for "Continue where you left off". */
export function recordView(view: Omit<ViewRecord, "at"> & { at?: number }) {
  const at = view.at ?? Date.now();
  const prev = getProgress().lastViewed;
  if (prev && prev.href === view.href && at - prev.at < 60_000) return;
  update((p) => ({ ...p, lastViewed: { ...view, at } }));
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
  const fresh = keys.filter((k) => !(k in s.seen));
  if (fresh.length === 0) return;
  update((p) => ({
    ...p,
    seen: { ...p.seen, ...Object.fromEntries(fresh.map((k) => [k, at])) },
  }));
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
  serialize({ ...p, seen: {}, lastViewed: null });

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

/** Adds an imported copy to what's here (records are combined, nothing is lost). */
export function combineProgress(incoming: ProgressState): ImportOutcome {
  const out = importWith((p) => mergeProgress(p, incoming));
  if (out !== "no-room") count("progress_imported", { how: "combine" });
  return out;
}

/** Replaces this browser's progress with an imported copy. */
export function replaceProgress(incoming: ProgressState): ImportOutcome {
  const out = importWith(() => normalize(incoming));
  if (out !== "no-room") count("progress_imported", { how: "replace" });
  return out;
}

/**
 * What Undo import did: `undone`; `none` with no import to undo; `changed`
 * when progress has moved on since the import (here or in another tab), so
 * putting the old copy back would lose it; `not-saved` when the browser
 * refused the old copy (it lasts for this page view, and Undo can run again).
 */
export type UndoOutcome = "undone" | "none" | "changed" | "not-saved";

/** Puts back the progress from before the last import. */
export function undoImport(): UndoOutcome {
  if (!hasWindow()) return "none";
  const backup = readBackup();
  if (!backup) return "none";
  if (work(getProgress()) !== backup.after) return "changed";
  if (!write(parseStored(backup.before).state)) return "not-saved";
  clearBackup();
  return "undone";
}

/** Everything this browser has stored, as a downloadable JSON file's text. */
export function exportProgress(now: number = Date.now()): string {
  count("progress_exported");
  return toExportFile(getProgress(), now);
}

/** For tests only. */
export function _resetStoreForTests() {
  memoryRaw = null;
  memoryBackup = null;
  storageBroken = false;
  unsaved = false;
  cachedRaw = undefined;
  cached = EMPTY_PROGRESS;
  cachedCorrupt = false;
}
