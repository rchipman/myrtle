import Image from "@/components/myrtle/media-image";
import type { BookArtImage } from "@/lib/content/schema";
import { cn } from "@/lib/cn";
import { PictureLightbox } from "@/components/myrtle/picture-lightbox";
import { sourceName } from "@/lib/source-name";
import { ArtSwap, type Swappable } from "@/components/myrtle/art-swap";
import { SkPicture } from "@/components/myrtle/skeleton";
import { creditParts } from "@/lib/credit";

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
              <>
                <SkPicture />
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
              </>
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

/** A credit that already says "via <source>" (131 world-event credits do,
 *  some before a closing "cropped") loses it, since the caption links the
 *  source itself. */
function withoutVia(credit: string, source: string) {
  const via = `, via ${source}`;
  const c = credit.trim().replace(/\.$/, "");
  const at = c.toLowerCase().indexOf(via.toLowerCase());
  return at < 0 ? credit : c.slice(0, at) + c.slice(at + via.length);
}

/** A credit with its CC licence linked to the deed, and "cropped" if the
 *  record doesn't say how the picture was changed (src/lib/credit.ts). */
function Credit({ credit }: { credit: string }) {
  const parts = creditParts(credit);
  if (!parts) return <>{credit}</>;
  return (
    <>
      {parts.before}
      <a
        href={parts.url}
        className="link-underline hover:text-ink"
        target="_blank"
        rel="noopener noreferrer license"
      >
        {parts.licence}
      </a>
      {parts.after}
    </>
  );
}

/** An outside picture's museum label, credit and source, as its caption says them. */
export function PictureCredit({
  img,
}: {
  img: Swappable & { title: string; credit: string; sourceUrl: string };
}) {
  return (
    <ArtSwap img={img}>
      {(pic) => (
        <>
          <span className="text-ink">{pic.title}.</span>{" "}
          <Credit credit={withoutVia(pic.credit, sourceName(pic.sourceUrl))} />,
          via{" "}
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
