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
 * sees, and a view that shows no picture hears none. A painting tagged for
 * nudity shows its swap to a reader who hides it: that reader hears the swap's
 * own part where it has one, and one part either way.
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
      for (const view of ["ai", "plain"] as const)
        for (const hide of [false, true]) {
          const at = `${s.id} ${view}${hide ? " (nudity hidden)" : ""}`;
          const art = view === "ai" ? (sketch ?? picture) : picture;
          const swap = art === picture ? picture?.swap?.src : undefined;
          const shown = (hide && swap) || art?.src;
          const heard = where.filter(
            (c) =>
              isPicture(c) &&
              (!c.view || c.view === view) &&
              (c.modest === undefined || c.modest === hide),
          );
          if (!shown) {
            if (heard.length) wrong.push(`${at}: hears a picture`);
            continue;
          }
          // the stop's short line fits only a stop with one picture; a part
          // said either way tells of the whole work, swap or not
          const fits = (c: Clip) =>
            c.picture
              ? c.picture === (c.modest === undefined ? art?.src : shown)
              : !(sketch?.src && picture?.src);
          if (heard.length > 1) wrong.push(`${at}: two picture parts`);
          else if (heard.length && !fits(heard[0]))
            wrong.push(`${at}: hears ${heard[0].picture ?? "the line"}`);
          // every view that shows a picture hears one: a part unwritten or
          // unvoiced is as much a gap as one for the other view
          if (!heard.length) wrong.push(`${at}: hears nothing for ${shown}`);
        }
    }
    expect(wrong).toEqual([]);
  });
});
