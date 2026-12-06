"use client";

import { useSyncExternalStore } from "react";

/**
 * Which "Did you know?" cards the reader has hidden, kept in this browser only.
 * Storage can be missing, full, blocked or corrupt; every access is guarded and
 * a failure just means "nothing hidden".
 */
export const DYK_KEY = "myrtle-dyk-dismissed";

const NONE: ReadonlySet<string> = new Set();
const listeners = new Set<() => void>();
let cached: { raw: string | null; value: ReadonlySet<string> } | undefined;

function rawValue(): string | null {
  try {
    return localStorage.getItem(DYK_KEY);
  } catch {
    return null;
  }
}

function read(): ReadonlySet<string> {
  const raw = rawValue();
  if (cached?.raw === raw) return cached.value;
  let value = NONE;
  try {
    const ids: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(ids))
      value = new Set(ids.filter((x): x is string => typeof x === "string"));
  } catch {
    // corrupt entry: show cards again rather than crash
  }
  cached = { raw, value };
  return value;
}

function subscribe(onChange: () => void) {
  const handler = (e: StorageEvent) => e.key === DYK_KEY && onChange();
  listeners.add(onChange);
  window.addEventListener("storage", handler);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", handler);
  };
}

/** Hides a card from now on. Still hides it for this visit if storage fails. */
export function dismissFact(id: string) {
  const next = [...read(), id];
  try {
    localStorage.setItem(DYK_KEY, JSON.stringify(next));
  } catch {
    cached = { raw: cached?.raw ?? null, value: new Set(next) };
  }
  listeners.forEach((l) => l());
}

/** The hidden card ids, or null during the server render and first paint. */
export function useDismissedFacts(): ReadonlySet<string> | null {
  return useSyncExternalStore(subscribe, read, () => null);
}
