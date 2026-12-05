/**
 * Guards the design tokens: WCAG AA contrast for every theme (including the
 * high-contrast variants), and the Reading Settings ranges from the spec.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { contrast } from "@/lib/contrast";

const css = readFileSync(join(__dirname, "tokens.css"), "utf8");

/** Declarations of the first rule whose selector list contains `selector`. */
function block(selector: string): Record<string, string> {
  const re = /([^{}]+)\{([^}]*)\}/g;
  for (const m of css.matchAll(re)) {
    const sels = m[1]
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .split(",")
      .map((s) => s.trim());
    if (sels.includes(selector)) {
      const out: Record<string, string> = {};
      for (const d of m[2]
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .matchAll(/--([\w-]+)\s*:\s*([^;]+);/g))
        out[d[1]] = d[2].trim();
      return out;
    }
  }
  throw new Error(`no rule for ${selector}`);
}

function theme(base: string, high?: string) {
  const vars = { ...block(base), ...(high ? block(high) : {}) };
  const resolve = (v: string): string => {
    const ref = v.match(/^var\(--([\w-]+)\)$/);
    return ref ? resolve(vars[ref[1]]) : v;
  };
  return (name: string) => resolve(vars[name]);
}

const THEMES = {
  parchment: theme('[data-theme="parchment"]'),
  ink: theme('[data-theme="ink"]'),
  "parchment-high": theme(
    '[data-theme="parchment"]',
    '[data-theme="parchment"][data-contrast="high"]',
  ),
  "ink-high": theme(
    '[data-theme="ink"]',
    '[data-theme="ink"][data-contrast="high"]',
  ),
};

// [foreground, background, minimum ratio]
const PAIRS: Array<[string, string, number]> = [
  ["fg", "bg", 4.5],
  ["fg", "surface", 4.5],
  ["fg", "surface-raised", 4.5],
  ["fg", "surface-sunken", 4.5],
  ["fg-muted", "bg", 4.5],
  ["fg-muted", "surface", 4.5],
  ["fg-muted", "surface-raised", 4.5],
  ["fg-inverse", "fill-strong", 4.5],
  ["fg-subtle", "bg", 3], // large text and icons only
  ["gold", "bg", 3], // ornament and large text only
  ["map-label", "map-land", 4.5],
];

describe.each(Object.entries(THEMES))("%s theme contrast", (_, get) => {
  it.each(PAIRS)("%s on %s ≥ %s:1", (fg, bg, min) => {
    expect(contrast(get(fg), get(bg))).toBeGreaterThanOrEqual(min);
  });
});

describe("high-contrast variants", () => {
  it("raise body-text contrast to at least 7:1 (AAA)", () => {
    for (const t of [THEMES["parchment-high"], THEMES["ink-high"]]) {
      expect(contrast(t("fg"), t("bg"))).toBeGreaterThanOrEqual(7);
      expect(contrast(t("fg-muted"), t("bg"))).toBeGreaterThanOrEqual(7);
    }
  });
});

describe("reading tokens", () => {
  const sizes = [1, 2, 3, 4, 5, 6, 7].map((n) =>
    parseFloat(block(`[data-read-size="${n}"]`)["read-size"]),
  );
  it("offer 7 rem-based sizes from ≈16px to ≈28px, strictly increasing", () => {
    expect(sizes[0]).toBe(1);
    expect(sizes[6]).toBe(1.75);
    sizes.slice(1).forEach((s, i) => expect(s).toBeGreaterThan(sizes[i]));
    for (const n of [1, 7])
      expect(block(`[data-read-size="${n}"]`)["read-size"]).toMatch(/rem$/);
  });
  it("keep line length within 55–80 characters", () => {
    for (const m of ["narrow", "medium", "wide"]) {
      const ch = parseFloat(
        block(`[data-read-measure="${m}"]`)["read-measure"],
      );
      expect(ch).toBeGreaterThanOrEqual(55);
      expect(ch).toBeLessThanOrEqual(80);
    }
  });
  it("define every typeface option", () => {
    for (const f of ["serif", "sans", "legible"])
      expect(block(`[data-read-face="${f}"]`)["read-font"]).toBeTruthy();
  });
});
