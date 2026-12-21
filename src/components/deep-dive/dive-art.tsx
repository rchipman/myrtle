import Image from "@/components/myrtle/media-image";
import { ImageIcon } from "lucide-react";
import type { BookArtImage, DiveArt } from "@/lib/content/schema";
import { getScene, sceneSrc } from "@/lib/scenes";
import { cn } from "@/lib/cn";
import { PictureLightbox } from "@/components/myrtle/picture-lightbox";
import {
  OutsidePicture,
  PictureCredit,
} from "@/components/myrtle/outside-picture";
import { ArtSwap } from "@/components/myrtle/art-swap";

type Shape = "hero" | "banner" | "card";

const ASPECT: Record<Shape, string> = {
  hero: "aspect-[16/9] md:aspect-[12/5]",
  banner: "aspect-[16/9] md:aspect-[2/1]",
  card: "aspect-[2/1]",
};
const ROUND: Record<Shape, string> = {
  hero: "rounded-lg",
  banner: "rounded-lg",
  card: "rounded-t-[calc(var(--radius-xl)-1px)]",
};
const SIZES = (shape: Shape) =>
  shape === "hero"
    ? "(min-width: 1024px) 1024px, 100vw"
    : "(min-width: 768px) 720px, 100vw";

/**
 * A picture on a deep dive: the wide hero across the top, or a banner inside
 * a section. It shows the named scene once that scene is approved, or the
 * slot's Myrtle sketch, or an openly licensed painting or photo, credited
 * under it. With both, the
 * painting stands in for the scene when the reader turns AI art to sketches
 * or off (Rob, 2026-12-09: the dive was all hatched boxes in sketches mode).
 * With neither, a hatched placeholder says what the picture will show.
 */
export function DiveArtFigure({
  art,
  shape,
  preload,
  className,
}: {
  art: DiveArt;
  /** hero: across the top; banner: inside a section; card: the top of an index card (no caption). */
  shape: Shape;
  preload?: boolean;
  className?: string;
}) {
  const scene = art.scene ? getScene(art.scene) : undefined;
  // Myrtle's own picture: the approved scene, else the slot's sketch
  const mine = scene
    ? { src: sceneSrc(scene.id), alt: scene.alt, focus: scene.focus }
    : art.sketch;
  // the sunken fill shows until the picture arrives, never a blank frame
  const frame = cn(
    "relative w-full overflow-hidden bg-surface-sunken",
    ASPECT[shape],
    ROUND[shape],
  );

  const slot = (
    <div
      className={cn(frame, "art-placeholder grid place-items-center")}
      data-tip={`Picture to come: ${art.brief}`}
    >
      <ImageIcon aria-hidden className="size-8 text-ink-muted/60" />
    </div>
  );
  if (!mine && !art.image)
    return (
      <figure
        className={className}
        data-standin="hatched"
        data-standin-for={`dive: ${art.brief}`}
      >
        {slot}
        {/* the hero's caption clears the portrait rising into its foot,
            as the credit does below */}
        {shape !== "card" && (
          <figcaption
            className={cn(
              "pt-2 type-ui-caption text-ink-muted",
              shape === "hero" && "pl-40 text-right",
            )}
          >
            <span className="text-ink">Picture to come.</span> {art.brief}
          </figcaption>
        )}
      </figure>
    );

  const painting = art.image && (
    <Painting img={art.image} shape={shape} frame={frame} preload={preload} />
  );
  // the hero's credit sits to the right, clear of the portrait that rises
  // into the picture's foot
  if (shape === "hero")
    className = cn(className, "[&_figcaption]:pl-40 [&_figcaption]:text-right");
  if (!mine) return <div className={className}>{painting}</div>;

  const [fx, fy] = mine.focus ?? [0.5, 0.5];
  const sceneFigure = (
    <figure>
      <div className={frame}>
        <Image
          src={mine.src}
          alt={mine.alt}
          fill
          sizes={SIZES(shape)}
          preload={preload}
          fetchPriority={preload ? "high" : undefined}
          // a card is small and few to a page: load it at once, so a
          // phone scrolling fast never meets an empty card
          loading={shape === "card" && !preload ? "eager" : undefined}
          style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }}
          className="object-cover"
        />
        {/* a card is a link: no button inside it */}
        {shape !== "card" && (
          <PictureLightbox img={{ src: mine.src, alt: mine.alt }} />
        )}
      </div>
    </figure>
  );
  // with AI art off, the painting stands in, else the hatched slot
  return (
    <div className={className}>
      <div data-ai-art-main>{sceneFigure}</div>
      <div data-ai-art-alt>{painting || <figure>{slot}</figure>}</div>
    </div>
  );
}

/** The openly licensed picture: credited under it, except on a card. */
function Painting({
  img,
  shape,
  frame,
  preload,
}: {
  img: BookArtImage;
  shape: Shape;
  frame: string;
  preload?: boolean;
}) {
  if (shape !== "card")
    return (
      <OutsidePicture
        img={img}
        sizes={SIZES(shape)}
        aspect={cn(ASPECT[shape], "rounded-lg bg-surface-sunken")}
        preload={preload}
      />
    );
  return (
    <div className={frame}>
      <ArtSwap img={img}>
        {(pic, paired) => {
          const [fx, fy] = pic.focus ?? [0.5, 0.5];
          return (
            <Image
              src={pic.src}
              alt={pic.alt}
              fill
              sizes={SIZES(shape)}
              loading={paired ? "lazy" : "eager"}
              style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }}
              className="object-cover"
            />
          );
        }}
      </ArtSwap>
    </div>
  );
}

/**
 * The credit for a dive picture whose own caption replaces its figcaption (a
 * figure insert, a gallery item): the outside picture's label, credit and
 * source. Where Myrtle's own picture shows first, the credit goes with the
 * painting, shown only when the reader turns AI art off.
 */
export function DiveArtCredit({ art }: { art: DiveArt }) {
  if (!art.image) return null;
  const credit = <PictureCredit img={art.image} />;
  // the same test as DiveArtFigure: a scene not (or no longer) approved
  // leaves the painting showing, credited
  const mine = (art.scene && getScene(art.scene)) || art.sketch;
  return mine ? <span data-ai-art-alt>{credit}</span> : credit;
}
