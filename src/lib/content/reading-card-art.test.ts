import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { chapterArt, WRONG_PICTURES } from "@/lib/chapter-art";
import { parseRef } from "@/lib/bible/reference";
import { findSession } from "./paths";
import { scriptFor } from "./path-scripts";
import { slidePictures } from "./slide-pictures";
import { stepReadings } from "./stop-narration";

/**
 * verse-card-picture-by-verses (Rob, 2026-12-28: "the 18 are clearly wrong,
 * the rest are ok"): the 18 reading cards whose chapter's picture told
 * another story show none, and it turns up on no later card of the stop
 * except a reading it fits.
 */
const chapterPicture = (ref: string) => {
  const at = parseRef(ref)!.ranges[0].start;
  return chapterArt(at.book, at.chapter)?.src;
};
const stops = Object.entries(WRONG_PICTURES).map(([stop, x]) => ({
  stop,
  wrong: x.wrong,
  fits: x.fits ?? [],
}));

describe("The reading cards whose picture told another story", () => {
  it("are the 18 Rob picked", () => {
    expect(stops.flatMap((s) => s.wrong)).toHaveLength(18);
  });

  it.each(stops)("$stop still has each reading listed", (s) => {
    const found = findSession(s.stop);
    expect(found, `no stop ${s.stop}`).toBeTruthy();
    const read = Object.entries(scriptFor(found!) ?? {})
      .filter(([step]) => step.startsWith("read-"))
      .flatMap(([, parts]) => stepReadings(parts) ?? []);
    expect(read).toEqual(expect.arrayContaining([...s.wrong, ...s.fits]));
    // and each is there for a picture its chapter still has
    for (const ref of [...s.wrong, ...s.fits])
      expect(chapterPicture(ref), ref).toBeTruthy();
  });

  it.each(stops)("$stop shows that picture only where it fits", (s) => {
    const found = findSession(s.stop)!;
    const wrong = new Set(s.wrong.map(chapterPicture));
    const on = slidePictures(found.session, scriptFor(found))
      .filter((p) => p.on?.startsWith("verse:") && wrong.has(p.src))
      .map((p) => p.on!.slice("verse:".length));
    expect(on).toEqual(s.fits);
  });
});
