/**
 * How the reader likes to travel, per device, in localStorage under
 * `myrtle-prefs`: guided Path or free explore, and how familiar they are with
 * the Bible. Same shape as lib/reading-settings.ts: every access guarded, a
 * referentially stable snapshot for useSyncExternalStore, a change event for
 * this tab and the storage event for other tabs.
 *
 * Nothing here locks anything: the mode only decides what the Continue pill
 * offers and whether the Path's "start here?" bridge shows; familiarity
 * "new" opens the "Go deeper" layer by default.
 *
 * The reader's name (Rob, 2026-12-07) is optional, asked once after the first
 * award, and lives only here on the device: it is never sent anywhere and is
 * not in the progress file. Used sparingly: awards, quiz intros, the badge.
 */
import { useSyncExternalStore } from "react";

import { PREFS_KEY } from "./ai-art";

export { PREFS_KEY };

export const MODES = ["path", "explore"] as const;
export const FAMILIARITY = ["new", "basics", "well"] as const;
export type Mode = (typeof MODES)[number];
export type Familiarity = (typeof FAMILIARITY)[number];

/** Marked words: plain text, underlined, or underlined with their glyphs. */
export type Marks = "none" | "underline" | "icons";

export type Prefs = {
  mode: Mode | null;
  familiarity: Familiarity | null;
  /** When the reader made a choice (ms since epoch), or null if never. */
  chosenAt: number | null;
  /** When the reader closed the first-visit panel without choosing. */
  dismissedAt: number | null;
  /** What to call the reader, or null if they'd rather not say. */
  name: string | null;
  /**
   * Which AI-assisted illustrations show (Rob's family, 2026-12-07; three
   * ways, Rob, 2026-12-07): "all"; "sketches", only the unfinished faceless
   * stand-ins (placeholder portraits, era covers), so the finished portraits,
   * scenes and marks hide; or "off", openly licensed art only, with AI slots
   * falling back to a kind icon, the hatched slot or a Commons twin.
   */
  aiArt: AiArt;
  /**
   * Hide artworks with nudity (Rob, 2026-12-08). Historical art shows as it
   * is by default; when this is on, each picture tagged `nudity: true` is
   * swapped for its `swap` (usually a crop of the same work). Off by default.
   */
  hideNudity: boolean;
  /**
   * How glossary names and Then & Now words are marked in the text, each with
   * its card (Rob, 2026-12-08: everywhere "as a rule", and "the decorations
   * setting should be, none, underline, underline + icons"). Icons by default.
   */
  marks: Marks;
};

export const AI_ART = ["all", "sketches", "off"] as const;
export type AiArt = (typeof AI_ART)[number];

export const DEFAULT_PREFS: Prefs = Object.freeze({
  mode: null,
  familiarity: null,
  chosenAt: null,
  dismissedAt: null,
  name: null,
  aiArt: "all",
  hideNudity: false,
  marks: "icons",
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
    mode: pick(MODES, o.mode),
    familiarity: pick(FAMILIARITY, o.familiarity),
    chosenAt: time(o.chosenAt),
    dismissedAt: time(o.dismissedAt),
    name: cleanName(o.name),
    // false is the old two-way "off"
    aiArt: o.aiArt === false ? "off" : (pick(AI_ART, o.aiArt) ?? "all"),
    hideNudity: o.hideNudity === true,
    marks:
      o.marks === "none" || o.marks === "underline" || o.marks === "icons"
        ? o.marks
        : "icons",
  };
}

/**
 * True once the reader has picked a way to read or closed the first-visit
 * panel. Picking only how well they know the Bible keeps the panel open.
 */
export const hasAnswered = (p: Prefs) =>
  p.mode !== null || p.dismissedAt !== null;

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

/** Sets mode and/or familiarity; either counts as a choice. */
export function choosePrefs(
  patch: Partial<Pick<Prefs, "mode" | "familiarity">>,
  at: number = Date.now(),
) {
  write(parsePrefs(JSON.stringify({ ...getPrefs(), ...patch, chosenAt: at })));
}

/** Closes the first-visit panel without choosing anything. */
export function dismissFirstVisit(at: number = Date.now()) {
  write({ ...getPrefs(), dismissedAt: at });
}

/** Sets or clears the reader's name. */
export function setName(name: string | null) {
  write({ ...getPrefs(), name: cleanName(name) });
}

/** Sets which AI-assisted art shows, at once, on every page. */
export function setAiArt(v: AiArt) {
  write({ ...getPrefs(), aiArt: v });
  applyAiArt(v);
}

/** The root attribute the CSS keys on (see globals.css, "AI art off"). */
function applyAiArt(v: AiArt) {
  if (typeof document === "undefined") return;
  if (v === "all") delete document.documentElement.dataset.aiArt;
  else document.documentElement.dataset.aiArt = v;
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

/** Which AI-assisted art shows ("all" on the server and before hydration). */
export function useAiArt(): AiArt {
  return usePrefs()?.aiArt ?? "all";
}

/** Whether artworks with nudity are swapped (false on the server and before hydration). */
export function useHideNudity(): boolean {
  return usePrefs()?.hideNudity ?? false;
}

/** How glossary words are marked ("icons" on the server and before hydration). */
export function useMarks(): Marks {
  return usePrefs()?.marks ?? "icons";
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
