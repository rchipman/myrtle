import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { ideaPageArt } from "@/lib/idea-art";
import { findSession, visiblePaths } from "./paths";
import { scriptFor } from "./path-scripts";
import { stopPictures } from "./slide-pictures";

/**
 * path-slide-pictures-genesis: on a stop with `cardPictures` each paragraph's
 * card past the first shows its own picture, once; nowhere else does a slide
 * or a Go further take one.
 */
const stops = visiblePaths().flatMap((path) =>
  [...path.sessions, ...path.sideStops].map(({ id }) => {
    const found = findSession(id)!;
    const { session } = found;
    const { slides, further } = stopPictures(session, scriptFor(found));
    return {
      name: `${path.id}/${id}`,
      session,
      shown: [...slides.map((x) => x.src), ...further.flat().map((x) => x.src)],
    };
  }),
);

/** An idea's card pictures; a `/art/facts/` file is a fact's picture too. */
const cardPictures = (k: { book: string; id: string }) =>
  ideaPageArt(k.book, k.id).filter((a) => a.paragraph !== undefined);

describe("a card's own picture", () => {
  const on = stops.filter((s) => s.session.cardPictures);

  it("is on the Whole Story's stops from Genesis to the coming of the Spirit", () => {
    expect(on.map((s) => s.name)).toEqual(
      expect.arrayContaining(
        [
          "in-the-beginning",
          "flood-and-tower",
          "abrahams-call",
          "jacob-becomes-israel",
          "meant-for-good",
          "slaves-and-a-fire",
          "a-road-through-the-sea",
          "at-sinai",
          "forty-years-wandering",
          "into-the-land",
          "when-the-judges-ruled",
          "a-king-like-the-nations",
          "king-after-gods-heart",
          "wisdom-and-a-temple",
          "a-kingdom-splits",
          "both-kingdoms-fall",
          "exiles-in-babylon",
          "coming-home",
          "word-became-flesh",
          "follow-me",
          "upside-down-kingdom",
          "who-do-you-say",
          "the-cross",
          "he-is-risen",
          "the-spirit-comes",
        ].map((id) => `whole-story/${id}`),
      ),
    );
  });

  it.each(on.map((s) => [s.name, s] as const))(
    "%s: every paragraph past the first shows its picture",
    (_, { session, shown }) => {
      for (const k of session.ideaViews) {
        const own = cardPictures(k);
        expect(own.map((a) => a.paragraph).sort()).toEqual(
          k.body.slice(1).map((_, i) => i + 1),
        );
        for (const a of own)
          expect(
            shown.filter((s) => s === a.image?.src),
            a.brief,
          ).toHaveLength(1);
      }
    },
  );

  it("shows on no stop without cardPictures, Go further included", () => {
    const stray = stops
      .filter((s) => !s.session.cardPictures)
      .flatMap(({ name, session, shown }) =>
        session.ideaViews
          .flatMap(cardPictures)
          .flatMap((a) => a.image?.src ?? [])
          .filter((src) => src.startsWith("/art/ideas/"))
          .filter((src) => shown.includes(src))
          .map((src) => `${name} ${src}`),
      );
    expect(stray).toEqual([]);
  });
});
