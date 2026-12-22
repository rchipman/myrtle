"use client";
/**
 * The screen stays on while something plays (keep-screen-on, Rob, 2026-12-22:
 * "can we add a dont go to screensave option in narration mode and watch
 * mode?"). The Screen Wake Lock API: taken while `active` and the reader's
 * switch is on, released when either ends or the page goes, and taken again
 * when the page comes back to view (the browser drops the lock when it hides).
 * Silent where the API is missing or refuses.
 */
import { useEffect } from "react";
import { useKeepScreenOn as useSwitch } from "@/lib/prefs";

type Lock = { release: () => Promise<void> };
export type WakeLock = { request: (type: "screen") => Promise<Lock> };
type Page = Pick<
  Document,
  "visibilityState" | "addEventListener" | "removeEventListener"
>;

/** Holds a screen lock until the returned function is called. */
export function holdScreen(wake: WakeLock | undefined, page: Page): () => void {
  if (!wake) return () => {};
  let lock: Lock | null = null;
  let gone = false;
  const take = () => {
    if (gone || page.visibilityState !== "visible") return;
    wake
      .request("screen")
      .then((l) => {
        // gone, or a faster request already holds one: this one lets go
        if (gone || lock) void l.release().catch(() => {});
        else lock = l;
      })
      .catch(() => {});
  };
  // the browser lets the lock go when the page hides: ask again on return
  const back = () => {
    lock = null;
    take();
  };
  take();
  page.addEventListener("visibilitychange", back);
  return () => {
    gone = true;
    page.removeEventListener("visibilitychange", back);
    void lock?.release().catch(() => {});
    lock = null;
  };
}

export function useKeepScreenOn(active: boolean) {
  const allowed = useSwitch();
  const on = active && allowed;
  useEffect(() => {
    if (!on) return;
    return holdScreen(
      (navigator as unknown as { wakeLock?: WakeLock }).wakeLock,
      document,
    );
  }, [on]);
}
