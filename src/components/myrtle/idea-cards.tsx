import Image from "@/components/myrtle/media-image";
import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { formatRef, isValidRef } from "@/lib/bible/reference";
import { readingCardArt } from "@/lib/chapter-art";
import { quoteExtras } from "@/lib/content/quote-listen";
import { passageText, quoteSegments } from "@/lib/bible/text-core";
import {
  isWorkQuote,
  type AnyQuote,
  type KeyIdea,
  type Source,
} from "@/lib/content/schema";
import {
  assignCardImages,
  hasFurther,
  buildCards,
  joinQuotes,
  readAlongCards,
  type CardImage,
  type CardSpec,
  type IdeaArt,
} from "@/lib/idea-cards";
import { CardDeck } from "./card-deck";
import { ClaimLine } from "./claim-line";
import { Disclosure } from "./disclosure";
import { DropCapParagraph, splitDropCap } from "./drop-cap";
import type { BookArtImage } from "@/lib/content/schema";
import { OutsidePicture } from "./outside-picture";
import { PassageReader } from "./passage-reader";
import { ProseText } from "./prose-text";
import { QuoteBlock, QuoteStack } from "./quote-block";
import { ReadingSlide } from "./reading-slide";
import { WorkQuoteBlock } from "./work-quote";
import { ReadingSurface } from "./reading-surface";
import { OtherPassages } from "./read-it-in-scripture";
import { SourcesList } from "./sources-list";
import { evidenceOrder, type Notes } from "@/lib/content/footnotes";
import { pictureKeys } from "@/lib/picture-work";

export type IdeaCardsProps = {
  /** A book's idea, or a Beyond idea whose quotes may come from outside the Bible. */
  idea: Pick<
    KeyIdea,
    | "id"
    | "title"
    | "body"
    | "verses"
    | "heads"
    | "deeper"
    | "whereToRead"
    | "claims"
  > & { quotes: AnyQuote[] };
  /** For quotes from outside the Bible: each source id's edition, as credited. */
  credits?: Record<string, string>;
  /** Person id to portrait id, for a person's quote's medallion. */
  portraits?: Record<string, string>;
  /**
   * Prose with Then & Now chips, built on the server (`chipParagraphs` +
   * `ChippedText`). `body[0]` is the first paragraph *after* its drop-cap
   * initial. Leave out to show the plain text.
   */
  chips?: { body: ReactNode[]; deeper: ReactNode[] };
  /** The idea's tiles and fallback portrait (`ideaCardArt` in lib/card-art). */
  art: IdeaArt;
  /** Sources cited by the idea's claims, for "Evidence". */
  sources: Source[];
  /**
   * The idea's numbered notes (`ideaSources`): each claim ends with its
   * sources' superscripts and the Sources list is numbered to match
   * (idea-inline-sources). `sources` should then be `ideaSources`' too.
   */
  notes?: Notes;
  /** Makes ids unique when one page shows the same idea twice. */
  idPrefix?: string;
  /** Inside a page section (a Path step): "Go further" is an h4, not an h2. */
  nested?: boolean;
  /** Preload the first card's image (when the cards are the top of the page). */
  preloadFirst?: boolean;
  /** End the deck with the "Go further" card (the Path shows it after the checkpoint instead). */
  withFurther?: boolean;
  /** A Path session: each summary card has its own heading (the idea's
   * title, then its `heads`) and ends with its own verse (`verses`) in place
   * of separate verse cards. Ideas without `verses` keep their quote cards. */
  paired?: boolean;
  /**
   * A narrated Path stop (path-slides-follow-narration): the readings the
   * narrator leads into, in the order read. The deck is laid out as it is
   * heard: the paragraphs, then a verse card for each reading
   * (`readAlongCards`).
   */
  readings?: string[];
  /** Each reading's lead-in as the narrator says it, printed on its slide
   * (mock B). */
  leads?: Record<string, string>;
  /** Pictures the stop has already shown (its opening, earlier decks), by
   * every key each is known by (picture-work.ts): a reading's card leaves
   * them out rather than show one twice, in any of its files
   * (go-further-no-repeat-pictures; slidePictures works out the same). */
  shownArt?: readonly string[];
  /** The picture under each paragraph, by its place in `body` (paragraphArt
   * in lib/idea-art.ts), for a Path stop with `cardPictures`. */
  under?: ReadonlyArray<BookArtImage | undefined>;
  /** The Path stop's id: a few of its readings show no picture
   * (WRONG_PICTURES in lib/chapter-art.ts). */
  stop?: string;
  className?: string;
};

