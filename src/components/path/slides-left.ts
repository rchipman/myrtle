"use client";

import { createContext, useContext } from "react";
import type { UnreadLine } from "./stop-parts";

/** Where a stop stands on its stamp: the slides it asks for, which are read,
 * and the way to one (stamp-needs-every-slide-read). Null before the records
 * load, or outside a stop. SessionSteps provides it. */
export type SlidesLeftValue = {
  /** Every slide the stop asks for, in order: the ring's marks. */
  marks: { quiz: boolean; read: boolean }[];
  /** What is still unread, line by line as the parts list names it. */
  unread: UnreadLine[];
  /** The stop has its ink stamp (kept, whatever is unread). */
  stamped: boolean;
  go: (step: number, slide: number) => void;
};

export const SlidesLeft = createContext<SlidesLeftValue | null>(null);

export function useSlidesLeft() {
  return useContext(SlidesLeft);
}

/** Slides are still unread and the stamp waits for them. */
export const stampWaits = (left: Omit<SlidesLeftValue, "go"> | null) =>
  !!left && !left.stamped && left.unread.length > 0;
