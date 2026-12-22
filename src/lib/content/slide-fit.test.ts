import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { isValidRef, parseRef } from "@/lib/bible/reference";
import { ideaCardArt } from "@/lib/card-art";
import { chapterArt } from "@/lib/chapter-art";
import { assignCardImages, readAlongCards } from "@/lib/idea-cards";
import { isWorkQuote } from "./schema";
import { findSession, visiblePath } from "./paths";
import { taggedEntities } from "./site-content";
import { stepReadings, stopScript } from "./stop-narration";

/**
 * slide-art-fit (Rob, 2026-12-22: "describe the painting and HOW IT RELATES
 * TO THE SLIDE"): every picture on a Whole Story deck card has a line in
 * content/art/slide-fit.json saying how it bears on that card, as has each
 * stop's opening sketch and picture (stop/where), for slide-art-narration to
 * build on. The deck's pictures are worked out as the
 * page lays them out: a card's own art (the idea's medallion on its first
 * card), else a reading's chapter picture, once a deck.
 */
const PATH = "whole-story";
const fit = JSON.parse(readFileSync("content/art/slide-fit.json", "utf8"))[
  PATH
] as Record<string, { src: string; fit: string }[]>;

function deckPictures() {
  const p = visiblePath(PATH)!;
  const out: { key: string; src: string }[] = [];
  for (const s of [...p.sessions, ...(p.sideStops ?? [])]) {
    const { session } = findSession(s.id)!;
    // the opening's lead: the stop's sketch, or its openly licensed picture
    for (const art of [session.sketch, session.picture])
      if (art?.src) out.push({ key: `${s.id}/where`, src: art.src });
    const ideas = session.ideaViews;
    const script = stopScript({
      path: PATH,
      stop: s.id,
      arcEnds: false,
      last: false,
      ideas: ideas.map((k) => ({
        id: k.id,
        verses: k.verses,
        whereToRead: k.whereToRead,
        quotes: k.quotes.flatMap((q) =>
          !isWorkQuote(q) && isValidRef(q.ref) ? [q.ref] : [],
        ),
      })),
      seeRef: session.seeIt?.ref,
    })!;
    ideas.forEach((k, i) => {
      const step = `read-${i + 1}`;
      const deck = readAlongCards(
        {
          body: k.body,
          quotes: k.quotes.map((q) =>
            isWorkQuote(q) || !isValidRef(q.ref) ? null : q.ref,
          ),
          verses: k.verses,
        },
        stepReadings(script[step]),
        { further: false },
      );
      const images = assignCardImages(
        deck,
        ideaCardArt(
          k.book,
          k.id,
          taggedEntities(k.tags),
          k.card?.portrait,
          k.verses?.[0],
        ),
      );
      const shown = new Set<string>();
      deck.forEach((c, n) => {
        let src = images[n]?.src;
        if (!src && c.kind === "verse") {
          const at = parseRef(c.ref)?.ranges[0]?.start;
          const img = at && chapterArt(at.book, at.chapter);
          if (img && !shown.has(img.src)) src = img.src;
        }
        if (!src) return;
        shown.add(src);
        out.push({ key: `${s.id}/${step}/${n}`, src });
      });
    });
  }
  return out;
}

describe("The Whole Story's slide pictures", { timeout: 30_000 }, () => {
  it("each has a line on how it fits its slide", () => {
    const pictures = deckPictures();
    const missing = pictures.filter(
      ({ key, src }) =>
        !fit[key]?.some((f) => f.src === src && f.fit.trim().length > 20),
    );
    expect(missing.map((m) => `${m.key} ${m.src}`)).toEqual([]);
    // the decks' 150-odd pictures, so nothing passes empty
    expect(pictures.length).toBeGreaterThan(120);
  });
});
