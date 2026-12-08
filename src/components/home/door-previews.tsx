import Image from "next/image";
import { bookArt } from "@/lib/book-art";
import type { BookArtSlotKey } from "@/lib/content/schema";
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

/**
 * Each door's openly licensed twin, from the opened books' pictures: what
 * shows instead of the painted scene when the reader has AI art hidden
 * (Rob, 2026-12-07), so the doors never stand blank.
 */
const DOOR_PLAIN: Record<string, [string, BookArtSlotKey]> = {
  "/read": ["genesis", "date"], // Ezra the scribe at his book cupboard
  "/atlas": ["zechariah", "setting"], // Lear, Jerusalem from the Mount of Olives
  "/paths": ["numbers", "setting"], // the Zin Valley, the wilderness road
  "/beyond": ["romans", "audience"], // Bellotto, Ruins of the Forum, Rome
};

export function doorPlain(href: string) {
  const at = DOOR_PLAIN[href];
  return at ? bookArt(...at)?.image : undefined;
}

export function ScenePreview({
  scene,
  href,
}: {
  scene: string;
  href?: string;
}) {
  const s = getScene(scene);
  const plain = href ? doorPlain(href) : undefined;
  return (
    <>
      <div data-ai-art-main={plain ? "" : undefined}>
        <SceneFrame scene={s} />
      </div>
      {plain && (
        <div data-ai-art-alt>
          <div
            aria-hidden
            className="relative h-32 overflow-hidden rounded-sm border border-rule bg-surface-sunken"
          >
            <Image
              src={plain.src}
              alt=""
              fill
              sizes="(min-width: 64rem) 16rem, (min-width: 40rem) 50vw, 100vw"
              style={{
                objectPosition: `${(plain.focus?.[0] ?? 0.5) * 100}% ${(plain.focus?.[1] ?? 0.5) * 100}%`,
              }}
              className="object-cover"
            />
          </div>
          <span className="mt-(--space-1) block type-ui-caption text-ink-muted">
            {plain.title}
          </span>
        </div>
      )}
    </>
  );
}

function SceneFrame({ scene: s }: { scene: ReturnType<typeof getScene> }) {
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