/**
 * A key idea as a sequence of cards, one point per card (see lib/idea-cards.ts
 * for the order and the image rule). Layout-agnostic: it fills its container,
 * and the deck/stack switch is CSS (`.idea-deck`), so it can sit on the idea
 * page or inside a Path session. All text is inside one `ReadingSurface`.
 * (hasFurther lives in lib/idea-cards.ts, so the narration checks can ask
 * without React.)
 */

/**
 * An idea's Go further on its own, outside the deck: on the Path it opens
 * after the idea's checkpoint, once the card is earned.
 */
export function IdeaFurther({
  idea,
  chips,
  sources,
  notes,
  idPrefix = idea.id,
  nested = false,
  open = false,
  scriptureReader = false,
  pictures = [],
}: Pick<
  IdeaCardsProps,
  "idea" | "chips" | "sources" | "notes" | "idPrefix" | "nested"
> & {
  /** One open sheet, nothing folded away, under the page's own "Go
   * further" heading (the Path's checkpoint once the card is earned). */
  open?: boolean;
  /** The Read it in Scripture pilot: the passage is read in the reader, not here. */
  scriptureReader?: boolean;
  /** The idea's paintings, set between the open sheet's sections. */
  pictures?: BookArtImage[];
}) {
  if (!hasFurther(idea)) return null;
  return (
    <GoFurther
      idea={idea}
      idPrefix={idPrefix}
      nested={nested}
      open={open}
      scriptureReader={scriptureReader}
      pictures={pictures}
      deeper={(i) =>
        chips?.deeper[i] ?? <ProseText segments={idea.deeper[i]} />
      }
      sources={sources}
      notes={notes}
    />
  );
}

/** A verse as a QuoteBlock shows it: the BSB, with its Listen and the other
 * translation (the paired verse, a reading's card, Where's reading). */
export function verseView(ref: string) {
  const text = passageText("BSB", ref);
  return {
    ref: formatRef(ref),
    translation: "BSB" as const,
    text,
    ...quoteExtras({ ref, translation: "BSB", text }),
  };
}

