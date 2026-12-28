import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { glossaryCards, glossaryLetters } from "./glossary";
import {
  glossaryListHref,
  letterFromKey,
  letterHref,
  letterOf,
} from "./glossary-letters";
import { routeKeys } from "./route-keys";
import { siteTarget } from "./content/targets";
import { getContent } from "./content/site-content";
import { pageMissing } from "./route-check";

describe("the glossary's letter pages (seo-glossary-split)", () => {
  it("files a name under its letter, accents and case aside", () => {
    expect(letterOf("Noah")).toBe("N");
    expect(letterOf("Élan")).toBe("E");
    expect(letterOf("abba")).toBe("A");
    expect(letterOf("144,000")).toBe("A");
  });

  it("gives A the glossary's own address and every other letter its page", () => {
    expect(letterHref("A")).toBe("/glossary");
    expect(letterHref("B")).toBe("/glossary/b");
    expect(glossaryListHref("Noah", "person-noah")).toBe(
      "/glossary/n#person-noah",
    );
    expect(letterFromKey("b")).toBe("B");
    for (const key of ["a", "B", "person-noah", "bb"])
      expect(letterFromKey(key)).toBeUndefined();
  });

  it("puts every entry on a page the Proxy lets through", () => {
    const keys = routeKeys();
    const letters = glossaryLetters();
    expect(letters[0]).toBe("A");
    for (const l of letters)
      expect(pageMissing(letterHref(l), keys), l).toBe(false);
    for (const e of glossaryCards())
      expect(letters, e.key).toContain(letterOf(e.name));
  });

  it("takes a content link to an entry only on its own letter's page", () => {
    const content = getContent();
    expect(siteTarget("/glossary/n#person-noah", content)?.label).toBe(
      "Glossary: Noah",
    );
    expect(siteTarget("/glossary#person-aaron", content)?.label).toBe(
      "Glossary: Aaron",
    );
    for (const href of ["/glossary/b#person-noah", "/glossary/n#person-nobody"])
      expect(siteTarget(href, content), href).toBeUndefined();
  });
});
