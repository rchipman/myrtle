import { useSyncExternalStore } from "react";

/**
 * Reading Settings ("Aa" panel) store. Per-device, in localStorage under
 * `myrtle-reading`, every access guarded (private mode / blocked storage must
 * never break reading). The theme is not stored here: it lives in `lib/theme.ts`
 * (`myrtle-theme`) and the panel drives that mechanism directly.
 *
 * Settings are applied as data attributes (see tokens.css): on <html> by
 * `readingBootScript` before first paint and on every change, and on a
 * `ReadingSurface` wrapper. Components only ever read the --read-* variables.
 */

export const READING_STORAGE_KEY = "myrtle-reading";

export const FACES = ["serif", "sans", "legible"] as const;
export const SIZES = [1, 2, 3, 4, 5, 6, 7] as const;
export const LEADINGS = ["compact", "normal", "relaxed"] as const;
export const MEASURES = ["narrow", "medium", "wide"] as const;
export const ALIGNS = ["left", "justify"] as const;
export const LAYOUTS = ["scroll", "paged"] as const;
export const UNITS = ["modern", "ancient"] as const;

export type ReadingSettings = {
  face: (typeof FACES)[number];
  size: (typeof SIZES)[number];
  leading: (typeof LEADINGS)[number];
  measure: (typeof MEASURES)[number];
  align: (typeof ALIGNS)[number];
  /** "paged" is stored and exposed as data-read-layout; the paged view itself is a follow-up. */
  layout: (typeof LAYOUTS)[number];
  /** For Then & Now (modern vs. ancient units). Stored only, for now. */
  units: (typeof UNITS)[number];
  dropcaps: boolean;
  /** High contrast → data-contrast="high" on <html>. */
  contrast: boolean;
};

/** Must match the CSS defaults in tokens.css, so "no attributes" equals "defaults". */
export const DEFAULT_SETTINGS: ReadingSettings = {
  face: "serif",
  size: 3,
  leading: "normal",
  measure: "medium",
  align: "left",
  layout: "scroll",
  units: "modern",
  dropcaps: true,
  contrast: false,
};

function pick<T extends string | number>(
  allowed: readonly T[],
  value: unknown,
  fallback: T,
): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

/** Parses a stored value. Anything missing, malformed or out of range falls back, field by field. */
export function parseSettings(raw: string | null | undefined): ReadingSettings {
  if (!raw) return DEFAULT_SETTINGS;
  let v: unknown;
  try {
    v = JSON.parse(raw);
  } catch {
    return DEFAULT_SETTINGS;
  }
  if (typeof v !== "object" || v === null || Array.isArray(v))
    return DEFAULT_SETTINGS;
  const o = v as Record<string, unknown>;
  const d = DEFAULT_SETTINGS;
  return {
    face: pick(FACES, o.face, d.face),
    size: pick(SIZES, o.size, d.size),
    leading: pick(LEADINGS, o.leading, d.leading),
    measure: pick(MEASURES, o.measure, d.measure),
    align: pick(ALIGNS, o.align, d.align),
    layout: pick(LAYOUTS, o.layout, d.layout),
    units: pick(UNITS, o.units, d.units),
    dropcaps: typeof o.dropcaps === "boolean" ? o.dropcaps : d.dropcaps,
    contrast: typeof o.contrast === "boolean" ? o.contrast : d.contrast,
  };
}

export function serializeSettings(s: ReadingSettings): string {
  return JSON.stringify(s);
}

/** The data attributes for a settings object, as [name, value] pairs. */
export function settingsAttributes(
  s: ReadingSettings,
): Array<[string, string]> {
  return [
    ["data-read-face", s.face],
    ["data-read-size", String(s.size)],
    ["data-read-leading", s.leading],
    ["data-read-measure", s.measure],
    ["data-read-align", s.align],
    ["data-read-layout", s.layout],
    ["data-read-units", s.units],
    ["data-read-dropcaps", s.dropcaps ? "on" : "off"],
  ];
}

/** Props for a reading container (not data-contrast, which belongs on <html> with the theme). */
export function surfaceProps(s: ReadingSettings): Record<string, string> {
  return Object.fromEntries(settingsAttributes(s));
}

export function applyToDocument(s: ReadingSettings) {
  const root = document.documentElement;
  for (const [name, value] of settingsAttributes(s))
    root.setAttribute(name, value);
  if (s.contrast) root.setAttribute("data-contrast", "high");
  else root.removeAttribute("data-contrast");
}

const BOOT_ENUMS = {
  face: FACES,
  size: SIZES,
  leading: LEADINGS,
  measure: MEASURES,
  align: ALIGNS,
  layout: LAYOUTS,
  units: UNITS,
};

/**
 * Runs before paint (inlined in <head>, after the theme script) so a reader never
 * sees a flash of the wrong size, face or contrast. Built from the same value
 * lists as parseSettings; stays silent on any error and leaves the CSS defaults.
 */
export const readingBootScript = `(()=>{try{var r=localStorage.getItem(${JSON.stringify(READING_STORAGE_KEY)});if(!r)return;var s=JSON.parse(r);if(!s||typeof s!=="object")return;var d=document.documentElement;var V=${JSON.stringify(BOOT_ENUMS)};for(var k in V){if(V[k].indexOf(s[k])>-1)d.setAttribute("data-read-"+k,String(s[k]));}if(s.dropcaps===false)d.setAttribute("data-read-dropcaps","off");if(s.contrast===true)d.setAttribute("data-contrast","high");}catch(e){}})();`;

/* ---------- store ---------- */

const CHANGE_EVENT = "myrtle-reading-change";

/** Used when storage is unavailable or refuses writes, so changes still apply this page view. */
let memoryRaw: string | null = null;
let storageBroken = false;

let cachedRaw: string | null | undefined;
let cached: ReadingSettings = DEFAULT_SETTINGS;

function readRaw(): string | null {
  if (storageBroken) return memoryRaw;
  try {
    return localStorage.getItem(READING_STORAGE_KEY);
  } catch {
    storageBroken = true;
    return memoryRaw;
  }
}

/** Referentially stable between changes, as useSyncExternalStore requires. */
export function getSettings(): ReadingSettings {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parseSettings(raw);
  }
  return cached;
}

function write(next: ReadingSettings) {
  const raw = serializeSettings(next);
  memoryRaw = raw;
  if (!storageBroken) {
    try {
      localStorage.setItem(READING_STORAGE_KEY, raw);
    } catch {
      storageBroken = true;
    }
  }
  applyToDocument(next);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function updateSettings(patch: Partial<ReadingSettings>) {
  write(parseSettings(serializeSettings({ ...getSettings(), ...patch })));
}

export function resetSettings() {
  write(DEFAULT_SETTINGS);
}

export function subscribeSettings(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key !== null && e.key !== READING_STORAGE_KEY) return;
    applyToDocument(getSettings());
    onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** Defaults on the server and during hydration, the stored values afterwards. */
export function useReadingSettings(): ReadingSettings {
  return useSyncExternalStore(
    subscribeSettings,
    getSettings,
    () => DEFAULT_SETTINGS,
  );
}

/** Null until hydrated, so a surface renders no attributes (and inherits <html>'s) before then. */
export function useReadingSettingsOrNull(): ReadingSettings | null {
  return useSyncExternalStore(subscribeSettings, getSettings, () => null);
}