export function IdeaCards({
  idea,
  credits,
  portraits,
  chips,
  art,
  sources,
  notes,
  idPrefix = idea.id,
  preloadFirst = false,
  nested = false,
  withFurther = true,
  paired = false,
  readings,
  leads,
  shownArt: alreadyShown = [],
  under = [],
  stop,
  className,
}: IdeaCardsProps) {
  const further = withFurther && hasFurther(idea);
  const verses = paired ? idea.verses : undefined;
  const cards = joinQuotes(
    readings
      ? readAlongCards(
          {
            body: idea.body,
            quotes: idea.quotes.map((q) =>
              isWorkQuote(q) || !isValidRef(q.ref) ? null : q.ref,
            ),
            verses,
          },
          readings,
          { further },
        )
      : buildCards(idea, { further, paired: !!verses }),
    (q) => !isWorkQuote(idea.quotes[q]),
  );
  const quoteSegs = idea.quotes.map((q) =>
    isWorkQuote(q) ? undefined : quoteSegments(q),
  );
  const images = assignCardImages(cards, art);
  // a card the idea's own art doesn't reach shows an outside picture, once a
  // deck: a paragraph its own, a reading its chapter's (every panel has
  // imagery)
  const shownArt = new Set<string>(alreadyShown);
  const outsidePictures = cards.map((c, i) => {
    if (images[i]) return undefined;
    const img =
      c.kind === "verse"
        ? readingCardArt(c.ref, stop)
        : c.kind === "body"
          ? under[c.index]
          : undefined;
    const keys = img ? pictureKeys(img) : [];
    if (!img || keys.some((k) => shownArt.has(k))) return undefined;
    keys.forEach((k) => shownArt.add(k));
    return img;
  });

  const body = (i: number) =>
    chips?.body[i] ?? (
      <ProseText
        segments={i === 0 ? splitDropCap(idea.body[0]).rest : idea.body[i]}
      />
    );
  const deeper = (i: number) =>
    chips?.deeper[i] ?? <ProseText segments={idea.deeper[i]} />;

  const content = (card: CardSpec, image: CardImage | undefined, n: number) => {
    const picture = image && (
      <CardPicture image={image} preload={preloadFirst && n === 0} />
    );
    switch (card.kind) {
      case "body": {
        // A card without its own head goes unheaded rather than repeat the
        // title (path-slide-titles-unique); validate asks for the heads.
        const outside = outsidePictures[n];
        const head =
          card.index === 0 ? idea.title : idea.heads?.[card.index - 1];
        return (
          <>
            {/* the idea's clip opens with its title, so the title is part
                of what is said and lit word by word (no wash: the body
                alone wears now-verse); later cards' heads aren't read */}
            {paired && head && (
              <h3
                className="mb-(--space-4) type-headline-m text-balance"
                data-said={card.index === 0 ? "idea" : undefined}
              >
                {head}
              </h3>
            )}
            {/* flow-root holds the floated medallion inside this block, so
                whatever follows (the scripture divider, the quote) starts
                below it, never under it. */}
            <div className="flow-root">
              {picture}
              {/* paired is the Path's deck: the idea read aloud marks its
                  words, and the verse its quote (follow along) */}
              <div
                className={cn("prose-myrtle", paired && "now-verse")}
                data-said={paired ? "idea" : undefined}
              >
                {card.index === 0 ? (
                  <DropCapParagraph rest={body(0)}>
                    {idea.body[0]}
                  </DropCapParagraph>
                ) : (
                  <p>{body(card.index)}</p>
                )}
              </div>
            </div>
            {/* words first: the picture never pushes the idea down */}
            {outside && (
              <OutsidePicture
                img={outside}
                aspect="aspect-[3/2] md:aspect-[5/2]"
                sizes="(min-width: 42rem) 38rem, 100vw"
                className="mt-(--space-5)"
              />
            )}
            {verses?.[card.index] && !card.bare && (
              <div
                className="now-verse mt-(--space-5)"
                data-said={`verse:${verses[card.index]}`}
              >
                <QuoteBlock
                  className="max-w-(--read-measure)"
                  quote={verseView(verses[card.index])}
                />
              </div>
            )}
          </>
        );
      }
      case "verse": {
        // a reading the narrator leads into, its words lit as heard: the
        // paired verse's block, on a card of its own
        const outside = outsidePictures[n];
        return (
          <>
            {picture}
            {outside && (
              <OutsidePicture
                img={outside}
                aspect="aspect-[21/9]"
                sizes="(min-width: 42rem) 38rem, 100vw"
                className="mx-auto max-w-(--read-measure)"
              />
            )}
            <div className="mt-5">
              <ReadingSlide
                verseRef={card.ref}
                lead={leads?.[card.ref]}
                quote={verseView(card.ref)}
              />
            </div>
          </>
        );
      }
      case "quote": {
        const q = idea.quotes[card.index];
        if (isWorkQuote(q))
          return (
            <>
              {picture}
              {/* The rule's icon or medallion rises above the figure; the
                  deck's track clips above its cards, so leave it room. */}
              <WorkQuoteBlock
                className="mt-5 flow-root max-w-(--read-measure)"
                quote={q}
                credit={credits?.[q.source]}
                portrait={q.person ? portraits?.[q.person] : undefined}
              />
            </>
          );
        const view = (i: number) => {
          const x = idea.quotes[i];
          if (isWorkQuote(x)) throw new Error("joined a work quote");
          return {
            ref: isValidRef(x.ref) ? formatRef(x.ref) : x.ref,
            translation: x.translation,
            text: x.text,
            ...quoteExtras(x),
            segments: quoteSegs[i],
          };
        };
        return (
          <>
            {picture}
            {/* flow-root: the quote and its divider sit beside the
                medallion, never under it. */}
            {(() => {
              const shown = [card.index, ...(card.also ?? [])];
              // on the Path's deck, each passage is marked while it is read
              // aloud (follow along); a lone one on its block
              const said = paired
                ? shown.map(
                    (i) => `verse:${(idea.quotes[i] as { ref: string }).ref}`,
                  )
                : undefined;
              return (
                <div
                  className={cn(
                    "mt-5 flow-root",
                    said?.length === 1 && "now-verse",
                  )}
                  data-said={said?.length === 1 ? said[0] : undefined}
                >
                  <QuoteStack
                    className="flow-root max-w-(--read-measure)"
                    quotes={shown.map(view)}
                    said={said && said.length > 1 ? said : undefined}
                  />
                </div>
              );
            })()}
          </>
        );
      }
      case "further":
        return (
          <GoFurther
            idea={idea}
            idPrefix={idPrefix}
            nested={nested}
            deeper={deeper}
            sources={sources}
            notes={notes}
          />
        );
    }
  };

  return (
    <ReadingSurface className={className}>
      <CardDeck
        label={`${idea.title}: idea cards`}
        names={cards.map((c) =>
          c.kind === "verse"
            ? c.ref
            : c.kind === "further"
              ? "Go further"
              : c.kind === "quote"
                ? "A quote"
                : "idea",
        )}
        cards={cards.map((c, i) => (
          <Fragment key={i}>{content(c, images[i], i)}</Fragment>
        ))}
      />
    </ReadingSurface>
  );
}

