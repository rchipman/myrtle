import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ideaHref, ideaPageHref, toDeck } from "./idea-href";

const files = readdirSync("src", { recursive: true, encoding: "utf8" })
  .filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f))
  .map((f) => ({ f, text: readFileSync(join("src", f), "utf8") }));

/** The only files that may name an idea's one page, and why. */
const ONE_PAGE = [
  "app/(focus)/path/[session]/page.tsx", // a stop's full idea link: just heard here
  "app/(focus)/read/[book]/open/[idea]/page.tsx", // the deck's Read on one page
  "app/(site)/read/[book]/[idea]/page.tsx", // the page itself
  "app/(site)/read/[book]/page.tsx", // beside a finished idea
  "lib/idea-href.ts",
  "lib/sitemap.ts",
  "lib/sources-index.ts",
];

describe("idea addresses", () => {
  it("turns a page's address into its deck's, and leaves the rest", () => {
    expect(toDeck(ideaPageHref("ruth", "boaz-notices"))).toBe(
      ideaHref("ruth", "boaz-notices"),
    );
    for (const href of [
      "/read/ruth",
      "/read/ruth/test",
      "/read/ruth/open/boaz-notices",
      "/read/ruth/echoes/genesis",
      "/path/ruth-1",
    ])
      expect(toDeck(href)).toBe(href);
  });

  it("are spelled out only by the helper", () => {
    // `/read/${book}/${idea}`, `/read/${book}/open…`, or either on a `base`
    const spelled =
      /\/read\/\$\{[^}]+\}\/(?:\$\{|open)|\$\{base\}\/open\/|\$\{base\}\/\$\{(?:idea|prev|next|i|k|s)\.id\}/;
    expect(
      files
        .filter(({ f, text }) => f !== "lib/idea-href.ts" && spelled.test(text))
        .map(({ f }) => f),
    ).toEqual([]);
  });

  it("open the deck everywhere but the few places that mean the page", () => {
    expect(
      files
        .filter(({ text }) => text.includes("ideaPageHref"))
        .map(({ f }) => f)
        .sort(),
    ).toEqual(ONE_PAGE);
  });
});
