import manifest from "../../content/art/chapters.json";
import { parseRef, type Range } from "./bible/reference";
import { ChapterArtManifest, type ChapterArtImage } from "./content/schema";
import { SHOW_DRAFTS } from "./drafts";

const parsed = ChapterArtManifest.parse(manifest);

/**
 * A chapter's outside picture (a painting, a statue, a manuscript), cited
 * wherever it shows. Drafts show while SHOW_DRAFTS is on, as for content.
 */
export function chapterArt(
  osis: string,
  chapter: number,
): ChapterArtImage | undefined {
  const img = parsed.chapters[`${osis} ${chapter}`];
  return img && (img.status === "approved" || SHOW_DRAFTS) ? img : undefined;
}

/**
 * A chapter's picture for a passage read, taken by the verses read
 * (further-picture-by-verses, from idea-212: Abraham's call, Gen 11:27-12:9,
 * showed Bruegel's Tower of Babel, Gen 11:1-9). The picture of the chapter
 * the passage starts in is taken where the verses it shows (`verses`) meet
 * the passage's; one with no verses stands for the chapter from its start,
 * so it is taken only where the passage starts the chapter. Otherwise none,
 * as for a chapter with no picture.
 */
export function passageChapterArt(r: Range): ChapterArtImage | undefined {
  const { book, chapter, verse: from } = r.start;
  const img = chapterArt(book, chapter);
  if (!img) return undefined;
  if (!img.verses) return from === 1 ? img : undefined;
  const to =
    r.end.book === book && r.end.chapter === chapter ? r.end.verse : Infinity;
  const [first, last] = img.verses;
  return first <= to && last >= from ? img : undefined;
}

/**
 * Reading cards whose chapter's picture tells another story
 * (verse-card-picture-by-verses, Rob 2026-12-28: "the 18 are clearly wrong,
 * the rest are ok"): Rembrandt's storm over the mustard seed. By Path stop,
 * `wrong` is the readings he picked. The card shows none, and nor does the
 * stop's next reading from that chapter, where the picture would otherwise
 * turn up instead, unless `fits` names it. A list, not a rule by verses: most
 * pictures a few verses away still fit. reading-card-art.test.ts holds every entry
 * to a reading its stop still has.
 */
export const WRONG_PICTURES: Record<
  string,
  { wrong: readonly string[]; fits?: readonly string[] }
> = {
  // The Christmas Story
  "a-silent-priest": { wrong: ["Luke 1:13"] },
  "his-name-is-john": { wrong: ["Luke 1:63-64"] },
  "simeon-and-anna": { wrong: ["Luke 2:30-32"] },
  "egypt-then-nazareth": { wrong: ["Matt 2:14-15"] },
  // Easter Week
  "the-road-to-emmaus": { wrong: ["Luke 24:27"] },
  // Elijah: Poussin's anointing of the dying fits praying for the sick
  "elijah-comes-back": { wrong: ["Jas 5:7"], fits: ["Jas 5:16"] },
  // How We Got the Bible
  "law-prophets-writings": { wrong: ["Luke 24:44"] },
  "the-gospels-written-down": { wrong: ["Luke 1:3"] },
  // Jesus in the Old Testament
  "the-first-promise": { wrong: ["Gal 4:4"] },
  "beginning-with-moses-and-the-prophets": { wrong: ["Luke 24:27"] },
  // The Line of David
  "obed-is-born": { wrong: ["Matt 1:5"] },
  // Paul's Journeys: the earthquake print fits the earthquake
  "the-question-at-jerusalem": { wrong: ["Gal 2:3"] },
  "come-over-to-macedonia": {
    wrong: ["Acts 16:9"],
    fits: ["Acts 16:25-26"],
  },
  // Peter
  "at-the-beautiful-gate": { wrong: ["Acts 5:38-39"] },
  // The Parables of Jesus
  "the-sower": { wrong: ["Mark 4:30-32"] },
  // The Whole Story
  "ruth-in-bethlehem": { wrong: ["Matt 1:5"] },
  // Women of the Bible
  "lydia-opens-her-home": {
    wrong: ["Acts 16:9", "Phil 1:3"],
    fits: ["Acts 16:25-26"],
  },
};

/**
 * The outside picture for a reading's card: that of the chapter it starts
 * in, unless WRONG_PICTURES rules it out on this stop. The page (IdeaCards)
 * and the narration (slidePictures) both take it from here.
 */
export function readingCardArt(
  ref: string,
  stop?: string,
): ChapterArtImage | undefined {
  const at = parseRef(ref)?.ranges[0]?.start;
  if (!at) return undefined;
  const listed = stop ? WRONG_PICTURES[stop] : undefined;
  const ruledOut =
    !listed?.fits?.includes(ref) &&
    listed?.wrong.some((w) => {
      const from = parseRef(w)?.ranges[0]?.start;
      return from?.book === at.book && from.chapter === at.chapter;
    });
  return ruledOut ? undefined : chapterArt(at.book, at.chapter);
}
