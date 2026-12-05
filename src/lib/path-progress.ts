"use client";

import { useSyncExternalStore } from "react";
import type { EraId } from "./story";

/**
 * Where the reader is on The Whole Story path, kept in this browser only
 * (no accounts in v1). The M2 Path engine writes it; until then everyone is at
 * the start.
 */
export type PathProgress = {
  /** The session to open next, 1-based. */
  session: number;
  title: string;
  era: EraId;
  /** True once the reader has finished at least one session. */
  started: boolean;
};

export const PATH_KEY = "myrtle-path";
export const PATH_START: PathProgress = {
  session: 1,
  title: "In the beginning",
  era: "creation",
  started: false,
};

let cached: { raw: string | null; value: PathProgress } | undefined;

function read(): PathProgress {
  const raw = localStorage.getItem(PATH_KEY);
  if (cached?.raw === raw) return cached.value;
  let value = PATH_START;
  try {
    const p = raw ? (JSON.parse(raw) as Partial<PathProgress>) : null;
    if (p && Number.isInteger(p.session) && p.title && p.era)
      value = { ...PATH_START, ...p, started: (p.session ?? 1) > 1 };
  } catch {
    // a corrupt entry means "start again", never a crash
  }
  cached = { raw, value };
  return value;
}

function subscribe(onChange: () => void) {
  const handler = (e: StorageEvent) => e.key === PATH_KEY && onChange();
  window.addEventListener("storage", handler);
  return () => window.removeEventListener("storage", handler);
}

/** Server render and first paint show the start; the browser's value follows. */
export function usePathProgress(): PathProgress {
  return useSyncExternalStore(subscribe, read, () => PATH_START);
}
