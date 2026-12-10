import Image from "next/image";
import type React from "react";
import { ImageIcon } from "lucide-react";
import type { ArtSlot } from "@/lib/book-art";
import { cn } from "@/lib/cn";
import { ArtSwap } from "./art-swap";
import { PictureLightbox } from "@/components/myrtle/picture-lightbox";

/** The expand button on a picture only a few rem wide. */
const SMALL_ZOOM = "top-1 right-1 size-7 [&>svg]:size-3.5";

const caption = (shape: "hero" | "banner") =>
  cn(
    "pt-2 type-ui-caption text-ink-muted",
    shape === "hero" && "px-(--space-5) md:px-(--space-6)",
  );

/**
 * A picture on an opened book: the hero across the spread or a portrait
 * beside a context row. A chosen image shows (the hero with its label; every
 * credit is listed under the spread); until then a quiet hatched placeholder says what will go there.
 */
export function BookArt({
  slot,
  shape,
  sizes,
  preload,
  className,
  children,
}: {
  slot: ArtSlot;
  /** hero: across the top of the opened spread; banner: a free-standing wide picture; card: the top of a card; portrait: beside a row. */
  shape: "hero" | "banner" | "card" | "portrait";
  sizes: string;
  preload?: boolean;
  className?: string;
  /** Laid over the picture, centred: a book's cover plate. */
  children?: React.ReactNode;
}) {
  const img = slot.image;
  const frame = cn(
    "relative w-full overflow-hidden",
    {
      hero: "aspect-[16/9] rounded-t-[calc(var(--radius-md)-1px)] md:aspect-[3/1]",
      banner: "aspect-[16/9] rounded-md md:aspect-[5/2]",
      card: "aspect-[4/3] rounded-t-[calc(var(--radius-md)-1px)]",
      portrait: "aspect-[3/4] rounded-sm",
    }[shape],
  );

  if (!img)
    return (
      <figure className={className}>
        <div
          className={cn(frame, "art-placeholder grid place-items-center")}
          title={`Picture to come: ${slot.brief}`}
        >
          <ImageIcon
            aria-hidden
            className={cn(
              "text-ink-muted/60",
              shape === "portrait" ? "size-5" : "size-8",
            )}
          />
          {children}
        </div>
        {(shape === "hero" || shape === "banner") && (
          <figcaption className={caption(shape)}>
            <span className="text-ink">Picture to come.</span> {slot.brief}
          </figcaption>
        )}
      </figure>
    );

  return (
    <figure className={className}>
      <div className={frame}>
        <ArtSwap img={img}>
          {(pic, paired) => {
            const [fx, fy] = pic.focus ?? [0.5, 0.5];
            return (
              <Image
                src={pic.src}
                alt={pic.alt}
                fill
                sizes={sizes}
                preload={preload && !paired}
                loading={paired ? "lazy" : undefined}
                style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }}
                className="object-cover"
              />
            );
          }}
        </ArtSwap>
        {children && (
          <div className="absolute inset-0 grid place-items-center">
            {children}
          </div>
        )}
        {/* Every Commons picture opens full size (Rob, 2026-12-09). */}
        <PictureLightbox
          img={img}
          className={shape === "portrait" ? SMALL_ZOOM : undefined}
        />
      </div>
      {(shape === "hero" || shape === "banner") && (
        <figcaption className={caption(shape)}>
          <ArtSwap img={img}>{(pic) => pic.title}</ArtSwap>
        </figcaption>
      )}
    </figure>
  );
}
