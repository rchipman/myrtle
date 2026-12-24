/**
 * What a narrated Path stop includes (narration-options, Rob, 2026-12-22):
 * the reader's switches, and which of a script's clips each one leaves out.
 * StopNarrator keeps a part only if `kept` says so; the script itself is the
 * same for every reader.
 */
import { useState } from "react";
import type { NarrationPart } from "@/lib/content/stop-narration";
import { usePrefs } from "@/lib/prefs";

export type NarrationChoices = {
  /** The pictures' parts (and their full screen view). */
  pictureTalk: boolean;
  /** The world around the story, the spotlight and a Go further read
   * aloud, with their lead-ins. */
  asides: boolean;
};

export function kept(p: NarrationPart, choices: NarrationChoices): boolean {
  if (p.kind === "pause") return true;
  // a Go further's passage is an aside too (go-further-narrated)
  if (!choices.asides && p.aside) return false;
  if (p.kind !== "clip") return true;
  if (choices.asides && p.noAsides) return false;
  if (!choices.pictureTalk && p.picture) return false;
  return true;
}

/**
 * Whether this visit asks the reader what the narration includes: true from
 * the moment prefs are read and they have never seen the choices, and held
 * for the visit, so that marking them seen doesn't pull the options line
 * and its stop out of the script mid-way.
 */
export function useOptionsAsk(): boolean {
  const prefs = usePrefs();
  const [ask, setAsk] = useState(false);
  if (!ask && prefs && prefs.narrationOptionsSeen === 0) setAsk(true);
  return ask;
}
