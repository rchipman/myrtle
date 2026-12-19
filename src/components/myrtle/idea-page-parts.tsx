import Image from "next/image";
import { PictureLightbox } from "@/components/myrtle/picture-lightbox";
import { ImageIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { ArtSlot } from "@/lib/book-art";
import type { CardImage } from "@/lib/idea-cards";
import { cn } from "@/lib/cn";
import { ReadingSurface } from "./reading-surface";
import { ArtSwap } from "./art-swap";
import { creditLine } from "@/lib/credit";

/**
 * One page of an idea card: the words first, at the top; the picture below
 * them on a phone and beside them on a wider screen, where it stays in view
 * while a long page scrolls.
 */
export function IdeaPage({
  picture,
  stacked,
  children,
}: {
  picture?: ReactNode;
  /** The picture below the words at every width (the opening page, where
   * there is no paragraph to sit beside). */
  stacked?: boolean;
  children: ReactNode;
}) {
  return (
    <ReadingSurface
      className={cn(
        // A title page: see .idea-opening in globals.css.
        stacked && "idea-opening",
        picture &&
          !stacked &&
          "md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] md:items-start md:gap-8",
      )}
    >
      <div className="idea-opening-words min-w-0">{children}</div>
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
 * canvas, or (until one is chosen) the quiet hatched placeholder that says
 * what will go there.
 */
export function PagePicture({
  slot,
  tile,
  preload,
  wide,
  className,
}: {
  slot?: ArtSlot;
  tile?: CardImage;
  preload?: boolean;
  /** Under the title on a wider screen: the painting kept whole, as large as the card's height allows. */
  wide?: boolean;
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
                    wide
                      ? "(min-width: 48rem) 50rem, 100vw"
                      : "(min-width: 48rem) 20rem, 100vw"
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
          <ArtSwap img={img}>
            {(pic) => (
              <>
                {pic.title} ·{" "}
                <a
                  href={pic.sourceUrl}
                  className="link-underline hover:text-ink"
                >
                  {creditLine(pic.credit)}
                </a>
              </>
            )}
          </ArtSwap>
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
  if (!slot) return null;
  return (
    <figure className={className}>
      <div
        className={cn(frame, "art-placeholder grid place-items-center")}
        data-tip={`Picture to come: ${slot.brief}`}
      >
        <ImageIcon aria-hidden className="size-8 text-ink-muted/60" />
      </div>
      <figcaption className="mt-1.5 type-ui-caption text-ink-muted">
        <span className="text-ink">Picture to come.</span> {slot.brief}
      </figcaption>
    </figure>
  );
}
