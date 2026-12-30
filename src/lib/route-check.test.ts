import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import {
  ROUTE_CHECK_MATCHER,
  ROUTE_KEYS_FILE,
  pageMissing,
} from "./route-check";
import { routeKeys } from "./route-keys";
import { pathTestContent } from "./content/path-test-content";
import { SITEMAP_KINDS, sitemapPages } from "./sitemap";

const keys = routeKeys();

describe("the Proxy's 404 check (soft-404-keys)", () => {
  it("never turns away a page the sitemaps list", () => {
    const paths = SITEMAP_KINDS.flatMap((k) => sitemapPages(k)).map(
      (p) => new URL(p.url).pathname,
    );
    expect(paths.length).toBeGreaterThan(2000);
    expect(paths.filter((path) => pageMissing(path, keys))).toEqual([]);
  });

  it("lists the About page once (seo-about-page)", () => {
    const pages = sitemapPages("pages").map((p) => new URL(p.url).pathname);
    expect(pages.filter((path) => path === "/about")).toHaveLength(1);
  });

  it("lets through pages beside the dynamic ones and the first of each kind", () => {
    const book = Object.keys(keys.ideas)[0];
    const dive = Object.keys(keys.dives)[0];
    for (const path of [
      "/path/test",
      "/paths",
      `/paths/${keys.pathTests[0]}/test`,
      `/read/${book}`,
      `/read/${keys.bookTests[0]}/test`,
      `/read/${book}/open`,
      `/read/${book}/${keys.ideas[book][0]}`,
      `/read/${book}/open/${keys.ideas[book][0]}`,
      `/read/${book}/echoes/${keys.echoes[book][0]}`,
      `/glossary/${keys.glossary[0]}/`,
      `/reference/${keys.reference[0]}`,
      `/deep-dives/${dive}`,
      `/deep-dives/${dive}/${keys.dives[dive][0]}`,
      `/eras/${keys.eras[0]}`,
      "/eras",
      "/four-gospels",
      `/four-gospels/${keys.gospels[0]}`,
      `/path/${keys.sessions[0]}`,
      "/bible/gen/50",
      "/bible/GEN/1",
    ])
      expect(pageMissing(path, keys), path).toBe(false);
  });

  it("answers missing for unknown keys on every checked route", () => {
    const book = Object.keys(keys.ideas)[0];
    for (const path of [
      "/glossary/person-nobody-at-all",
      "/reference/no-such-term",
      "/deep-dives/no-such-dive",
      `/deep-dives/${Object.keys(keys.dives)[0]}/no-such-sitting`,
      "/eras/no-such-era",
      "/four-gospels/no-such-question",
      "/read/no-such-book",
      `/read/${book}/no-such-idea`,
      `/read/${book}/open/no-such-idea`,
      `/read/${book}/echoes/no-such-book`,
      "/paths/no-such-path",
      "/path/no-such-stop",
      "/bible/gen/51",
      "/bible/gen/0",
      "/bible/nope/1",
      "/glossary/%E0%A4%A",
      "/read/constructor/anything",
      "/read/constructor",
      "/deep-dives/constructor",
      "/deep-dives/constructor/anything",
      "/bible/constructor/1",
      `/read/${book}/echoes`,
      `/read/${book}/echoes/${book}`,
      "/paths/no-such-path/test",
      // decided by the page's own lookup, not the key list under test
      ...keys.paths
        .filter((id) => pathTestContent(id) === null)
        .map((id) => `/paths/${id}/test`),
    ])
      expect(pageMissing(path, keys), path).toBe(true);
  });

  it("has a quizless path to guard (how-we-got-the-bible, 2026-12-20)", () => {
    expect(
      keys.paths.filter((id) => pathTestContent(id) === null).length,
    ).toBeGreaterThan(0);
  });

  it("matches the Proxy's literal matcher and key file", () => {
    const src = readFileSync("src/proxy.ts", "utf8");
    expect(src).toContain(`"${ROUTE_KEYS_FILE}"`);
    const literal = [...src.matchAll(/^\s+"(\/[^"]+)",$/gm)].map((m) => m[1]);
    expect(literal).toEqual(ROUTE_CHECK_MATCHER);
  });
});
