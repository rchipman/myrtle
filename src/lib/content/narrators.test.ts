import { describe, expect, it } from "vitest";
import {
  NARRATORS,
  defaultNarrator,
  fallbackNarrator,
  narratorById,
  narratorsOf,
} from "./narrators";

describe("narrators", () => {
  it("gives each version one human default and an AI voice to fall back on", () => {
    for (const v of ["BSB", "KJV"] as const) {
      expect(narratorsOf(v).filter((n) => !n.ai)).toHaveLength(1);
      expect(defaultNarrator(v).ai).toBe(false);
      expect(fallbackNarrator(v).ai).toBe(true);
    }
    expect(defaultNarrator("BSB").name).toBe("Bob Souer");
    expect(defaultNarrator("KJV").name).toBe("Michael Armenta");
  });

  it("keeps each voice's timings in a folder of its own", () => {
    const dirs = NARRATORS.map((n) => n.dir);
    expect(new Set(dirs).size).toBe(dirs.length);
  });

  it("finds a voice by id within its version", () => {
    expect(narratorById("KJV", "sophia")?.dir).toBe("kjv-sophia");
    expect(narratorById("BSB", "sophia")?.dir).toBe("bsb-sophia");
    expect(narratorById("KJV", "david")).toBeUndefined();
  });
});
