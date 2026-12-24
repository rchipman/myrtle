import { existsSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { diveLines } from "./dive-lines.mjs";

// every dive with a narration file (dive-narration)
const dives = existsSync("content/deep-dives/narration")
  ? readdirSync("content/deep-dives/narration")
      .filter((f) => f.endsWith(".json"))
      .map((f) => f.replace(/\.json$/, ""))
  : [];

describe.each(dives)("the %s dive's narration", (id) => {
  const missing: string[] = [];
  const lines = diveLines(id, { missing });

  it("has every narrator line written", () => {
    expect(missing).toEqual([]);
  });

  it("keys each clip once, as one file under the dive", () => {
    const keys = lines.map((l) => l.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const k of keys) expect(k).toMatch(/^[a-z0-9-]+\/[a-z0-9-]+$/);
  });

  it("opens each sitting with its welcome and ends it with the bridge", () => {
    const welcomes = lines.filter((l) => l.key.endsWith("/welcome"));
    const bridges = lines.filter((l) => l.key.endsWith("/bridge"));
    expect(welcomes.length).toBeGreaterThan(0);
    expect(welcomes.length).toBe(bridges.length);
    expect(lines[0].key).toMatch(/\/welcome$/);
    expect(lines.at(-1)!.key).toMatch(/\/bridge$/);
  });

  it("follows each lead-in with its reading and waits after each quiz invitation", () => {
    for (const l of lines.filter((l) => /\/lead-in-/.test(l.key)))
      expect(l.plays).toBeTruthy();
    for (const l of lines.filter((l) => l.key.endsWith("/quiz-intro")))
      expect(l.waits).toBe("answers");
  });
});
