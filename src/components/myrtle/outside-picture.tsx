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
  className,
}: {
  img: BookArtImage;
  sizes: string;
  /** A Tailwind aspect class for the crop. */
  aspect?: string;
  preload?: boolean;
  className?: string;
}) {
  return (
    <figure className={className}>
      <div className={cn("relative w-full overflow-hidden rounded-md", aspect)}>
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
      <figcaption className="pt-2 type-ui-caption text-ink-muted">
        <PictureCredit img={img} />
      </figcaption>
    </figure>
  );
}

/** A credit that already ends "via <source>" (131 world-event credits do)
 *  loses it, since the caption links the source itself. */
function withoutVia(credit: string, source: string) {
  const tail = `, via ${source}`;
  const c = credit.trim().replace(/\.$/, "");
  return c.toLowerCase().endsWith(tail.toLowerCase())
    ? c.slice(0, -tail.length)
    : credit;
}

/** An outside picture's museum label, credit and source, as its caption says them. */
export function PictureCredit({ img }: { img: BookArtImage }) {
  return (
    <ArtSwap img={img}>
      {(pic) => (
        <>
          <span className="text-ink">{pic.title}.</span>{" "}
          {withoutVia(pic.credit, sourceName(pic.sourceUrl))}, via{" "}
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
  );
}
