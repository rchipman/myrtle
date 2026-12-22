import { describe, expect, it } from "vitest";
import type { NarrationPart } from "@/lib/content/stop-narration";
import { kept } from "./narration-options";

const clip = (extra: Partial<Extract<NarrationPart, { kind: "clip" }>>) =>
  ({ kind: "clip", src: "x", ms: 1, text: "t", ...extra }) as NarrationPart;

describe("what the narration includes", () => {
  const all = { pictureTalk: true, asides: true };
  it("keeps everything when every switch is on", () => {
    for (const p of [
      clip({}),
      clip({ picture: "/a.webp" }),
      clip({ aside: true }),
    ])
      expect(kept(p, all)).toBe(true);
  });
  it("Pictures described leaves out a picture's part, nothing else", () => {
    const off = { ...all, pictureTalk: false };
    expect(kept(clip({ picture: "/a.webp" }), off)).toBe(false);
    expect(kept(clip({ aside: true }), off)).toBe(true);
    expect(kept(clip({}), off)).toBe(true);
  });
  it("Asides leaves out the world and the spotlight, nothing else", () => {
    const off = { ...all, asides: false };
    expect(kept(clip({ aside: true }), off)).toBe(false);
    expect(kept(clip({ picture: "/a.webp" }), off)).toBe(true);
    expect(kept({ kind: "pause", ms: 0 } as NarrationPart, off)).toBe(true);
  });
});
