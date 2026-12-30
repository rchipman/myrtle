/**
 * The reader's settings, per device, in localStorage under `myrtle-prefs`:
 * whether the welcome has been answered, pictures, marks and their name.
 * Same shape as lib/reading-settings.ts: every access guarded, a
 * referentially stable snapshot for useSyncExternalStore, a change event for
 * this tab and the storage event for other tabs.
 *
 * Nothing here locks anything. The old "guided path or explore" mode is
 * retired (Rob, 2026-12-08): the welcome offers ways in as actions, and
 * Continue follows what the reader last opened. Familiarity is kept but
 * nothing asks it.
 *
 * The reader's name (Rob, 2026-12-07) is optional, asked once after the first
 * award, and lives only here on the device: it is never sent anywhere and is
 * not in the progress file. Used sparingly: awards, quiz intros, the badge.
 */
import { useSyncExternalStore } from "react";

import { PREFS_KEY } from "./ai-art";

export { PREFS_KEY };

export const FAMILIARITY = ["new", "basics", "well"] as const;
export type Familiarity = (typeof FAMILIARITY)[number];

/** Marked words: plain text, underlined, or underlined with their glyphs. */
export type Marks = "none" | "underline" | "icons";

export type Prefs = {
  /**
   * How many times the welcome has risen (Rob, 2026-12-08: ask at most
   * twice). The old stored "path"/"explore" way to read is retired: what the
   * reader is doing feeds Continue instead, so nothing reads it.
   */
  welcomeShown: number;
  familiarity: Familiarity | null;
  /** When the reader answered the welcome (ms since epoch), or null if never. */
  chosenAt: number | null;
  /** When the reader closed the first-visit panel without choosing. */
  dismissedAt: number | null;
  /** What to call the reader, or null if they'd rather not say. */
  name: string | null;
  /**
   * Whether the AI-assisted sketches show (Rob's family, 2026-12-07: some
   * people don't like AI art). "on", the default, or "off": openly licensed
   * art only, with AI slots falling back to a kind icon, the hatched slot or
   * a Commons twin. Two ways since 2026-12-09, when the finished Pro
   * paintings were retired and only the sketches were left (Rob: "remove
   * the pro ai ... and toggling work"); the old "all" and "sketches" read
   * as "on".
   */
  aiArt: AiArt;
  /**
   * Hide artworks with nudity (Rob, 2026-12-08). Historical art shows as it
   * is by default; when this is on, each picture tagged `nudity: true` is
   * swapped for its `swap` (usually a crop of the same work). Off by default.
   */
  hideNudity: boolean;
  /**
   * The note above a hard chapter, and the pause before one in the
   * read-along's autoplay (Rob, 2026-12-09: "address it for today's
   * audience, but let the reader decide"). On by default.
   */
  hardNotes: boolean;
  /**
   * How glossary names and Then & Now words are marked in the text, each with
   * its card (Rob, 2026-12-08: everywhere "as a rule", and "the decorations
   * setting should be, none, underline, underline + icons"). Icons by default.
   */
  marks: Marks;
  /**
   * The portrait the reader chose from the levels reached (Rob, 2026-12-12),
   * or null for their level's first. Never a portrait of Jesus or of God:
   * no level offers one.
   */
  portrait: string | null;
  /** The highest level whose new portraits the reader has been shown. */
  levelSeen: number;
  /**
   * A Path stop read aloud marks the part being read and keeps it in view
   * (Rob, 2026-12-20: "optional, can be turned off"). On by default.
   */
  followAlong: boolean;
  /**
   * What a narrated Path stop includes (narration-options, Rob, 2026-12-22):
   * the pictures described (and shown full screen), the asides (the world
   * around the story, the spotlight), and the narrator's captions over the
   * slide. Each on by default.
   */
  pictureTalk: boolean;
  asides: boolean;
  /** Each question, its choices and the answer's why, read aloud
   * (questions-read-aloud; on unless the reader turns it off). */
  readQuestions: boolean;
  captions: boolean;
  /** The screen stays on while something is read aloud or the Atlas watches. */
  keepScreenOn: boolean;
  /** The Awards page shows only what is earned (awards-hide-unearned; Rob,
   * 2026-12-29). Off by default. */
  hideUnearned: boolean;
  /** The reader has been shown these choices at a narrated path (the time). */
  narrationOptionsSeen: number;
};

