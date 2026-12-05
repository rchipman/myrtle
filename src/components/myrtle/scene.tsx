import Image from "next/image";
import { cn } from "@/lib/cn";
import { getScene, SCENE_SIZE, sceneSrc } from "@/lib/scenes";

/**
 * A painted hero scene: the medallion's rectangular sibling. The brushed edges
 * are transparent in the image itself, so they fade into the page in any theme.
 *
 * - `full`: the whole 16:9 painting with its brushed edges.
 * - `band`: a wide strip cropped around the scene's focus, edges feathered in
 *   CSS: for era, session and journey headers.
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
  const [fx, fy] = scene.focus;
  return (
    <figure className={cn("relative", className)}>
      <div
        className={cn(
          "relative w-full overflow-hidden",
          variant === "full" ? "aspect-[1376/768]" : "scene-band aspect-[3/1]",
        )}
      >
        <Image
          src={sceneSrc(id)}
          alt={scene.alt}
          {...(variant === "full"
            ? SCENE_SIZE
            : {
                fill: true,
                style: { objectPosition: `${fx * 100}% ${fy * 100}%` },
              })}
          sizes={sizes}
          preload={preload}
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
    <figcaption className="mt-1 text-center font-sans text-xs text-fg-muted">
      Illustration · {title}
    </figcaption>
  );
}
