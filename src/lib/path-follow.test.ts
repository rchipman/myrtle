import { describe, expect, it } from "vitest";
import { litAt, litKey } from "./path-follow";
import type { NarrationPart } from "@/lib/content/stop-narration";

const clip: NarrationPart = {
  kind: "clip",
  src: "/audio/x.mp3",
  ms: 9000,
  text: "In Genesis chapter 1…",
  at: "verse:Gen 1:1-3",
};

const window: NarrationPart = {
  kind: "verses",
  src: "/audio/gen-1.mp3",
  start: 10_000,
  end: 25_000,
  ref: "Gen 1:1-3",
  at: "verse:Gen 1:1-3",
  times: [
    { v: 1, start: 10_000, end: 15_000 },
    { v: 2, start: 15_000, end: 21_000 },
    { v: 3, start: 21_000, end: 25_000 },
  ],
};

describe("litAt", () => {
  it("lights a clip's block for the whole clip", () => {
    expect(litAt(clip, 0)).toEqual({ at: "verse:Gen 1:1-3" });
    expect(litAt(clip, 8999)).toEqual({ at: "verse:Gen 1:1-3" });
  });

  it("lights the verse being read in a verse window", () => {
    expect(litAt(window, 0)?.verse).toBe(1);
    expect(litAt(window, 4999)?.verse).toBe(1);
    expect(litAt(window, 5000)?.verse).toBe(2);
    expect(litAt(window, 12_000)?.verse).toBe(3);
    expect(litAt(window, 99_000)?.verse).toBe(3);
  });

  it("lights the first verse before its time and the whole quote without times", () => {
    const late = {
      ...window,
      times: window.times!.map((t) => ({ ...t, start: t.start + 500 })),
    };
    expect(litAt(late, 0)?.verse).toBe(1);
    expect(litAt({ ...window, times: undefined }, 3000)).toEqual({
      at: "verse:Gen 1:1-3",
    });
  });

  it("moves to the next card's quote for a window read across two", () => {
    const split = {
      ...window,
      times: window.times!.map((t) =>
        t.v > 1 ? { ...t, at: "verse:Gen 1:2-3" as const } : t,
      ),
    };
    expect(litAt(split, 0)).toEqual({ at: "verse:Gen 1:1-3", verse: 1 });
    expect(litAt(split, 6000)).toEqual({ at: "verse:Gen 1:2-3", verse: 2 });
  });

  it("lights nothing while a verse no quote shows is read", () => {
    const part = {
      ...window,
      times: window.times!.map((t) => (t.v > 1 ? { ...t, at: null } : t)),
    };
    expect(litAt(part, 0)).toEqual({ at: "verse:Gen 1:1-3", verse: 1 });
    expect(litAt(part, 6000)).toBeNull();
  });

  it("lights nothing for a pause, a part with no block, or no part", () => {
    expect(litAt({ kind: "pause", ms: 4000 }, 100)).toBeNull();
    expect(litAt({ ...clip, at: undefined }, 100)).toBeNull();
    expect(litAt(undefined, 0)).toBeNull();
  });

  it("keys a change of block or verse, not of time", () => {
    expect(litKey(litAt(window, 100))).toBe(litKey(litAt(window, 4000)));
    expect(litKey(litAt(window, 100))).not.toBe(litKey(litAt(window, 6000)));
    expect(litKey(null)).toBe("");
  });
});
