import { useSyncExternalStore } from "react";
import {
  DEFAULT_SETTINGS,
  getSettings,
  subscribeSettings,
  type ReadingSettings,
} from "./reading-settings";

// Hooks live apart from the store so the server layout can import the boot
// script without pulling React client APIs into a Server Component.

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
