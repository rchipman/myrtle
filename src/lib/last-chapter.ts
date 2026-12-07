/**
 * The Bible chapter the reader opened last, for "pick up where you left off"
 * in the My Journey menu. A convenience kept per device, apart from progress
 * (opening a chapter earns nothing and is not exported).
 */
import { useSyncExternalStore } from "react";

export type LastChapter = { href: string; title: string };
const KEY = "myrtle-last-chapter";
const EVENT = "myrtle-last-chapter-change";

let cache: { raw: string | null; value: LastChapter | null } = {
  raw: null,
  value: null,
};

function read(): LastChapter | null {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return null;
  }
  if (raw === cache.raw) return cache.value;
  let value: LastChapter | null = null;
  try {
    const v = raw ? JSON.parse(raw) : null;
    if (
      v &&
      typeof v.href === "string" &&
      v.href.startsWith("/bible/") &&
      typeof v.title === "string"
    )
      value = { href: v.href, title: v.title.slice(0, 120) };
  } catch {
    value = null;
  }
  cache = { raw, value };
  return value;
}

export function recordLastChapter(c: LastChapter) {
  try {
    localStorage.setItem(KEY, JSON.stringify(c));
  } catch {
    return;
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useLastChapter(): LastChapter | null {
  return useSyncExternalStore(subscribe, read, () => null);
}
