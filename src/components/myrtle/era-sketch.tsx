import type { EraId } from "@/lib/story";
import { artBg } from "@/lib/art-bg";
import { cn } from "@/lib/cn";

/**
 * The unfinished era sketches (public/art/covers/sketch), one per era, for
 * washing in behind a card's heading: the welcome and every award toast (Rob,
 * 2026-12-08: "a nice touch"). Each of the eleven eras has its own (Rob, 2026-12-09: Early Church and
 * After the Bible looked the same).
 */
const ERA_SKETCH: Record<EraId, string> = {
  creation: "creation",
  patriarchs: "patriarchs",
  exodus: "wilderness",
  "conquest-judges": "hill-town",
  kingdom: "kingdom",
  "divided-kingdom": "prophets",
  exile: "exile",
  return: "return",
  jesus: "galilee",
  "early-church": "letters",
  "after-the-bible": "after-the-bible",
};

export const eraSketchSrc = (era: EraId) =>
  `/art/covers/sketch/${ERA_SKETCH[era] ?? "hill-town"}.webp`;

/**
 * The book's own sketch, for the top of its page and its ideas' pages (Rob,
 * 2026-12-08: "a sketch for each book ... the background of a book overview
 * page and the idea overview pages"). All 66 have one since 2026-12-09;
 * validate checks the files.
 */
export const bookSketchSrc = (book: string) =>
  `/art/covers/sketch/books/${book}.webp`;

/**
 * The sketch, faint, fading out downward and at the sides so its paper edges
 * never show. Put it first inside a `relative overflow-hidden` card.
 */
export function EraSketch({
  era,
  className,
}: {
  era: EraId;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-x-0 top-0 h-40 bg-size-[150%] bg-[center_42%] opacity-30 mask-b-from-15% mask-b-to-100% mask-x-from-70% mask-x-to-100% dark:opacity-20",
        className,
      )}
      // drawn at 150% of a card; the sketches are 848 wide
      style={{ backgroundImage: artBg(eraSketchSrc(era), 480) }}
    />
  );
}
