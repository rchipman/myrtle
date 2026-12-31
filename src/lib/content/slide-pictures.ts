/**
 * The pictures on a Path stop's slides, worked out as the page lays them out
 * (slide-art-fit, slide-art-narration): the opening's lead (the stop's
 * sketch with AI art on, its openly licensed painting with it off), and each
 * idea deck's pictures card by card: the idea's own art (its medallion on
 * the first card), else a reading's chapter picture, once a deck.
 *
 * The narration places each picture's part by it (stop-narration.ts,
 * placePictures); src/lib/content/slide-fit.test.ts holds every one to a fit
 * line. The spotlight's picture is the slide's only one, so it needs no
 * place worked out here. `stopPictures` (below) keeps every picture of
 * the stop to one showing, Go further's included.
 */
import "server-only";
import { isValidRef, parseRef } from "@/lib/bible/reference";
import { ideaCardArt } from "@/lib/card-art";
import { passageChapterArt, readingCardArt } from "@/lib/chapter-art";
import { ideaPictures, paragraphArt } from "@/lib/idea-art";
import { assignCardImages, readAlongCards } from "@/lib/idea-cards";
import { pictureKeys } from "@/lib/picture-work";
import { isWorkQuote, type BookArtImage } from "./schema";
import type { FoundSession } from "./paths";
import { taggedEntities } from "./site-content";
import { stepReadings, type StopScript } from "./stop-narration";

export type SlidePicture = {
  /** "where", or an idea's deck, "read-1"… */
  step: string;
  /** The deck card it is on. */
  card?: number;
  src: string;
  /** Its nudity swap, shown to a reader who hides artworks with nudity. */
  swap?: string;
  /** On a reading's card: the reading's ref. On an idea's own cards, its
   * paragraphs: "idea". In a Go further (`further-<n>`): the section it follows, More
   * to know ("deeper") or the passage ("passage"). */
  on?: "idea" | `verse:${string}` | "deeper" | "passage";
  /** The opening's lead: the sketch shows with AI art on, the painting off. */
  view?: "ai" | "plain";
  /** Every key it is known by (picture-work.ts): its file, its swap's, and
   * the work each was cut from, so a second file of one painting counts as
   * shown (go-further-same-picture-two-files). Left out, its file alone. */
  keys?: string[];
};

type Session = FoundSession["session"];

const keysOf = (p: SlidePicture) => p.keys ?? [p.src];

