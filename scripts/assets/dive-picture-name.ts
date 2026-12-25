import { createHash } from "node:crypto";

/**
 * A dive picture's file, by its slot and its Commons file (release-2-review-
 * code, Low 8): "sections[3].inserts[0]" with File:X.jpg →
 * /art/dives/<dive>/sections-3-inserts-0-<hash of File:X.jpg>.webp. The slot
 * alone named two picks for one slot, or a slot whose index moved after a new
 * figure was sorted in, as one file, so one picture showed under the other's
 * title and credit.
 */
export function divePictureSrc(dive: string, where: string, file: string) {
  const slot = where
    .replace(/[[\].]+/g, "-")
    .replace(/-+$/, "")
    .toLowerCase();
  const hash = createHash("sha1").update(file).digest("hex").slice(0, 6);
  return `/art/dives/${dive}/${slot}-${hash}.webp`;
}
