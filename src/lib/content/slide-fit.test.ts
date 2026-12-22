import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { findSession, visiblePath } from "./paths";
import { scriptFor } from "./path-scripts";
import { slidePictures } from "./slide-pictures";

/**
 * slide-art-fit (Rob, 2026-12-22: "describe the painting and HOW IT RELATES
 * TO THE SLIDE"): every picture on a Whole Story deck card has a line in
 * content/art/slide-fit.json saying how it bears on that card, as has each
 * stop's opening sketch and picture (stop/where), for slide-art-narration to
 * build on. The pictures are worked out as the page lays them out
 * (slidePictures).
 */
const PATH = "whole-story";
const fit = JSON.parse(readFileSync("content/art/slide-fit.json", "utf8"))[
  PATH
] as Record<string, { src: string; fit: string }[]>;

function deckPictures() {
  const p = visiblePath(PATH)!;
  const out: { key: string; src: string }[] = [];
  for (const s of [...p.sessions, ...(p.sideStops ?? [])]) {
    const found = findSession(s.id)!;
    for (const pic of slidePictures(found.session, scriptFor(found)))
      out.push({
        key: [s.id, pic.step, pic.card]
          .filter((x) => x !== undefined)
          .join("/"),
        src: pic.src,
      });
  }
  return out;
}

describe("The Whole Story's slide pictures", { timeout: 30_000 }, () => {
  it("each has a line on how it fits its slide", () => {
    const pictures = deckPictures();
    const missing = pictures.filter(
      ({ key, src }) =>
        !fit[key]?.some((f) => f.src === src && f.fit.trim().length > 20),
    );
    expect(missing.map((m) => `${m.key} ${m.src}`)).toEqual([]);
    // the decks' 150-odd pictures, so nothing passes empty
    expect(pictures.length).toBeGreaterThan(120);
  });
});
