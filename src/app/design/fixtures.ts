/**
 * Design-page fixtures only. Not content: nothing here is validated or shipped.
 * Quote wording is to be re-checked against data/bible once the BSB/KJV import
 * lands (the real Ruth sample idea in content/ goes through the validator).
 */
import type { IdeaCardView } from "@/components/myrtle/idea-card";
import type { EntityView } from "@/components/myrtle/entity-chip";
import { Source } from "@/lib/content/schema";
import allSources from "../../../content/sources.json";
import { getPortrait } from "@/lib/art";
import type { CardImage } from "@/lib/idea-cards";

const accent = (id: string) => getPortrait(id)?.accent;

/** Verified sources from content/sources.json (the /design page shows real citations). */
export const SOURCES: Source[] = Source.array()
  .parse(allSources)
  .filter((x) =>
    [
      "bsb",
      "kjv-ebible",
      "talmud-bava-batra-14b",
      "mjl-ruth-shavuot",
      "wikipedia-book-of-ruth",
    ].includes(x.id),
  );

export const ENTITIES: EntityView[] = [
  {
    id: "ruth",
    kind: "person",
    name: "Ruth",
    summary:
      "A Moabite widow who chose Naomi's people and God, and became great-grandmother of King David.",
    portrait: "ruth",
    accent: accent("ruth"),
    dates: "c. 1100 BC",
    certainty: "scripture",
  },
  {
    id: "david",
    kind: "person",
    name: "David",
    summary: "Shepherd, poet and king of Israel; Ruth's great-grandson.",
    portrait: "david",
    accent: accent("david"),
    dates: "c. 1000 BC",
    certainty: "scripture",
  },
  {
    id: "jerusalem",
    kind: "place",
    name: "Jerusalem",
    summary: "The city David made his capital; later the site of the Temple.",
    portrait: "jerusalem",
    accent: accent("jerusalem"),
    certainty: "consensus",
  },
  {
    id: "moab",
    kind: "place",
    name: "Moab",
    summary: "Highlands east of the Dead Sea; Ruth's homeland.",
    certainty: "consensus",
  },
  {
    id: "loyalty",
    kind: "theme",
    name: "Loyal love (hesed)",
    summary: "Steadfast, covenant kindness — love that keeps its promises.",
  },
  {
    id: "threshing-floor",
    kind: "object",
    name: "Threshing floor",
    summary: "Flat, hard ground where harvested grain was beaten and winnowed.",
  },
];

export const RUTH_BSB = {
  ref: "Ruth 1:16",
  translation: "BSB" as const,
  text: "But Ruth replied: “Do not urge me to leave you or to turn from following you. For wherever you go, I will go, and wherever you live, I will live; your people will be my people, and your God will be my God.",
};
export const RUTH_KJV = {
  ref: "Ruth 1:16",
  translation: "KJV" as const,
  text: "And Ruth said, Intreat me not to leave thee, or to return from following after thee: for whither thou goest, I will go; and where thou lodgest, I will lodge: thy people shall be my people, and thy God my God:",
};

/** Quotes with someone speaking, for the "Words of God and Jesus" specimens. */
export const SPEECH_QUOTES = [
  {
    ref: "Genesis 1:3",
    translation: "BSB" as const,
    text: "And God said, “Let there be light,” and there was light.",
    speech: [{ who: "god" as const, text: "“Let there be light,”" }],
  },
  {
    ref: "Mark 2:5",
    translation: "BSB" as const,
    text: "When Jesus saw their faith, He said to the paralytic, “Son, your sins are forgiven.”",
  },
];

export const IDEA: IdeaCardView = {
  id: "ruth-chooses-naomi",
  eyebrow: "Ruth · Loyalty in a foreign land",
  title: "An outsider chooses to belong",
  draft: true,
  body: [
    "Naomi has lost her husband and both sons, and she tells her Moabite daughters-in-law to go home. Orpah does. Ruth refuses, binding herself to Naomi, to Naomi's people, and to Naomi's God.",
    "It is a promise with no safety net. Ruth gives up her homeland for poverty in a country that may not want her, and the rest of the book turns on **that single choice**.",
  ],
  deeper: [
    "The Hebrew word the book keeps returning to is hesed: loyal, covenant love that goes beyond what duty requires. Ruth shows it to Naomi, Boaz shows it to Ruth, and the narrator suggests that God's own hesed works quietly through both.",
    "The closing genealogy makes the point that this foreign widow becomes great-grandmother of David, Israel's model king.",
  ],
  quotes: [{ quote: RUTH_BSB, alternate: RUTH_KJV }],
  whereToRead: ["Ruth 1:1-22", "Ruth 4:13-22"],
  claims: [
    {
      text: "Ruth was from Moab and married into Naomi's family.",
      certainty: "scripture",
      refs: ["Ruth 1:4"],
      sources: [],
      positions: [],
    },
    {
      text: "When the book of Ruth was written.",
      certainty: "debated",
      refs: [],
      sources: ["wikipedia-book-of-ruth", "talmud-bava-batra-14b"],
      positions: [
        {
          label: "Traditional",
          text: "The Talmud says Samuel wrote it, not long after the events it tells.",
          sources: ["talmud-bava-batra-14b"],
        },
        {
          label: "Persian period",
          text: "Many scholars date it to about 550–330 BC, after the exile.",
          sources: ["wikipedia-book-of-ruth"],
        },
      ],
    },
    {
      text: "Jewish tradition reads Ruth at the festival of Shavuot (Weeks), at the time of the spring harvest.",
      certainty: "tradition",
      refs: [],
      sources: ["mjl-ruth-shavuot"],
      positions: [],
    },
  ],
  sources: SOURCES,
  entities: ENTITIES,
  hero: { portrait: "ruth", name: "Ruth" },
};

export const STATIONS = [
  {
    number: 1,
    place: "Ur",
    title: "A call to leave",
    portrait: "abraham",
    locked: false,
  },
  {
    number: 2,
    place: "Egypt",
    title: "Out of slavery",
    portrait: "moses",
    locked: false,
    current: true,
  },
  {
    number: 3,
    place: "Jerusalem",
    title: "The city of David",
    portrait: "jerusalem",
    locked: true,
  },
  {
    number: 4,
    place: "Galilee",
    title: "Follow me",
    portrait: "peter",
    locked: true,
  },
];

export const SHELF = [
  {
    id: "jerusalem",
    name: "Jerusalem",
    portrait: "jerusalem",
    collected: true,
  },
  { id: "ark", name: "Noah's ark", portrait: "noah", collected: true },
  {
    id: "staff",
    name: "Shepherd's staff",
    portrait: "david",
    collected: false,
  },
  { id: "scroll", name: "Dead Sea Scrolls", collected: false },
  { id: "cylinder", name: "Cyrus Cylinder", collected: false },
];

/**
 * Placeholder idea-card tiles (design page only; content/art/cards.json holds
 * the real ones). Two medallions stand in for sprite-sheet tiles. The second is
 * also the idea's fallback portrait, so the deck shows the no-repeat rule.
 */
export const CARD_TILES: CardImage[] = [
  {
    src: "/art/portraits/sketch-david-medallion.webp",
    alt: "Placeholder tile: painted portrait of David.",
    kind: "tile",
  },
  {
    src: "/art/portraits/sketch-ruth-medallion.webp",
    alt: "Placeholder tile: painted portrait of Ruth.",
    kind: "tile",
  },
];
