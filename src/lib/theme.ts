export type ThemeName = "parchment" | "ink";
export type ThemePreference = ThemeName | "system";
export const THEME_STORAGE_KEY = "myrtle-theme";

/** Runs before paint (inlined in <head>) so the page never flashes the wrong theme. */
export const themeBootScript = `(()=>{try{var p=localStorage.getItem("${THEME_STORAGE_KEY}");var t=p==="parchment"||p==="ink"?p:(matchMedia("(prefers-color-scheme: dark)").matches?"ink":"parchment");document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme="parchment";}})();`;

export function resolveTheme(pref: ThemePreference): ThemeName {
  if (pref !== "system") return pref;
  return typeof window !== "undefined" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "ink"
    : "parchment";
}

export function readPreference(): ThemePreference {
  try {
    const v = localStorage.getItem(THEME_STORAGE_KEY);
    return v === "parchment" || v === "ink" ? v : "system";
  } catch {
    return "system";
  }
}

export function applyPreference(pref: ThemePreference) {
  try {
    if (pref === "system") localStorage.removeItem(THEME_STORAGE_KEY);
    else localStorage.setItem(THEME_STORAGE_KEY, pref);
  } catch {
    /* storage unavailable — theme still applies for this page view */
  }
  document.documentElement.dataset.theme = resolveTheme(pref);
  window.dispatchEvent(new Event(THEME_EVENT));
}

const THEME_EVENT = "myrtle-theme-change";

/** For useSyncExternalStore: notifies on in-page changes, other tabs, and OS scheme changes. */
export function subscribePreference(onChange: () => void) {
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const onScheme = () => {
    if (readPreference() === "system") applyPreference("system");
  };
  window.addEventListener(THEME_EVENT, onChange);
  window.addEventListener("storage", onChange);
  mq.addEventListener("change", onScheme);
  return () => {
    window.removeEventListener(THEME_EVENT, onChange);
    window.removeEventListener("storage", onChange);
    mq.removeEventListener("change", onScheme);
  };
}
