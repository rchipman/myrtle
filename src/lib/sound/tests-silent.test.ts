import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

/** Playwright mutes Chromium, not WebKit: a browser test that opens WebKit
 * silences its pages itself (e2e/silent.ts), or Rob's speakers play it. */
it("every browser test that opens WebKit is silent", () => {
  const dir = join(process.cwd(), "e2e");
  const webkit = readdirSync(dir)
    .filter((f) => f.endsWith(".spec.ts"))
    .map((f) => ({ f, text: readFileSync(join(dir, f), "utf8") }))
    .filter(({ text }) => /["'.]webkit\b/.test(text));
  expect(webkit.length).toBeGreaterThan(0);
  expect(
    webkit.filter(({ text }) => !/await silent\(/.test(text)).map(({ f }) => f),
  ).toEqual([]);
});
