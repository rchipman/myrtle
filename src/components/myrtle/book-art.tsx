import Image from "next/image";
import { ImageIcon } from "lucide-react";
import type { ArtSlot } from "@/lib/book-art";
import { cn } from "@/lib/cn";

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
}: {
  slot: ArtSlot;
  shape: "hero" | "portrait";
  sizes: string;
  preload?: boolean;
  className?: string;
}) {
  const img = slot.image;
  const frame = cn(
    "relative w-full overflow-hidden",
    shape === "hero"
      ? "aspect-[16/9] rounded-t-[calc(var(--radius-md)-1px)] md:aspect-[3/1]"
      : "aspect-[3/4] rounded-sm",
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
              shape === "hero" ? "size-8" : "size-5",
            )}
          />
        </div>
        {shape === "hero" && (
          <figcaption className="px-(--space-5) pt-2 type-ui-caption text-ink-muted md:px-(--space-6)">
            <span className="text-ink">Picture to come.</span> {slot.brief}
          </figcaption>
        )}
      </figure>
    );

  const [fx, fy] = img.focus ?? [0.5, 0.5];
  return (
    <figure className={className}>
      <div className={frame}>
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
      {shape === "hero" && (
        <figcaption className="px-(--space-5) pt-2 type-ui-caption text-ink-muted md:px-(--space-6)">
          {img.title}
        </figcaption>
      )}
    </figure>
  );
}
