import Image from "@/components/myrtle/media-image";
import { cn } from "@/lib/cn";
import { getScene, SCENE_SIZE, sceneSrc } from "@/lib/scenes";

/**
 * A painted hero scene: the medallion's rectangular sibling. The brushed edges
 * are transparent in the image itself, so they fade into the page in any theme.
 *
 * - `full`: the whole 16:9 painting with its brushed edges.
 * - `band`: the 3:1 strip cut around the scene's focus at build time
 *   ({id}-band.webp), ending in the painting's own brushed edges on Parchment
 *   and feathered in CSS on Ink: for era, session and journey headers.
 */
export function SceneVignette({
  id,
  variant = "full",
  sizes = "(min-width: 72rem) 68rem, 100vw",
  preload,
  caption = true,
  className,
}: {
  id: string;
  variant?: "full" | "band";
  sizes?: string;
  preload?: boolean;
  /** Show "Illustration · title" beneath (images are labelled as illustrations). */
  caption?: boolean;
  className?: string;
}) {
  const scene = getScene(id);
  if (!scene) return null;
  return (
    <figure className={cn("relative", className)}>
      <div
        className={cn(
          "relative w-full overflow-hidden",
          variant === "full" ? "aspect-[1376/768]" : "scene-band aspect-[3/1]",
        )}
      >
        <Image
          src={sceneSrc(id, variant)}
          alt={scene.alt}
          {...(variant === "full" ? SCENE_SIZE : { fill: true })}
          sizes={sizes}
          preload={preload}
          fetchPriority={preload ? "high" : undefined}
          className={cn(
            "block size-full",
            variant === "band" && "object-cover",
          )}
        />
      </div>
      {caption && <SceneCaption title={scene.title} />}
    </figure>
  );
}

export function SceneCaption({ title }: { title: string }) {
  return (
    <figcaption className="mt-1 text-center font-ui text-xs text-ink-muted">
      Illustration · {title}
    </figcaption>
  );
}
