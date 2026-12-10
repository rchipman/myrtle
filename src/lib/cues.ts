/** The read-along's cues (content/books/<id>/cues/), as written: see src/lib/content/chapter-cues.ts. */

import type { BookArtImage } from "@/lib/content/schema";

export type CueFile = {
  cues: {
    /** Verses: "3", "1-5", "3,7-9". */
    at: string;
    /** god | name:<index id> | event:<map id> | idea:<idea id> | word:<Then & Now id> | thing */
    to: string;
    /** A thing's own note. */
    title?: string;
    text?: string;
  }[];
  /**
   * The chapter's scenes, where the BSB's section headings don't break the
   * story where it turns (Rob, 2026-12-07). In order, covering the chapter;
   * the follow-along panel shows one at a time. Without them, each heading
   * starts a scene.
   */
  scenes?: {
    /** Verses: "1-5". */
    at: string;
    /** A few words: "Abram leaves Haran". */
    title: string;
    /**
     * The scene's context in a tweet (Rob, 2026-12-09: "give me a short tweet
     * of the context of the scene"): it answers the 5 Ws (Rob, 2026-12-09):
     * who, what, when, where and why, folded into one or two plain
     * sentences, 40 to 280 characters. Shown on quote tooltips and the
     * sound review. Hard passages: name it, don't show it (Rob, 2026-12-09):
     * say plainly what happened, once, with no physical detail and no vague
     * cover phrase; never "rape": "forced himself on her" in a story,
     * "violated" in a list or oracle (docs/DECISIONS.md).
     */
    summary?: string;
    /** Where it happens: a place in the index of names. */
    place?: string;
    /** Who is there though the verses don't name them (index ids). */
    cast?: string[];
    /**
     * What makes the scene come alive (Rob, 2026-12-07): an anecdote or a
     * fact from the world it happened in, shown from its verse on. Plain
     * words, like any reader copy; interpretation attributed.
     */
    notes?: { at: string; text: string }[];
  }[];
  /**
   * Pictures for listening (Rob, 2026-12-07: "if there is not a place
   * showing a map, to have CC art/photos related to the text where the map
   * would be (sourced of course), for immersion"): over these verses, the
   * docked map gives way to an openly licensed painting or photo, credited
   * where it shows. Outside them the map comes back.
   */
  pictures?: { at: string; image: BookArtImage }[];
};

/** "3,7-9" as [3, 7, 8, 9]; null when it does not read. */
export function cueVerses(at: string): number[] | null {
  const out: number[] = [];
  for (const part of at.split(",")) {
    const m = /^\s*(\d+)(?:\s*-\s*(\d+))?\s*$/.exec(part);
    if (!m) return null;
    const a = Number(m[1]);
    const b = Number(m[2] ?? m[1]);
    if (b < a) return null;
    for (let v = a; v <= b; v++) out.push(v);
  }
  return out;
}
