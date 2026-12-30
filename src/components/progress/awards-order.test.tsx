import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import type { Catalog } from "@/lib/progress/rules";
import { bibleAwards, sectionAwards } from "@/lib/progress/bible-awards";
import { deckAwards } from "@/lib/progress/deck-awards";
import { deckSets } from "@/lib/progress/deck-sets";
import { BibleAwards } from "./bible-awards";
import { arcAwards, panelOf } from "./bible-panel";
import { DeckSets } from "./deck-sets";

const rows = (html: string) =>
  [...html.matchAll(/<h3[^>]*>([^<]*)</g)].map((m) => m[1]);

it("puts the hardest awards first in both panels (awards-hardest-first)", () => {
  const panel = panelOf(
    arcAwards({} as never, []),
    bibleAwards([]),
    sectionAwards([]),
  );
  expect(rows(renderToStaticMarkup(<BibleAwards panel={panel} />))).toEqual([
    "The whole Bible",
    "Old Testament",
    "New Testament",
    "The Whole Story",
  ]);
  const sets = deckSets({ books: [] } as Catalog, []);
  expect(
    rows(
      renderToStaticMarkup(
        <DeckSets
          sets={sets}
          awards={deckAwards(sets, new Map())}
          backs={{}}
        />,
      ),
    ),
  ).toEqual(["The whole Bible", "Old Testament", "New Testament"]);
});
