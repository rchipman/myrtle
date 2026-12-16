import Image from "next/image";
import type { BookArtImage } from "@/lib/content/schema";
import { cn } from "@/lib/cn";
import { PictureLightbox } from "@/components/myrtle/picture-lightbox";
import { sourceName } from "@/lib/source-name";
import { ArtSwap } from "@/components/myrtle/art-swap";

export { sourceName };

/**
 * An outside picture (a public-domain painting, photo or manuscript):
 * rounded, as outside media are, and cited under it with its museum label,
 * credit and source. An artwork with nudity shows with its swap in the same
 * frame, one at a time (components/myrtle/art-swap.tsx).
 */
export function OutsidePicture({
  img,
  sizes,
  aspect = "aspect-[4/3]",
  preload,
  mat,
  className,
}: {
  img: BookArtImage;
  sizes: string;
  /** A Tailwind aspect class for the crop. */
  aspect?: string;
  preload?: boolean;
  /**
   * Show the whole picture on a sunken mat inside the frame instead of
   * cropping it to fill: for a tall or small picture in a wide frame, so no
   * face or inscription is cut off. Never drawn bigger than `max` (its own
   * size in pixels), so a small photo isn't blown up.
   */
  mat?: { max?: { width?: number; height: number } };
  className?: string;
}) {
  return (
    <figure className={className}>
      <div
        className={cn(
          "relative w-full overflow-hidden rounded-md",
          mat && "grid place-items-center bg-surface-sunken",
          aspect,
        )}
      >
        <ArtSwap img={img}>
          {(pic, paired) => {
            const [fx, fy] = pic.focus ?? [0.5, 0.5];
            const picture = (
              <Image
                src={pic.src}
                alt={pic.alt}
                fill
                sizes={sizes}
                preload={preload && !paired}
                fetchPriority={preload && !paired ? "high" : undefined}
                loading={paired ? "lazy" : undefined}
                style={
                  mat
                    ? undefined
                    : { objectPosition: `${fx * 100}% ${fy * 100}%` }
                }
                className={mat ? "object-contain" : "object-cover"}
              />
            );
            return mat ? (
              <div
                className="relative size-full"
                style={{
                  maxWidth: mat.max?.width,
                  maxHeight: mat.max?.height,
                }}
              >
                {picture}
              </div>
            ) : (
              picture
            );
          }}
        </ArtSwap>
        <PictureLightbox img={img} />
      </div>
      <figcaption className="pt-2 type-ui-caption text-ink-muted">
        <ArtSwap img={img}>
          {(pic) => (
            <>
              <span className="text-ink">{pic.title}.</span> {pic.credit}, via{" "}
              <a
                href={pic.sourceUrl}
                className="link-underline hover:text-ink"
                target="_blank"
                rel="noopener noreferrer"
              >
                {sourceName(pic.sourceUrl)}
              </a>
              .
            </>
          )}
        </ArtSwap>
      </figcaption>
    </figure>
  );
}
