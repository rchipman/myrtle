import Image from "@/components/myrtle/media-image";
import { ArtSwap } from "@/components/myrtle/art-swap";
import { bookArt } from "@/lib/book-art";
import type { BookArtSlotKey } from "@/lib/content/schema";

/**
 * The home page doors' pictures: an openly licensed painting for each, from
 * the opened books' pictures. They were painted scenes until the Pro
 * paintings were retired (Rob, 2026-12-09: one sketch style). Decorative
 * (aria-hidden): the card's own label says where it goes.
 */
const DOOR_PLAIN: Record<string, [string, BookArtSlotKey]> = {
  "/read": ["genesis", "date"], // Ezra the scribe at his book cupboard
  "/atlas": ["zechariah", "setting"], // Lear, Jerusalem from the Mount of Olives
  "/paths": ["ruth", "hero"], // Poussin, Summer (Ruth and Boaz)
  "/beyond": ["romans", "audience"], // Bellotto, Ruins of the Forum, Rome
};

export function doorPlain(href: string) {
  const at = DOOR_PLAIN[href];
  return at ? bookArt(...at)?.image : undefined;
}

/** A door's painting and its title, or nothing for a door with none. */
export function DoorPreview({ href }: { href: string }) {
  const plain = doorPlain(href);
  if (!plain) return null;
  return (
    <div>
      <div
        aria-hidden
        className="relative h-32 overflow-hidden rounded-sm border border-rule bg-surface-sunken"
      >
        <ArtSwap img={plain}>
          {(pic, paired) => (
            <Image
              src={pic.src}
              alt=""
              fill
              sizes="(min-width: 64rem) 16rem, (min-width: 40rem) 50vw, 100vw"
              loading={paired ? "lazy" : undefined}
              style={{
                objectPosition: `${(pic.focus?.[0] ?? 0.5) * 100}% ${(pic.focus?.[1] ?? 0.5) * 100}%`,
              }}
              className="object-cover"
            />
          )}
        </ArtSwap>
      </div>
      <span className="mt-(--space-1) block type-ui-caption text-ink-muted">
        <ArtSwap img={plain}>{(pic) => pic.title}</ArtSwap>
      </span>
    </div>
  );
}
