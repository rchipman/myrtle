import Image from "next/image";
import { getScene, sceneSrc } from "@/lib/scenes";

/**
 * The home page doors' pictures: a painted scene for each (Rob, 2026-12-07),
 * cropped in past the brushed edge. Decorative (aria-hidden): the card's own
 * label says where it goes.
 */

export const DOOR_SCENES: Record<string, string> = {
  "/read": "scene-door-read",
  "/atlas": "scene-door-atlas",
  "/paths": "scene-door-paths",
  "/beyond": "scene-paul-voyage",
};

export function ScenePreview({ scene }: { scene: string }) {
  const s = getScene(scene);
  return (
    <div
      aria-hidden
      className="relative h-32 overflow-hidden rounded-sm border border-rule bg-surface-sunken"
    >
      {s && (
        <Image
          src={sceneSrc(s.id)}
          alt=""
          fill
          sizes="(min-width: 64rem) 16rem, (min-width: 40rem) 50vw, 100vw"
          style={{
            objectPosition: `${s.focus[0] * 100}% ${s.focus[1] * 100}%`,
          }}
          className="scale-[1.35] object-cover"
        />
      )}
    </div>
  );
}

/** "Illustration · title" under a door's picture. */
export function sceneNote(scene: string) {
  const title = getScene(scene)?.title;
  return title && `Illustration · ${title}`;
}
