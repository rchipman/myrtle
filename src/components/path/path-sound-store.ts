"use client";
/**
 * The stop the board has chosen, for its sound (path-board-sound): the road
 * (PathJourney) says which stop is centred, and the sound button in the
 * focus bar's corner (PathSound) plays that stop's music and scene. Two
 * parts of one page, so a tiny store rather than lifting the road's state.
 */
import { useSyncExternalStore } from "react";
import type { StopSound } from "@/lib/content/path-stops";

type Now = { id: string; title: string; sound?: StopSound } | null;

let now: Now = null;
const listeners = new Set<() => void>();

export function setBoardStop(next: Now) {
  if (now?.id === next?.id) return;
  now = next;
  for (const l of listeners) l();
}

export function useBoardStop(): Now {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => now,
    () => null,
  );
}
