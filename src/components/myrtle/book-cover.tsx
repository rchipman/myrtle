import Image from "@/components/myrtle/media-image";
import { ArtSwap } from "./art-swap";
import type { ShelfBook } from "@/lib/content/shelf";
import { cn } from "@/lib/cn";

/**
 * A book's cover picture as a small framed thumbnail. Size it with
 * className; without a picture it is the hatched picture-to-come slot. The
 * image is the frame's direct child, so hidden AI art hatches the frame too.
 */
export function BookCover({
  cover,
  sizes,
  className,
  alt = "",
}: {
  cover: ShelfBook["cover"];
  sizes: string;
  className?: string;
  alt?: string;
}) {
  return (
    <span
      aria-hidden={alt ? undefined : true}
      className={cn(
        "relative block shrink-0 overflow-hidden rounded-sm bg-surface-sunken shadow-[0_0_0_1px_var(--rule)]",
        !cover && "art-placeholder",
        className,
      )}
      data-standin={cover ? undefined : "hatched"}
      data-standin-for={cover ? undefined : "book cover"}
    >
      {cover && (
        <ArtSwap img={cover}>
          {(pic, paired) => {
            const [x, y] = pic.focus ?? [0.5, 0.4];
            return (
              <Image
                src={pic.src}
                alt={alt}
                fill
                sizes={sizes}
                loading={paired ? "lazy" : undefined}
                className="object-cover"
                style={{ objectPosition: `${x * 100}% ${y * 100}%` }}
              />
            );
          }}
        </ArtSwap>
      )}
    </span>
  );
}
