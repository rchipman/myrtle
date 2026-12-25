"use client";

import { createContext, useContext } from "react";
import type { UnreadSlide } from "@/lib/progress/slide-reads";

/** The slides a stop still asks the reader to read before its stamp, and
 * the way to one (stamp-needs-every-slide-read). Null before the records
 * load, or outside a stop. SessionSteps provides it. */
export const SlidesLeft = createContext<{
  unread: UnreadSlide[];
  /** How many slides the stop asks for in all. */
  asked: number;
  go: (step: number, slide: number) => void;
} | null>(null);

/** What Reflect's stamp line needs: the slides still unread. */
export function useSlidesLeft() {
  return useContext(SlidesLeft);
}