export const AI_ART = ["on", "off"] as const;
export type AiArt = (typeof AI_ART)[number];

export const DEFAULT_PREFS: Prefs = Object.freeze({
  welcomeShown: 0,
  familiarity: null,
  chosenAt: null,
  dismissedAt: null,
  name: null,
  aiArt: "on",
  hideNudity: false,
  hardNotes: true,
  marks: "icons",
  portrait: null,
  levelSeen: 0,
  followAlong: true,
  pictureTalk: true,
  asides: true,
  readQuestions: true,
  captions: true,
  keepScreenOn: true,
  hideUnearned: false,
  narrationOptionsSeen: 0,
}) as Prefs;

/** Longest name kept; anything longer is cut. */
export const NAME_MAX = 30;

/**
 * A name as typed, made safe to show: control and text-direction override
 * characters dropped (joiners kept, for scripts and emoji that need them), spaces
 * collapsed, trimmed and cut to NAME_MAX. Empty means no name.
 */
export function cleanName(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const s = Array.from(
    v
      .replace(/[\p{Cc}\u202A-\u202E\u2066-\u2069]/gu, " ")
      .replace(/\s+/g, " ")
      .trim(),
  )
    .slice(0, NAME_MAX)
    .join("")
    .trim();
  return s || null;
}

const pick = <T extends string>(allowed: readonly T[], v: unknown) =>
  allowed.includes(v as T) ? (v as T) : null;
const time = (v: unknown) =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null;

/** Parses a stored value field by field; anything malformed falls back to "not chosen". */
export function parsePrefs(raw: string | null | undefined): Prefs {
  if (!raw) return DEFAULT_PREFS;
  let v: unknown;
  try {
    v = JSON.parse(raw);
  } catch {
    return DEFAULT_PREFS;
  }
  if (typeof v !== "object" || v === null || Array.isArray(v))
    return DEFAULT_PREFS;
  const o = v as Record<string, unknown>;
  return {
    welcomeShown:
      typeof o.welcomeShown === "number" && o.welcomeShown >= 0
        ? Math.min(9, Math.floor(o.welcomeShown))
        : 0,
    familiarity: pick(FAMILIARITY, o.familiarity),
    chosenAt: time(o.chosenAt),
    dismissedAt: time(o.dismissedAt),
    name: cleanName(o.name),
    // false is the first two-way "off"; "all" and "sketches" were the
    // three-way setting's, both "on" now
    aiArt: o.aiArt === false || o.aiArt === "off" ? "off" : "on",
    hideNudity: o.hideNudity === true,
    hardNotes: o.hardNotes !== false,
    marks:
      o.marks === "none" || o.marks === "underline" || o.marks === "icons"
        ? o.marks
        : "icons",
    portrait:
      typeof o.portrait === "string" && /^[a-z0-9-]{1,80}$/.test(o.portrait)
        ? o.portrait
        : null,
    levelSeen:
      typeof o.levelSeen === "number" && o.levelSeen >= 0
        ? Math.min(99, Math.floor(o.levelSeen))
        : 0,
    followAlong: o.followAlong !== false,
    pictureTalk: o.pictureTalk !== false,
    asides: o.asides !== false,
    readQuestions: o.readQuestions !== false,
    captions: o.captions !== false,
    keepScreenOn: o.keepScreenOn !== false,
    hideUnearned: o.hideUnearned === true,
    narrationOptionsSeen:
      typeof o.narrationOptionsSeen === "number" && o.narrationOptionsSeen > 0
        ? o.narrationOptionsSeen
        : 0,
  };
}

/** The welcome asks at most this many times before counting as closed. */
export const WELCOME_TIMES = 2;

/**
 * True once the reader has taken one of the welcome's ways in, closed it, or
 * let it rise WELCOME_TIMES times without answering. (A choice stored before
 * the retired mode setting has its chosenAt, so it still counts.)
 */