export function slidePictures(
  session: Session,
  script: StopScript | undefined,
): SlidePicture[] {
  const out: SlidePicture[] = [];
  const { sketch, picture } = session;
  const both = !!sketch?.src && !!picture?.src;
  if (sketch?.src)
    out.push({
      step: "where",
      src: sketch.src,
      view: "ai",
      keys: [sketch.src],
    });
  if (picture?.src)
    out.push({
      step: "where",
      src: picture.src,
      ...(picture.swap && { swap: picture.swap.src }),
      ...(both && { view: "plain" }),
      keys: pictureKeys(picture),
    });
  // a chapter picture shows once a stop, in any of its files: not again on
  // a later deck, nor when the opening shows it (go-further-no-repeat-pictures)
  const shown = new Set(out.flatMap(keysOf));
  session.ideaViews.forEach((k, i) => {
    const step = `read-${i + 1}`;
    const deck = readAlongCards(
      {
        body: k.body,
        quotes: k.quotes.map((q) =>
          isWorkQuote(q) || !isValidRef(q.ref) ? null : q.ref,
        ),
        verses: k.verses,
      },
      stepReadings(script?.[step]),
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
    const under = session.cardPictures ? paragraphArt(k.book, k.id) : [];
    deck.forEach((c, n) => {
      let src = images[n]?.src;
      let swap: string | undefined;
      let keys = src ? [src] : [];
      if (!src && (c.kind === "verse" || c.kind === "body")) {
        const img =
          c.kind === "verse"
            ? readingCardArt(c.ref, session.id)
            : under[c.index];
        if (img && !pictureKeys(img).some((x) => shown.has(x))) {
          src = img.src;
          swap = img.swap?.src;
          keys = pictureKeys(img);
        }
      }
      if (!src) return;
      keys.forEach((x) => shown.add(x));
      const on =
        c.kind === "body"
          ? ("idea" as const)
          : c.kind === "verse"
            ? (`verse:${c.ref}` as const)
            : undefined;
      out.push({
        step,
        card: n,
        src,
        ...(swap && { swap }),
        ...(on && { on }),
        keys,
      });
    });
  });
  return out;
}

/** The painting behind an idea's Read step (and its checkpoint): the first
 * of its pictures. */
export const ideaBackdrop = (k: {
  book: string;
  id: string;
  whereToRead?: string[];
}) => ideaPictures(k.book, k.id, k.whereToRead).find((a) => a.image)?.image;

/**
 * Every picture a Path stop shows, each once (go-further-no-repeat-pictures,
 * Rob 2026-12-23: "make sure no images repeat there - I saw the same
 * painting as earlier in go further"). The page and its test both build
 * from this:
 * - `slides`: the opening and the idea decks (slidePictures);
 * - `shownBefore(i)`: what the opening and the first i decks show, which
 *   deck i + 1 leaves off its reading cards (IdeaCards' `shownArt`);
 * - `spotlight`: the fact's picture, unless a deck has shown it;
 * - `further[i]`: idea i's Go further pictures, none shown anywhere above,
 *   behind a Read step (ideaBackdrop: faded, but there to see) or on an
 *   earlier Go further: the idea's own art (ideaPictures), then
 *   the outside picture of each chapter it sends the reader to, up to the
 *   two the open sheet sets between its sections. With nothing fresh left
 *   it gets none, and its Go further is text only.
 *
 * A person's medallion on each of their ideas is their face, as a chip is,
 * not a picture shown twice: it stays on each deck.
 */
export function stopPictures(
  session: Session,
  script: StopScript | undefined,
  fact?: BookArtImage,
) {
  const slides = slidePictures(session, script);
  const shownBefore = (i: number) =>
    slides
      .filter((p) => p.step === "where" || +p.step.slice("read-".length) <= i)
      .flatMap(keysOf);
  const shown = new Set(slides.flatMap(keysOf));
  const spotlight =
    fact && !pictureKeys(fact).some((x) => shown.has(x)) ? fact : undefined;
  if (spotlight) pictureKeys(spotlight).forEach((x) => shown.add(x));
  for (const k of session.ideaViews) {
    const behind = ideaBackdrop(k);
    if (behind) pictureKeys(behind).forEach((x) => shown.add(x));
  }
  const further = session.ideaViews.map((k) => {
    const candidates = [
      // a card's own picture stays on its card, whether or not this path
      // shows it there (BookArtSlot's `paragraph`)
      ...ideaPictures(k.book, k.id, k.whereToRead).flatMap((a) =>
        a.image && a.paragraph === undefined ? [a.image] : [],
      ),
      ...k.whereToRead.flatMap((ref) =>
        (parseRef(ref)?.ranges ?? []).flatMap((r) => {
          const img = passageChapterArt(r);
          return img ? [img] : [];
        }),
      ),
    ];
    const picked: BookArtImage[] = [];
    for (const img of candidates) {
      if (picked.length === 2) break;
      const own = pictureKeys(img);
      if (own.some((x) => shown.has(x))) continue;
      own.forEach((x) => shown.add(x));
      picked.push(img);
    }
    return picked;
  });
  return { slides, shownBefore, spotlight, further };
}

/**
 * Each Go further's pictures as the narration places them
 * (go-further-pictures-narrated): the open sheet sets the first after More
 * to know and the second after the passage, so each is told there.
 */
export function furtherPictures(further: BookArtImage[][]): SlidePicture[] {
  return further.flatMap((imgs, i) =>
    imgs.map((img, n) => ({
      step: `further-${i + 1}`,
      src: img.src,
      ...(img.swap && { swap: img.swap.src }),
      on: n === 0 ? ("deeper" as const) : ("passage" as const),
      keys: pictureKeys(img),
    })),
  );
}
