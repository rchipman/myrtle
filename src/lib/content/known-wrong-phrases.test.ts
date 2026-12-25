import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * r3-review-revoice-regressions: facts a review fixed came back in new
 * narration the same day (44081add9). Each pattern is a sentence a review
 * found wrong; it must never be written again into a narration script or
 * the picture claims the writers draw from. Sentences, not files, are
 * matched, so a right line beside a wrong one still passes.
 */
const KNOWN_WRONG: { why: string; test: (s: string) => boolean }[] = [
  {
    // 365 compositions were published; the Brooklyn Museum bought 350
    why: "Tissot: the Brooklyn Museum bought 350 of the Life of Christ, not 365",
    test: (s) =>
      /\b365\b|three hundred and sixty-five/i.test(s) &&
      /Brooklyn/.test(s) &&
      !/\b350\b|three hundred and fifty/i.test(s),
  },
  {
    // he reached Rome in January 1818; the Nazarenes left Sant'Isidoro about 1812
    why: "Schnorr never lived in the Nazarenes' monastery, and reached Rome in 1818, not 1815",
    test: (s) =>
      /Schnorr/.test(s) && (/monastery/i.test(s) || /\b1815\b/.test(s)),
  },
  {
    // his father Caspar was a schoolteacher; it was Jan's son who learned from him
    why: "Jan Luyken did not learn engraving from his father",
    test: (s) =>
      /Luyken/.test(s) && /learned (engraving )?from his father/i.test(s),
  },
  {
    // the sketch's captives face the burning city (release-2-review-pictures)
    why: "the both-kingdoms-fall sketch: the captives walk toward Jerusalem",
    test: (s) => /walks? away from Jerusalem/i.test(s),
  },
];

const ROOT = join(process.cwd(), "content");

/** Every string in a JSON value. */
function strings(v: unknown, out: string[] = []): string[] {
  if (typeof v === "string") out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => strings(x, out));
  else if (v && typeof v === "object")
    Object.values(v).forEach((x) => strings(x, out));
  return out;
}

function sentences(text: string): string[] {
  return text.split(/(?<=[.!?])\s+/);
}

const files = [
  ...readdirSync(join(ROOT, "paths/narration"))
    .filter((f) => f.endsWith(".json"))
    .map((f) => join("paths/narration", f)),
  "art/slide-art-claims.json",
];

describe("known-wrong phrases stay out of narration and picture claims", () => {
  it("matches a wrong line and passes the right one", () => {
    const hit = (s: string) => KNOWN_WRONG.some((k) => k.test(s));
    expect(
      hit(
        "first 365 scenes of the life of Christ, bought by the Brooklyn Museum in 1900",
      ),
    ).toBe(true);
    expect(
      hit("350 paintings of which the Brooklyn Museum bought in 1900"),
    ).toBe(false);
    expect(
      hit("whose 365 small pictures of the life of Christ drew eager crowds"),
    ).toBe(false);
    expect(
      hit(
        "Schnorr joined the Nazarene painters in Rome, who lived together in an empty monastery",
      ),
    ).toBe(true);
    expect(
      hit("Luyken learned engraving from his father, joined the Mennonites"),
    ).toBe(true);
    expect(hit("A long line of people walks away from Jerusalem")).toBe(true);
  });

  it.each(files)("%s has none", (file) => {
    const found = strings(JSON.parse(readFileSync(join(ROOT, file), "utf8")))
      .flatMap(sentences)
      .flatMap((s) =>
        KNOWN_WRONG.filter((k) => k.test(s)).map((k) => `${k.why}: "${s}"`),
      );
    expect(found).toEqual([]);
  });
});
