import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

// The Whole Story's manifest with one Go further's plain invitation taken
// out, its read-aloud one left: the case no real idea has today
const DROP = "_further/even-if-he-does-not";
vi.mock("node:fs", async (importOriginal) => {
  const fs = await importOriginal<typeof import("node:fs")>();
  const readFileSync = ((file: string, ...rest: unknown[]) => {
    const out = (fs.readFileSync as (...a: unknown[]) => unknown)(
      file,
      ...rest,
    );
    if (!String(file).endsWith("data/audio/narration/whole-story.json"))
      return out;
    const m = JSON.parse(String(out));
    delete m[DROP];
    return JSON.stringify(m);
  }) as typeof fs.readFileSync;
  return { ...fs, default: { ...fs, readFileSync }, readFileSync };
});

import { kept } from "@/lib/narration-options";
import { findSession, visiblePath } from "./paths";
import { scriptFor } from "./path-scripts";

/**
 * go-further-narrated-review (code review, finding 2): a Go further whose
 * read-aloud invitation is voiced but whose plain one isn't is not read
 * aloud, so with the asides off the narrator never stops for Play with
 * nothing said before it.
 */
describe("a Go further with only its read-aloud invitation voiced", () => {
  it("never waits for Play with nothing said", () => {
    const path = visiblePath("whole-story")!;
    const stops = [...path.sessions, ...path.sideStops].map((s) => s.id);
    let seen = 0;
    for (const id of stops) {
      const found = findSession(id)!;
      const script = scriptFor(found)!;
      found.session.ideaViews.forEach((k, i) => {
        if (k.id !== "even-if-he-does-not") return;
        seen++;
        const parts = script[`further-${i + 1}`] ?? [];
        for (const asides of [true, false]) {
          const heard = parts.filter((p) =>
            kept(p, { pictureTalk: true, asides }),
          );
          const wait = heard.findIndex((p) => p.kind === "pause" && p.wait);
          if (wait >= 0)
            expect(
              heard.slice(0, wait).some((p) => p.kind === "clip"),
              `asides ${asides}`,
            ).toBe(true);
        }
      });
    }
    expect(seen).toBeGreaterThan(0);
  });
});
