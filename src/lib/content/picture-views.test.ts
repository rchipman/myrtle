import { readdirSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { findSession, visiblePath } from "./paths";
import { scriptFor } from "./path-scripts";
import type { NarrationPart } from "./stop-narration";

/**
 * narration-picture-both-views (Rob's pick, 2026-12-22: a picture line per
 * view): a stop's opening shows its sketch with AI art on and its painting
 * with it off, so on every narrated path each view hears the picture it
 * sees, and a view that shows no picture hears none.
 */
type Clip = Extract<NarrationPart, { kind: "clip" }>;

const paths = readdirSync("content/paths/narration")
  .map((f) => f.replace(/\.json$/, ""))
  .filter((id) => visiblePath(id));

/** A picture part as heard: the file it tells of, or the stop's short line. */
const PICTURE_LINE = /--picture\.mp3/;
const isPicture = (c: Clip) => !!c.picture || PICTURE_LINE.test(c.src);

describe("each view of a stop's opening hears the picture it shows", () => {
  it.each(paths)("%s", (id) => {
    const p = visiblePath(id)!;
    const wrong: string[] = [];
    for (const s of [...p.sessions, ...p.sideStops]) {
      const found = findSession(s.id)!;
      const script = scriptFor(found);
      if (!script) continue;
      const { sketch, picture } = found.session;
      const where = script.where.filter((x): x is Clip => x.kind === "clip");
      const shows = {
        ai: sketch?.src ?? picture?.src,
        plain: picture?.src,
      };
      for (const view of ["ai", "plain"] as const) {
        const heard = where.filter(
          (c) => isPicture(c) && (!c.view || c.view === view),
        );
        const shown = shows[view];
        if (!shown) {
          if (heard.length) wrong.push(`${s.id} ${view}: hears a picture`);
          continue;
        }
        // the stop's short line fits only a stop with one picture
        const fits = (c: Clip) =>
          c.picture ? c.picture === shown : !(sketch?.src && picture?.src);
        if (heard.length > 1) wrong.push(`${s.id} ${view}: two picture parts`);
        else if (heard.length && !fits(heard[0]))
          wrong.push(
            `${s.id} ${view}: hears ${heard[0].picture ?? "the line"}`,
          );
        // a stop with no picture part voiced is passed over until it is
        // (path-narration-every-slide); one view voiced and not the other is
        // the mismatch this guards
        if (!heard.length && where.some(isPicture))
          wrong.push(`${s.id} ${view}: hears nothing for ${shown}`);
      }
    }
    expect(wrong).toEqual([]);
  });
});