/**
 * A card's painting: a square medallion beside the text on wide screens and
 * above it on narrow ones, growing with the reading size. Its edge fades out
 * (globals.css `.card-art`), so on Ink it keeps the transparent brushed fade of
 * the hero scenes rather than showing a cream square.
 */
export function CardPicture({
  image,
  preload = false,
  className,
}: {
  image: CardImage;
  preload?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("card-art", className)} data-kind={image.kind}>
      <Image
        src={image.src}
        alt={image.alt}
        fill
        sizes="(min-width: 48rem) 240px, 216px"
        preload={preload}
        fetchPriority={preload ? "high" : undefined}
        className="object-cover"
      />
      {image.painted && (
        <Image
          src={image.painted}
          alt=""
          fill
          sizes="(min-width: 48rem) 240px, 216px"
          className="card-art-painted"
        />
      )}
    </div>
  );
}

function GoFurther({
  idea,
  idPrefix,
  nested,
  deeper,
  sources,
  notes,
  open = false,
  scriptureReader = false,
  pictures = [],
}: {
  idea: IdeaCardsProps["idea"];
  pictures?: BookArtImage[];
  idPrefix: string;
  nested: boolean;
  /** One open sheet: the sections laid out, no disclosures, no own title. */
  open?: boolean;
  scriptureReader?: boolean;
  deeper: (i: number) => ReactNode;
  sources: Source[];
  notes?: Notes;
}) {
  const h = (s: string) => `${idPrefix}-${s}`;
  const H = nested ? "h4" : "h2";
  const Sub = nested ? "h5" : "h3";
  if (open) {
    // Laid open on the step, no boxes within the card: the idea's paintings
    // between the sections, and room to breathe (Rob, 2026-12-13).
    const head = "mb-(--space-5) type-headline-s text-ink";
    const picture = (img: BookArtImage | undefined, preload = false) =>
      img && (
        <OutsidePicture
          img={img}
          aspect="aspect-[3/2]"
          preload={preload}
          sizes="(min-width: 42rem) 38rem, 100vw"
        />
      );
    return (
      <div className="space-y-(--space-8)">
        {idea.deeper.length > 0 && (
          <section aria-labelledby={h("deeper")}>
            <h3 id={h("deeper")} className={head}>
              More to know
            </h3>
            <div className="prose-myrtle">
              {idea.deeper.map((_, i) => (
                // each paragraph lit as the narrator reads it
                // (go-further-narrated)
                <p
                  key={i}
                  className="now-verse"
                  data-said={`further:deeper-${i + 1}`}
                >
                  {deeper(i)}
                </p>
              ))}
            </div>
          </section>
        )}
        {picture(pictures[0])}
        {!scriptureReader && idea.whereToRead.length > 0 && (
          <section aria-labelledby={h("where-to-read")}>
            <h3 id={h("where-to-read")} className={head}>
              Read the passage
            </h3>
            <PassageReader refs={idea.whereToRead} open said />
          </section>
        )}
        {picture(pictures[1])}
        {idea.claims.length > 0 && (
          <section aria-labelledby={h("evidence")}>
            <h3 id={h("evidence")} className={head}>
              Evidence
            </h3>
            <ul className="space-y-(--space-5)">
              {evidenceOrder(idea.claims).map((c, n) => (
                <li
                  key={c.text}
                  className="now-verse"
                  data-said={`further:claim-${n + 1}`}
                >
                  <ClaimLine claim={c} notes={notes} />
                </li>
              ))}
            </ul>
            {sources.length > 0 && (
              <div className="mt-(--space-6) border-t border-rule pt-(--space-5)">
                <SourcesList sources={sources} notes={notes} />
              </div>
            )}
          </section>
        )}
        {/* Read it in Scripture is in the step's footer; the passages
        after the first stay reachable here. */}
        {scriptureReader && idea.whereToRead.length > 1 && (
          <section aria-labelledby={h("where-to-read")}>
            <h3 id={h("where-to-read")} className={head}>
              More passages
            </h3>
            <OtherPassages refs={idea.whereToRead} />
          </section>
        )}
      </div>
    );
  }
  return (
    <div>
      <H
        id={h("further")}
        className="font-read text-read-1 leading-read-tight font-medium"
      >
        Go further
      </H>
      {(idea.deeper.length > 0 ||
        idea.whereToRead.length > 0 ||
        idea.claims.length > 0) && (
        <div className="mt-5 space-y-3">
          {idea.deeper.length > 0 && (
            <Disclosure title="More to know" depth="deeper">
              <div className="prose-myrtle">
                {idea.deeper.map((_, i) => (
                  <p key={i}>{deeper(i)}</p>
                ))}
              </div>
            </Disclosure>
          )}
          {idea.whereToRead.length > 0 && (
            <section aria-labelledby={h("where-to-read")} className="pt-2">
              <Sub
                id={h("where-to-read")}
                className="mb-3 type-ui-heading text-ink"
              >
                Read the passage
              </Sub>
              <PassageReader refs={idea.whereToRead} idPrefix={idPrefix} />
            </section>
          )}
          {idea.claims.length > 0 && (
            <Disclosure
              title="Evidence"
              hint={`${idea.claims.length} ${idea.claims.length === 1 ? "claim" : "claims"}`}
            >
              <ul className="divide-y divide-rule">
                {evidenceOrder(idea.claims).map((c) => (
                  <li key={c.text} className="py-4 first:pt-0 last:pb-0">
                    <ClaimLine claim={c} notes={notes} />
                  </li>
                ))}
              </ul>
              {sources.length > 0 && (
                <div className="mt-5 border-t border-rule pt-4">
                  <SourcesList sources={sources} notes={notes} />
                </div>
              )}
            </Disclosure>
          )}
        </div>
      )}
    </div>
  );
}
