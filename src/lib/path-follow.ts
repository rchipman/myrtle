/**
 * Follow along on a Path stop read aloud (path-narration-follow-along): what
 * on the page is being read at a moment of a part. A clip lights the block
 * it reads (its `at`, the block's `data-said`); a verse window lights its
 * quote and, inside it, the verse being read, from the reading's per-verse
 * times. A pause, or a part the page shows nothing for, lights nothing.
 */
import type { NarrationPart, Said } from "@/lib/content/stop-narration";

export type Lit = { at: Said; verse?: number };

/** What is lit `into` ms into a part (for a verse window, ms past its start). */
export function litAt(
  part: NarrationPart | undefined,
  into: number,
): Lit | null {
  if (!part || part.kind === "pause" || !part.at) return null;
  if (part.kind === "clip" || !part.times?.length) return { at: part.at };
  // the last verse begun by now; before the first, the first
  const now = part.start + Math.max(0, into);
  let verse = part.times[0].v;
  for (const t of part.times) if (t.start <= now) verse = t.v;
  return { at: part.at, verse };
}

/** The same lit part, as one string, to tell when it changes. */
export const litKey = (lit: Lit | null) =>
  lit ? `${lit.at}#${lit.verse ?? ""}` : "";
