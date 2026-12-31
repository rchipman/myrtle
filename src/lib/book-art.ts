import manifest from "../../content/art/books.json";
import type {
  BookArtImage,
  BookArtManifest,
  BookArtSlotKey,
} from "./content/schema";
import { SHOW_DRAFTS } from "./drafts";

// Checked by the content loader (npm run validate); no zod in the browser.
const parsed = manifest as unknown as BookArtManifest;

/** Drafts show while SHOW_DRAFTS is on, as for content (see `isVisible`). */
const visible = (status: "draft" | "approved") =>
  status === "approved" || SHOW_DRAFTS;

/** What a slot shows: a chosen image, or a placeholder that says what will go there. */
export type ArtSlot = {
  brief: string;
  image?: BookArtImage;
  /** The idea's paragraph whose Path card shows it (BookArtSlot). */
  paragraph?: number;
};

/** A book's picture for one slot; a placeholder brief when nothing is chosen. */
export function bookArt(
  book: string,
  slot: BookArtSlotKey,
): ArtSlot | undefined {
  const s = parsed.books[book]?.[slot];
  const image = s?.image && visible(s.image.status) ? s.image : undefined;
  if (slot === "hero" && !image) {
    const sketch = eraSketch(book);
    if (sketch) return { brief: s?.brief ?? sketch.alt, image: sketch };
  }
  if (!s) return undefined;
  return { brief: s.brief, image };
}

/**
 * The era sketches (Rob, 2026-12-07): eight unfinished, faceless AI covers,
 * one per stretch of the Bible, that stand in for a book's cover painting
 * until one is chosen. They live in /art/covers/sketch/, so the AI art
 * setting hides them only when it is fully off (globals.css). Drafts, like
 * the portrait stand-ins, until Rob approves them.
 */
const ERAS = {
  wilderness: {
    books: "genesis exodus leviticus numbers deuteronomy",
    alt: "An unfinished sketch of dark tents in a desert valley below a rocky mountain.",
    what: "the wilderness",
  },
  "hill-town": {
    books: "joshua judges ruth 1-samuel",
    alt: "An unfinished sketch of a stone village on a terraced hilltop among olive trees.",
    what: "the hill country of early Israel",
  },
  kingdom: {
    books: "2-samuel 1-kings 2-kings 1-chronicles 2-chronicles",
    alt: "An unfinished sketch of a walled city on a hill with the temple at the top.",
    what: "Jerusalem in the time of the kings",
  },
  wisdom: {
    books: "job psalms proverbs ecclesiastes song-of-songs",
    alt: "An unfinished sketch of a lamp and a scroll on a stone wall above a vineyard at sunrise.",
    what: "a vineyard, a lamp and a scroll",
  },
  prophets: {
    books:
      "isaiah jeremiah lamentations ezekiel hosea joel amos obadiah jonah micah nahum habakkuk zephaniah",
    alt: "An unfinished sketch of a small robed figure on a hilltop above a walled city, light breaking through clouds.",
    what: "a prophet above the city",
  },
  exile: {
    books: "daniel ezra nehemiah esther haggai zechariah malachi",
    alt: "An unfinished sketch of a stepped tower across a river and a city wall being rebuilt in front.",
    what: "Babylon and the rebuilt walls",
  },
  galilee: {
    books: "matthew mark luke john",
    alt: "An unfinished sketch of two fishing boats drawn up on the shore of a lake with a town across the water.",
    what: "the shore of Galilee",
  },
  letters: {
    books:
      "acts romans 1-corinthians 2-corinthians galatians ephesians philippians colossians 1-thessalonians 2-thessalonians 1-timothy 2-timothy titus philemon hebrews james 1-peter 2-peter 1-john 2-john 3-john jude revelation",
    alt: "An unfinished sketch of a letter, a pen, an ink pot and a clay lamp on a table by a window onto a road.",
    what: "a letter by a window onto a Roman road",
  },
} as const;

const ERA_OF = new Map(
  Object.entries(ERAS).flatMap(([era, e]) =>
    e.books.split(" ").map((b) => [b, era as keyof typeof ERAS] as const),
  ),
);

/** The era sketch a book's deck back shows with AI art set to sketches. */
export const eraSketchSrc = (book: string) => eraSketch(book)?.src;

function eraSketch(book: string): BookArtImage | undefined {
  const era = ERA_OF.get(book);
  if (!era || !SHOW_DRAFTS) return undefined;
  const e = ERAS[era];
  return {
    src: `/art/covers/sketch/${era}.webp`,
    alt: e.alt,
    title: `A sketch of ${e.what}, standing in until a painting is chosen`,
    credit: "Myrtle, AI-assisted sketch (Gemini)",
    sourceUrl: "https://myrtlebible.org/how-we-built-this",
    focus: [0.5, 0.35],
    status: "draft",
  };
}
