import { describe, expect, it, vi } from "vitest";
import { diveScript } from "./dive-narration";

vi.mock("server-only", () => ({}));

describe("diveScript: a deep dive's sitting read aloud", () => {
  const parts = diveScript("moses", "the-story")!;

  it("is every clip of the sitting, in heard order", () => {
    expect(parts.length).toBeGreaterThan(50);
    const first = parts[0];
    expect(first.kind === "clip" && first.caption).toBe(true);
    expect(first.kind === "clip" && first.src).toMatch(
      /^\/audio\/dives\/moses\/the-story--welcome\.mp3\?v=/,
    );
  });

  it("asks for each clip by its audio's version, so a new take is a new URL", async () => {
    const { readFileSync } = await import("node:fs");
    const m = JSON.parse(
      readFileSync("data/audio/narration/dive-moses.json", "utf8"),
    ) as Record<string, { src: string; hash: string; v: string }>;
    const welcome = Object.values(m).find((c) =>
      c.src.endsWith("/the-story--welcome.mp3"),
    )!;
    expect(welcome.v).toMatch(/^[0-9a-f]{12}$/);
    const first = parts[0];
    expect(first.kind === "clip" && first.src).toBe(
      `${welcome.src}?v=${welcome.v}`,
    );
  });

  it("plays the reading after each lead-in, and waits after each quiz's invitation", () => {
    const leads = parts.flatMap((p, i) =>
      p.kind === "clip" && /--lead-in-/.test(p.src) ? [i] : [],
    );
    expect(leads.length).toBeGreaterThan(0);
    // (after a breath)
    const after = (i: number) =>
      parts.slice(i + 1).find((p) => p.kind !== "pause" || !p.breath);
    for (const i of leads) expect(after(i)?.kind).toBe("verses");
    const quizzes = parts.flatMap((p, i) =>
      p.kind === "clip" && /--quiz-intro\./.test(p.src) ? [i] : [],
    );
    expect(quizzes).toHaveLength(4);
    for (const i of quizzes)
      expect(after(i)).toMatchObject({ kind: "pause", wait: true });
  });

  it("says a sketch only with AI art on, and a swap only with nudity hidden", () => {
    const pics = parts.flatMap((p) =>
      p.kind === "clip" && p.picture ? [p] : [],
    );
    for (const p of pics.filter((p) => p.picture!.includes("/sketch/")))
      expect(p.view).toBe("ai");
    const swaps = pics.filter((p) => p.picture!.includes("-swap"));
    expect(swaps.length).toBeGreaterThan(0);
    for (const p of swaps) expect(p.modest).toBe(true);
  });

  it("lights the page's own blocks, and captions the narrator's", () => {
    for (const p of parts)
      if (p.kind === "clip")
        expect(p.caption ? p.near : p.at).toMatch(/^dive:[a-z0-9-]+\//);
  });

  it("is undefined for a sitting not voiced", () => {
    expect(diveScript("moses", "no-such-sitting")).toBeUndefined();
  });
});
