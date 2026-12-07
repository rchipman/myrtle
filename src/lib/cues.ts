/** The read-along's cues (content/books/<id>/cues/), as written: see src/lib/content/chapter-cues.ts. */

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
