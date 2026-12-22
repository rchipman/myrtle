/**
 * What a narrated Path stop includes (narration-options, Rob, 2026-12-22):
 * the reader's switches, and which of a script's clips each one leaves out.
 * StopNarrator keeps a part only if `kept` says so; the script itself is the
 * same for every reader.
 */
import type { NarrationPart } from "@/lib/content/stop-narration";

export type NarrationChoices = {
  /** The pictures' parts (and their full screen view). */
  pictureTalk: boolean;
  /** The world around the story and the spotlight, with their lead-ins. */
  asides: boolean;
};

export function kept(p: NarrationPart, choices: NarrationChoices): boolean {
  if (p.kind !== "clip") return true;
  if (!choices.pictureTalk && p.picture) return false;
  if (!choices.asides && p.aside) return false;
  return true;
}
