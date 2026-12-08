import type { EraId } from "@/lib/story";
import { cn } from "@/lib/cn";

/**
 * The unfinished era sketches (public/art/covers/sketch), one per era, for
 * washing in behind a card's heading: the welcome and every award toast (Rob,
 * 2026-12-08: "a nice touch"). Eight sketches cover the eleven eras, so a few
 * share.
 */
const ERA_SKETCH: Record<EraId, string> = {
  creation: "wisdom",
  patriarchs: "wilderness",
  exodus: "wilderness",
  "conquest-judges": "hill-town",
  kingdom: "kingdom",
  "divided-kingdom": "prophets",
  exile: "exile",
  return: "hill-town",
  jesus: "galilee",
  "early-church": "letters",
  "after-the-bible": "letters",
};

export const eraSketchSrc = (era: EraId) =>
  `/art/covers/sketch/${ERA_SKETCH[era] ?? "hill-town"}.webp`;

/** Books with their own sketch (public/art/covers/sketch/books). */
const BOOK_SKETCHES = new Set([
  "1-kings",
  "1-samuel",
  "2-kings",
  "2-samuel",
  "amos",
  "daniel",
  "deuteronomy",
  "esther",
  "exodus",
  "ezekiel",
  "ezra",
  "genesis",
  "haggai",
  "hosea",
  "isaiah",
  "jeremiah",
  "john",
  "jonah",
  "joshua",
  "judges",
  "lamentations",
  "leviticus",
  "luke",
  "malachi",
  "mark",
  "matthew",
  "micah",
  "nehemiah",
  "numbers",
  "psalms",
  "romans",
  "ruth",
  "zechariah",
]);

/**
 * The book's own sketch, for the top of its page and its ideas' pages (Rob,
 * 2026-12-08: "a sketch for each book ... the background of a book overview
 * page and the idea overview pages"); else its era's.
 */
export const bookSketchSrc = (book: string, era: EraId) =>
  BOOK_SKETCHES.has(book)
    ? `/art/covers/sketch/books/${book}.webp`
    : eraSketchSrc(era);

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
      style={{ backgroundImage: `url(${eraSketchSrc(era)})` }}
    />
  );
}
