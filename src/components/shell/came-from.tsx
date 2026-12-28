"use client";
import { useEffect, useState } from "react";

/**
 * Where a page was opened from, so its close button goes back there rather
 * than to a fixed place (Rob, 2026-12-06: a key idea opened from the opened
 * book's last spread closed onto the whole-book page). Each in-app link
 * clicked records the page and spread it was clicked on; a run of key-idea
 * cards keeps the place the first was opened from, and so does an idea a
 * reader comes back to from the Bible (ReturnFrame, path/return-bar.tsx).
 */
const KEY = "myrtle:came-from";
const CARD = /^\/read\/[^/]+\/open\/[^/]+$/;

type Entry = { from: string; to: string };

function read(): Entry | null {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "null");
  } catch {
    return null;
  }
}

/** Where the page at `path` was opened from, if a link here led to it. */
export function cameFrom(path: string): string | undefined {
  const e = read();
  return e?.to === path ? e.from : undefined;
}

/** Says again where the page at `path` was opened from, after a trip out of it
 * that comes back; nowhere, when no link here led to it. */
export function setCameFrom(path: string, from?: string) {
  try {
    if (from) sessionStorage.setItem(KEY, JSON.stringify({ from, to: path }));
    else sessionStorage.removeItem(KEY);
  } catch {}
}

/** On a page without a spread in its hash, the section the link was in, so
 * the way back lands there (the whole-book page's #idea-… rows). */
function at(a: Element): string {
  const id = a.parentElement?.closest("[id]")?.id;
  return id ? `#${id}` : "";
}

/** In the root layout: records each in-app link followed. */
export function CameFromRecorder() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey)
        return;
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!(a instanceof HTMLAnchorElement) || a.target === "_blank") return;
      const url = new URL(a.href);
      if (url.origin !== location.origin || url.pathname === location.pathname)
        return;
      const prior = read();
      const from =
        CARD.test(location.pathname) && prior?.to === location.pathname
          ? prior.from
          : location.pathname + (location.hash || at(a));
      try {
        sessionStorage.setItem(KEY, JSON.stringify({ from, to: url.pathname }));
      } catch {}
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}

/** The page this one was opened from, else `fallback`. */
export function useCameFrom(fallback: string): string {
  const [href, setHref] = useState(fallback);
  useEffect(() => {
    const e = read();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage is only readable after hydration
    setHref(e && e.to === location.pathname ? e.from : fallback);
  }, [fallback]);
  return href;
}
