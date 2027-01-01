import Image from "@/components/myrtle/media-image";
import { PictureLightbox } from "@/components/myrtle/picture-lightbox";
import type { ReactNode, Ref } from "react";
import type { ArtSlot } from "@/lib/book-art";
import type { CardImage } from "@/lib/idea-cards";
import { cn } from "@/lib/cn";
import { ReadingSurface } from "./reading-surface";
import { ArtSwap } from "./art-swap";
import { PictureCredit } from "@/components/myrtle/outside-picture";

/** A deck page with little on it sits in the middle of the card's height
 * (idea-deck-order, mock B); a longer one grows from there and scrolls. */
export const DECK_MIDDLE =
  "flex min-h-[calc(100cqh-3rem)] flex-col justify-center";

/**
 * A deck page that asks one thing (read the chapter, level up the card): a
 * mark, a title and a line in the middle of the card, then its one filled
 * button and any quiet links as children.
 */
export function DeckInvitation({
  mark,
  title,
  line,
  level: H = "h3",
  heading,
  children,
}: {
  /** An icon, or the reader's card. */
  mark: ReactNode;
  title: string;
  line: string;
  level?: "h2" | "h3";
  heading?: Ref<HTMLHeadingElement>;
  children: ReactNode;
}) {
  return (
    <div className={cn(DECK_MIDDLE, "items-center text-center")}>
      {mark}
      <H
        ref={heading}
        // an end slide's heading takes the focus
        tabIndex={H === "h2" ? -1 : undefined}
        className="mt-(--space-4) type-headline-m text-balance outline-none"
      >
        {title}
      </H>
      <p className="mt-(--space-3) max-w-[26rem] type-lead text-pretty text-ink-muted">
        {line}
      </p>
      {children}
    </div>
  );
}

/**
 * One page of an idea card: the words first; the picture below
 * them on a phone and beside them on a wider screen, where it stays in view
 * while a long page scrolls.
 */
export function IdeaPage({
  picture,
  stacked,
  middle,
  children,
}: {
  picture?: ReactNode;
  /** The picture below the words at every width (the opening page, where
   * there is no paragraph to sit beside). */
  stacked?: boolean;
  /** In the middle of the card's height (DECK_MIDDLE): words alone, or the
   * words and their picture as one block, their tops level. */
  middle?: boolean;
  children: ReactNode;
}) {
  return (
    <ReadingSurface
      className={cn(
        // A title page: see .idea-opening in globals.css.
        stacked && "idea-opening",
        middle && DECK_MIDDLE,
        picture &&
          !stacked &&
          // content-center: DECK_MIDDLE's justify-center, for a grid
          "md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] md:content-center md:items-start md:gap-8",
      )}
    >
      <div
        className={cn(
          "idea-opening-words min-w-0",
          // one column at the reader's own measure, in the middle of the card
          middle && !picture && "mx-auto w-full max-w-(--read-measure)",
        )}
      >
        {children}
      </div>
      {picture && (
        <div
          className={
            stacked ? "idea-opening-picture" : "mt-6 md:sticky md:top-2 md:mt-1"
          }
        >
          {picture}
        </div>
      )}
    </ReadingSurface>
  );
}

/**
 * A page's picture inside the idea card: a painting or photo across the top
 * of the page with its label and credit, an illustrated tile on its cream
 * canvas; nothing until one is chosen (no slot waits for it).
 */
export function PagePicture({
  slot,
  tile,
  preload,
  wide,
  sizes,
  className,
}: {
  slot?: ArtSlot;
  tile?: CardImage;
  preload?: boolean;
  /** Under the title on a wider screen: the painting kept whole, as large as the card's height allows. */
  wide?: boolean;
  /** How wide it is drawn, when not a card page's own width. */
  sizes?: string;
  className?: string;
}) {
  const frame = cn(
    "relative aspect-[16/11] w-full overflow-hidden rounded-md",
    wide && "md:aspect-[3/2]",
  );
  const img = slot?.image;
  if (img) {
    return (
      <figure
        className={cn(
          // On the opening: as large as the card's height allows, kept whole.
          wide && "idea-opening-figure",
          className,
        )}
      >
        <div className={cn(frame, "bg-surface-sunken")}>
          <ArtSwap img={img}>
            {(pic, paired) => {
              const [fx, fy] = pic.focus ?? [0.5, 0.5];
              return (
                <Image
                  src={pic.src}
                  alt={pic.alt}
                  fill
                  sizes={
                    sizes ??
                    (wide
                      ? "(min-width: 48rem) 50rem, 100vw"
                      : "(min-width: 48rem) 20rem, 100vw")
                  }
                  preload={preload && !paired}
                  fetchPriority={preload && !paired ? "high" : undefined}
                  loading={paired ? "lazy" : undefined}
                  style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }}
                  className="object-cover"
                />
              );
            }}
          </ArtSwap>
          <PictureLightbox img={img} />
        </div>
        <figcaption className="mt-1.5 type-ui-caption text-pretty text-ink-muted">
          <PictureCredit img={img} />
        </figcaption>
      </figure>
    );
  }
  if (tile)
    return (
      <figure className={className}>
        <div className="card-art mx-auto" data-kind={tile.kind}>
          <Image
            src={tile.src}
            alt={tile.alt}
            width={320}
            height={320}
            preload={preload}
            fetchPriority={preload ? "high" : undefined}
          />
          {tile.painted && (
            <Image
              src={tile.painted}
              alt=""
              width={320}
              height={320}
              className="card-art-painted"
            />
          )}
        </div>
      </figure>
    );
  // A slot with no picture yet shows nothing, and the page closes up
  // around it (idea-page-no-empty-slot, Rob, 2026-12-25: "if there is no
  // picture we dont want the layout to leave space for a placehodler"). The
  // brief stays in content for a later fill.
  return null;
}
