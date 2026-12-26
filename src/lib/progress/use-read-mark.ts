"use client";

import { useEffect, useRef } from "react";
import { markSeen } from "./store";
import { NARRATED_MS, readDwellMs, wordCount } from "./slide-reads";

/**
 * Gives the slide on screen its read mark (`key`, a slideReadKey) once it
 * has stayed long enough to read: its words' worth of time
 * (lib/progress/slide-reads.ts), or NARRATED_MS while a narrator reads it.
 * The count runs only while the page is in sight and starts over when it
 * comes back, or when the narrator starts or stops. Nothing while `hold` (questions not yet answered) or once the
 * mark is there (`read`). `text` gives the slide's element when the timer
 * starts, for its words.
 */
export function useReadMark(
  key: string | null,
  text: () => Element | null | undefined,
  {
    hold = false,
    read = false,
    narrated = false,
  }: { hold?: boolean; read?: boolean; narrated?: boolean } = {},
) {
  // the latest measure, without restarting the count on every render
  const latest = useRef(text);
  useEffect(() => {
    latest.current = text;
  });
  useEffect(() => {
    if (!key || hold || read) return;
    const wait = narrated
      ? NARRATED_MS
      : readDwellMs(wordCount(latest.current()?.textContent ?? ""));
    let t = 0;
    const start = () => {
      clearTimeout(t);
      if (!document.hidden) t = window.setTimeout(() => markSeen([key]), wait);
    };
    start();
    document.addEventListener("visibilitychange", start);
    return () => {
      clearTimeout(t);
      document.removeEventListener("visibilitychange", start);
    };
  }, [key, hold, read, narrated]);
}
