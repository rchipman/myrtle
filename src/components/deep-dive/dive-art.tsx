import Image from "next/image";
import { ImageIcon } from "lucide-react";
import type { DiveArt } from "@/lib/content/schema";
import { getScene, sceneSrc } from "@/lib/scenes";
import { cn } from "@/lib/cn";
import { PictureLightbox } from "@/components/myrtle/picture-lightbox";

/**
 * A picture on a deep dive: the wide hero across the top, or a banner inside
 * a section. It shows the named scene once that scene is approved; until then
 * a hatched placeholder says what the picture will show.
 */
export function DiveArtFigure({
  art,
  shape,
  preload,
  className,
}: {
  art: DiveArt;
  /** hero: across the top; banner: inside a section; card: the top of an index card (no caption). */
  shape: "hero" | "banner" | "card";
  preload?: boolean;
  className?: string;
}) {
  const scene = art.scene ? getScene(art.scene) : undefined;
  const frame = cn(
    "relative w-full overflow-hidden",
    {
      hero: "aspect-[16/9] rounded-lg md:aspect-[12/5]",
      banner: "aspect-[16/9] rounded-lg md:aspect-[2/1]",
      card: "aspect-[2/1] rounded-t-[calc(var(--radius-xl)-1px)]",
    }[shape],
  );

  if (!scene)
    return (
      <figure className={className}>
        <div
          className={cn(frame, "art-placeholder grid place-items-center")}
          title={`Picture to come: ${art.brief}`}
        >
          <ImageIcon aria-hidden className="size-8 text-ink-muted/60" />
        </div>
        {shape !== "card" && (
          <figcaption className="pt-2 type-ui-caption text-ink-muted">
            <span className="text-ink">Picture to come.</span> {art.brief}
          </figcaption>
        )}
      </figure>
    );

  const [fx, fy] = scene.focus ?? [0.5, 0.5];
  return (
    <figure className={className}>
      <div className={frame}>
        <Image
          src={sceneSrc(scene.id)}
          alt={scene.alt}
          fill
          sizes={
            shape === "hero"
              ? "(min-width: 1024px) 1024px, 100vw"
              : "(min-width: 768px) 720px, 100vw"
          }
          preload={preload}
          style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }}
          className="object-cover"
        />
        {/* a card is a link: no button inside it */}
        {shape !== "card" && (
          <PictureLightbox img={{ src: sceneSrc(scene.id), alt: scene.alt }} />
        )}
      </div>
    </figure>
  );
}
