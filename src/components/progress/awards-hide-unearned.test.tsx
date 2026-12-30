import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { TestamentTestStanding } from "@/lib/progress/testament-test";
import { bibleAwards, sectionAwards } from "@/lib/progress/bible-awards";
import { deckAwards } from "@/lib/progress/deck-awards";
import { deckSets } from "@/lib/progress/deck-sets";
import type { Catalog } from "@/lib/progress/rules";
import { NOTHING_EARNED } from "./award-row";
import { BibleAwards } from "./bible-awards";
import { arcAwards, panelOf } from "./bible-panel";
import { DeckSets } from "./deck-sets";
import { UsageAwards } from "./usage-awards";

const rows = (html: string) =>
  [...html.matchAll(/<h3[^>]*>([^<]*)</g)].map((m) => m[1]);
const lists = (html: string) =>
  [...html.matchAll(/<ul[^>]*aria-label="([^"]*)"/g)].map((m) => m[1]);

const none = panelOf(
  arcAwards({} as never, []),
  bibleAwards([]),
  sectionAwards([]),
);
/** One section read, no tier and no arc. */
const oneSection = {
  ...none,
  sections: none.sections.map((s) =>
    s.name === "Gospels and Acts" ? { ...s, earned: true } : s,
  ),
};

describe("Hide awards not earned yet (awards-hide-unearned)", () => {
  it("leaves a plain line, and the count, in a panel with nothing earned", () => {
    const sets = deckSets({ books: [] } as Catalog, []);
    for (const html of [
      renderToStaticMarkup(<BibleAwards panel={none} hideUnearned />),
      renderToStaticMarkup(
        <DeckSets
          sets={sets}
          awards={deckAwards(sets, new Map())}
          backs={{}}
          hideUnearned
        />,
      ),
      renderToStaticMarkup(<UsageAwards counts={{}} hideUnearned />),
    ]) {
      expect(html).toContain(NOTHING_EARNED);
      expect(html).toMatch(/0 of \d+ earned/);
      expect(html).not.toContain("<li");
    }
  });

  it("keeps an earned section under its testament, and nothing beside it", () => {
    const html = renderToStaticMarkup(
      <BibleAwards panel={oneSection} hideUnearned />,
    );
    expect(rows(html)).toEqual(["New Testament"]);
    expect(lists(html)).toEqual(["New Testament, section stamps"]);
    expect(html).toContain("117 chapters");
    expect(html).not.toContain("Letters");
    expect(html).not.toContain(NOTHING_EARNED);
  });

  it("keeps the way to an open test with no tier earned", () => {
    const shut = { open: false, tier: null, sealed: 0, books: 39 };
    const tests = {
      OT: shut,
      NT: { ...shut, open: true, sealed: 27, books: 27 },
    } as unknown as Record<"OT" | "NT", TestamentTestStanding>;
    const html = renderToStaticMarkup(
      <BibleAwards panel={none} tests={tests} hideUnearned />,
    );
    expect(rows(html)).toEqual(["New Testament"]);
    expect(html).toContain("/journey/awards/new-testament/test");
    expect(lists(html)).toEqual([]);
  });

  it("shows only the habit steps reached", () => {
    const html = renderToStaticMarkup(
      <UsageAwards counts={{ streak: 8 }} hideUnearned />,
    );
    expect(html).toContain("A week");
    expect(html).not.toContain("A month");
    expect(html).not.toContain("Questions answered");
  });

  it("hides nothing while it is off", () => {
    const html = renderToStaticMarkup(<BibleAwards panel={none} />);
    expect(rows(html)).toHaveLength(4);
    expect(html).not.toContain(NOTHING_EARNED);
  });
});