export const hasAnswered = (p: Prefs) =>
  p.chosenAt !== null ||
  p.dismissedAt !== null ||
  p.welcomeShown >= WELCOME_TIMES;

/* ---------- store ---------- */

const CHANGE_EVENT = "myrtle-prefs-change";
let memoryRaw: string | null = null;
let storageBroken = false;
let cachedRaw: string | null | undefined;
let cached: Prefs = DEFAULT_PREFS;

function readRaw(): string | null {
  if (storageBroken || typeof window === "undefined") return memoryRaw;
  try {
    return localStorage.getItem(PREFS_KEY);
  } catch {
    storageBroken = true;
    return memoryRaw;
  }
}

export function getPrefs(): Prefs {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parsePrefs(raw);
  }
  return cached;
}

function write(next: Prefs) {
  const raw = JSON.stringify(next);
  memoryRaw = raw;
  if (!storageBroken) {
    try {
      localStorage.setItem(PREFS_KEY, raw);
    } catch {
      storageBroken = true;
    }
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** The reader took one of the welcome's ways in. */
export function answerWelcome(at: number = Date.now()) {
  write({ ...getPrefs(), chosenAt: at });
}

/** The welcome rose once more; the WELCOME_TIMES-th time counts as closing it. */
export function countWelcome() {
  const p = getPrefs();
  write({ ...p, welcomeShown: p.welcomeShown + 1 });
}

/** Closes the first-visit panel without choosing anything. */
export function dismissFirstVisit(at: number = Date.now()) {
  write({ ...getPrefs(), dismissedAt: at });
}

/** Sets or clears the reader's name. */
export function setName(name: string | null) {
  write({ ...getPrefs(), name: cleanName(name) });
}

/** Sets the reader's portrait (null: their level's first). */
export function setPortrait(id: string | null) {
  write({ ...getPrefs(), portrait: id });
}

/** Notes that the reader has seen a level's new portraits. */
export function setLevelSeen(level: number) {
  write({ ...getPrefs(), levelSeen: Math.max(getPrefs().levelSeen, level) });
}

/** Sets which AI-assisted art shows, at once, on every page. */
export function setAiArt(v: AiArt) {
  write({ ...getPrefs(), aiArt: v });
  applyAiArt(v);
}

/** The root attribute the CSS keys on (see globals.css, "AI art off"). */
function applyAiArt(v: AiArt) {
  if (typeof document === "undefined") return;
  if (v === "off") document.documentElement.dataset.aiArt = "off";
  else delete document.documentElement.dataset.aiArt;
}

/** Hides or shows artworks with nudity, at once, on every page. */
export function setHideNudity(v: boolean) {
  write({ ...getPrefs(), hideNudity: v });
  applyHideNudity(v);
}

/** The root attribute the CSS keys on (see globals.css, "Hide artworks with nudity"). */
function applyHideNudity(v: boolean) {
  if (typeof document === "undefined") return;
  if (v) document.documentElement.dataset.nudity = "hide";
  else delete document.documentElement.dataset.nudity;
}

/** Shows or hides the notes on hard chapters, at once, on every page. */
export function setHardNotes(v: boolean) {
  write({ ...getPrefs(), hardNotes: v });
  applyHardNotes(v);
}

/** Whether the notes on hard chapters are on, outside React. */
export function hardNotesOn(): boolean {
  return getPrefs().hardNotes;
}

/** The root attribute the CSS keys on (see globals.css, "Hard chapters"). */
function applyHardNotes(v: boolean) {
  if (typeof document === "undefined") return;
  if (v) delete document.documentElement.dataset.hardNotes;
  else document.documentElement.dataset.hardNotes = "off";
}

/** Turns follow along on a Path stop read aloud on or off. */
export function setFollowAlong(v: boolean) {
  write({ ...getPrefs(), followAlong: v });
}

/** Turns the narrated pictures (their parts and full screen view) on or off. */
export function setPictureTalk(v: boolean) {
  write({ ...getPrefs(), pictureTalk: v });
}

/** Turns the narrated asides (the world, the spotlight) on or off. */
export function setAsides(v: boolean) {
  write({ ...getPrefs(), asides: v });
}

/** Turns the questions read aloud on or off. */
export function setReadQuestions(v: boolean) {
  write({ ...getPrefs(), readQuestions: v });
}

/** Turns the narrator's captions over a slide on or off. */
export function setCaptions(v: boolean) {
  write({ ...getPrefs(), captions: v });
}

/** Turns keeping the screen on while listening or watching on or off. */
export function setKeepScreenOn(v: boolean) {
  write({ ...getPrefs(), keepScreenOn: v });
}

/** Hides or shows the awards not earned yet on the Awards page. */
export function setHideUnearned(v: boolean) {
  write({ ...getPrefs(), hideUnearned: v });
}

/** The reader has seen the narration's choices; it asks no more. */
export function markNarrationOptionsSeen() {
  if (getPrefs().narrationOptionsSeen > 0) return;
  write({ ...getPrefs(), narrationOptionsSeen: Date.now() });
}

/** Changes how glossary words are marked, at once, on every page. */
export function setMarks(v: Marks) {
  write({ ...getPrefs(), marks: v });
  applyMarks(v);
}

/** The root attribute the CSS keys on (see globals.css, "Marked words"). */
function applyMarks(v: Marks) {
  if (typeof document === "undefined") return;
  if (v === "icons") delete document.documentElement.dataset.marks;
  else document.documentElement.dataset.marks = v;
}

export function subscribePrefs(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === PREFS_KEY) {
      applyAiArt(getPrefs().aiArt);
      applyHideNudity(getPrefs().hideNudity);
      applyHardNotes(getPrefs().hardNotes);
      applyMarks(getPrefs().marks);
      onChange();
    }
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** The reader's prefs, or null on the server and during hydration. */
export function usePrefs(): Prefs | null {
  return useSyncExternalStore(subscribePrefs, getPrefs, () => null);
}

/** Whether the AI sketches show ("on" on the server and before hydration). */
export function useAiArt(): AiArt {
  return usePrefs()?.aiArt ?? "on";
}

/** Whether artworks with nudity are swapped (false on the server and before hydration). */
export function useHideNudity(): boolean {
  return usePrefs()?.hideNudity ?? false;
}

/** Whether the notes on hard chapters show (true on the server and before hydration). */
export function useHardNotes(): boolean {
  return usePrefs()?.hardNotes ?? true;
}

/** How glossary words are marked ("icons" on the server and before hydration). */
export function useMarks(): Marks {
  return usePrefs()?.marks ?? "icons";
}

/** Whether a stop read aloud follows along (true on the server and before hydration). */
export function useFollowAlong(): boolean {
  return usePrefs()?.followAlong ?? true;
}

/** Whether narrated pictures are told (true on the server and before hydration). */
export function usePictureTalk(): boolean {
  return usePrefs()?.pictureTalk ?? true;
}

/** Whether narrated asides are read (true on the server and before hydration). */
export function useAsides(): boolean {
  return usePrefs()?.asides ?? true;
}

/** Whether questions are read aloud (true on the server and before hydration). */
export function useReadQuestions(): boolean {
  return usePrefs()?.readQuestions ?? true;
}

/** Whether the narrator's captions show (true on the server and before hydration). */
export function useCaptions(): boolean {
  return usePrefs()?.captions ?? true;
}

/** Whether the screen is kept on while listening or watching (true on the server and before hydration). */
export function useKeepScreenOn(): boolean {
  return usePrefs()?.keepScreenOn ?? true;
}

/** Whether awards not earned yet are hidden (false on the server and before hydration). */
export function useHideUnearned(): boolean {
  return usePrefs()?.hideUnearned ?? false;
}

/** When the reader was shown the narration's choices, 0 if never (and on the server). */
export function useNarrationOptionsSeen(): number {
  return usePrefs()?.narrationOptionsSeen ?? 0;
}

/** The reader's name, or null if not given (and on the server). */
export function useReaderName(): string | null {
  return usePrefs()?.name ?? null;
}

/** For tests only. */
export function _resetPrefsForTests() {
  memoryRaw = null;
  storageBroken = false;
  cachedRaw = undefined;
  cached = DEFAULT_PREFS;
}
