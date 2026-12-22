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
 * place worked out here.
 */
import "server-only";
import { isValidRef, parseRef } from "@/lib/bible/reference";
import { ideaCardArt } from "@/lib/card-art";
import { chapterArt } from "@/lib/chapter-art";
import { assignCardImages, readAlongCards } from "@/lib/idea-cards";
import { isWorkQuote } from "./schema";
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
  /** On a reading's card: the reading's ref. On an idea's first card: "idea". */
  on?: "idea" | `verse:${string}`;
  /** The opening's lead: the sketch shows with AI art on, the painting off. */
  view?: "ai" | "plain";
};

type Session = FoundSession["session"];

export function slidePictures(
  session: Session,
  script: StopScript | undefined,
): SlidePicture[] {
  const out: SlidePicture[] = [];
  const { sketch, picture } = session;
  const both = !!sketch?.src && !!picture?.src;
  if (sketch?.src)
    out.push({ step: "where", src: sketch.src, ...(both && { view: "ai" }) });
  if (picture?.src)
    out.push({
      step: "where",
      src: picture.src,
      ...(picture.swap && { swap: picture.swap.src }),
      ...(both && { view: "plain" }),
    });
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
    const shown = new Set<string>();
    deck.forEach((c, n) => {
      let src = images[n]?.src;
      let swap: string | undefined;
      if (!src && c.kind === "verse") {
        const at = parseRef(c.ref)?.ranges[0]?.start;
        const img = at && chapterArt(at.book, at.chapter);
        if (img && !shown.has(img.src)) {
          src = img.src;
          swap = img.swap?.src;
        }
      }
      if (!src) return;
      shown.add(src);
      const on =
        c.kind === "body" && c.index === 0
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
      });
    });
  });
  return out;
}
