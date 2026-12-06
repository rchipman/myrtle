import Image from "next/image";
import type { BookArtImage } from "@/lib/content/schema";
import { cn } from "@/lib/cn";

/** "Wikimedia Commons" for a Commons page, else the site's own host name. */
export const sourceName = (url: string) => {
  const host = new URL(url).hostname.replace(/^www\./, "");
  return host === "commons.wikimedia.org" ? "Wikimedia Commons" : host;
};

/**
 * An outside picture (a public-domain painting, photo or manuscript):
 * rounded, as outside media are, and cited under it with its museum label,
 * credit and source.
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
  const [fx, fy] = img.focus ?? [0.5, 0.5];
  return (
    <figure className={className}>
      <div className={cn("relative w-full overflow-hidden rounded-md", aspect)}>
        <Image
          src={img.src}
          alt={img.alt}
          fill
          sizes={sizes}
          preload={preload}
          style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }}
          className="object-cover"
        />
      </div>
      <figcaption className="pt-2 type-ui-caption text-ink-muted">
        <span className="text-ink">{img.title}.</span> {img.credit}, via{" "}
        <a
          href={img.sourceUrl}
          className="underline decoration-rule-strong underline-offset-2 hover:text-ink hover:decoration-ink"
          target="_blank"
          rel="noopener noreferrer"
        >
          {sourceName(img.sourceUrl)}
        </a>
        .
      </figcaption>
    </figure>
  );
}
