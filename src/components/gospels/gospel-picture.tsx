import Image from "@/components/myrtle/media-image";
import type { GospelDifference } from "@/lib/content/schema";
import { cn } from "@/lib/cn";

/** A difference's sketch, 16:9, on its card and at the top of its page. */
export function GospelPicture({
  picture,
  sizes,
  lead = false,
  className,
}: {
  picture: NonNullable<GospelDifference["picture"]>;
  sizes: string;
  /** The page's own picture, in view as it opens. */
  lead?: boolean;
  className?: string;
}) {
  const [fx, fy] = picture.focus ?? [0.5, 0.5];
  return (
    <span
      className={cn(
        "relative block aspect-video overflow-hidden [html[data-ai-art=off]_&]:hidden",
        // on its page the sketch's paper blends into the parchment, as SideSketch's;
        // on Ink its edges fade, never a pale frame
        lead
          ? "rounded-md mix-blend-multiply dark:opacity-80 dark:mix-blend-normal dark:mask-x-from-85% dark:mask-y-from-80%"
          : "bg-surface-sunken dark:mask-b-from-70%",
        className,
      )}
    >
      <Image
        src={picture.src}
        // the card is a link named by its words; the page describes the picture
        alt={lead ? picture.alt : ""}
        fill
        sizes={sizes}
        preload={lead}
        className="object-cover"
        style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }}
      />
    </span>
  );
}
