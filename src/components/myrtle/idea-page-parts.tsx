import Image from "next/image";
import { ImageIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { ArtSlot } from "@/lib/book-art";
import type { CardImage } from "@/lib/idea-cards";
import { cn } from "@/lib/cn";
import { ReadingSurface } from "./reading-surface";

/**
 * One page of an idea card: the words first, at the top; the picture below
 * them on a phone and beside them on a wider screen, where it stays in view
 * while a long page scrolls.
 */
export function IdeaPage({
  picture,
  children,
}: {
  picture?: ReactNode;
  children: ReactNode;
}) {
  return (
    <ReadingSurface
      className={cn(
        picture &&
          "md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] md:items-start md:gap-8",
      )}
    >
      <div className="min-w-0">{children}</div>
      {picture && (
        <div className="mt-6 md:sticky md:top-2 md:mt-1">{picture}</div>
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
  className,
}: {
  slot?: ArtSlot;
  tile?: CardImage;
  preload?: boolean;
  className?: string;
}) {
  const frame = "relative aspect-[16/11] w-full overflow-hidden rounded-md";
  const img = slot?.image;
  if (img) {
    const [fx, fy] = img.focus ?? [0.5, 0.5];
    return (
      <figure className={className}>
        <div className={cn(frame, "bg-surface-sunken")}>
          <Image
            src={img.src}
            alt={img.alt}
            fill
            sizes="(min-width: 48rem) 20rem, 100vw"
            preload={preload}
            style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }}
            className="object-cover"
          />
        </div>
        <figcaption className="mt-1.5 type-ui-caption text-pretty text-ink-muted">
          {img.title} ·{" "}
          <a
            href={img.sourceUrl}
            className="underline decoration-rule-strong underline-offset-2 hover:text-ink"
          >
            {img.credit}
          </a>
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
          />
        </div>
      </figure>
    );
  if (!slot) return null;
  return (
    <figure className={className}>
      <div
        className={cn(frame, "art-placeholder grid place-items-center")}
        title={`Picture to come: ${slot.brief}`}
      >
        <ImageIcon aria-hidden className="size-8 text-ink-muted/60" />
      </div>
      <figcaption className="mt-1.5 type-ui-caption text-ink-muted">
        <span className="text-ink">Picture to come.</span> {slot.brief}
      </figcaption>
    </figure>
  );
}
