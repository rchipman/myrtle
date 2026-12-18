/**
 * The reader's Bible translation, BSB or KJV, for every Bible text on the site
 * that has both: the chapter reader, the "Read the full passage" expanders,
 * and whole-verse quotes (Rob, 2026-12-06). Quotes that are excerpts of one
 * version stay in that version. Stored per device; `data-bible` on <html>
 * drives the CSS (`.tr-pair` in globals.css), so nothing flashes.
 */
import { count } from "@/lib/analytics";

export type BibleTranslation = "BSB" | "KJV";
export const TRANSLATION_STORAGE_KEY = "myrtle-translation";
const EVENT = "myrtle-translation-change";

/** Runs before paint (inlined in <head>). */
export const translationBootScript = `(()=>{try{if(localStorage.getItem("${TRANSLATION_STORAGE_KEY}")==="KJV")document.documentElement.dataset.bible="KJV";}catch(e){}})();`;

export function readTranslation(): BibleTranslation {
  try {
    return localStorage.getItem(TRANSLATION_STORAGE_KEY) === "KJV"
      ? "KJV"
      : "BSB";
  } catch {
    return "BSB";
  }
}

export function applyTranslation(t: BibleTranslation) {
  if (t !== readTranslation()) count("translation_switched", { to: t });
  try {
    if (t === "BSB") localStorage.removeItem(TRANSLATION_STORAGE_KEY);
    else localStorage.setItem(TRANSLATION_STORAGE_KEY, t);
  } catch {
    /* storage unavailable: it still applies for this page view */
  }
  if (t === "KJV") document.documentElement.dataset.bible = "KJV";
  else delete document.documentElement.dataset.bible;
  window.dispatchEvent(new Event(EVENT));
}

/** For useSyncExternalStore: in-page changes and other tabs. */
export function subscribeTranslation(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key !== TRANSLATION_STORAGE_KEY) return;
    applyTranslation(readTranslation());
  };
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}
