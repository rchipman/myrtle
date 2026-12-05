/**
 * Design-page fixtures only. Not content: nothing here is validated or shipped.
 * Quote wording is to be re-checked against data/bible once the BSB/KJV import
 * lands (the real Ruth sample idea in content/ goes through the validator).
 */
import type { IdeaCardView } from "@/components/myrtle/idea-card";
import type { EntityView } from "@/components/myrtle/entity-chip";
import type { Source } from "@/lib/content/schema";
import { getPortrait } from "@/lib/art";

const accent = (id: string) => getPortrait(id)?.accent;

export const SOURCES: Source[] = [
  {
    id: "bsb",
    title: "The Holy Bible, Berean Standard Bible",
    author: "Bible Hub / Berean Bible translation committee",
    year: 2023,
    url: "https://berean.bible/",
    accessed: "2026-12-05",
    type: "primary",
    license: "Public domain (CC0)",
  },
  {
    id: "kjv-ebible",
    title: "King James Version (eBible.org edition)",
    author: "eBible.org",
    url: "https://ebible.org/kjv/",
    accessed: "2026-12-05",
    type: "primary",
    license: "Public domain",
  },
  {
    id: "fixture-reference",
    title: "Ruth, Book of (fixture — replace with a verified reference work)",
    author: "Example reference",
    url: "https://example.org/ruth",
    accessed: "2026-12-05",
    type: "reference",
  },
];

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

const RUTH_BSB = {
  ref: "Ruth 1:16",
  translation: "BSB" as const,
  text: "But Ruth replied: “Do not urge me to leave you or to turn from following you. For wherever you go, I will go, and wherever you live, I will live; your people will be my people, and your God will be my God.",
};
const RUTH_KJV = {
  ref: "Ruth 1:16",
  translation: "KJV" as const,
  text: "And Ruth said, Intreat me not to leave thee, or to return from following after thee: for whither thou goest, I will go; and where thou lodgest, I will lodge: thy people shall be my people, and thy God my God:",
};

export const IDEA: IdeaCardView = {
  id: "ruth-chooses-naomi",
  eyebrow: "Ruth · Loyalty in a foreign land",
  title: "An outsider chooses to belong",
  draft: true,
  body: [
    "Naomi has lost her husband and both sons, and she tells her Moabite daughters-in-law to go home. Orpah does. Ruth refuses, binding herself to Naomi, to Naomi's people, and to Naomi's God.",
    "It is a promise with no safety net. Ruth gives up her homeland for poverty in a country that may not want her, and the rest of the book turns on that single choice.",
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
      sources: ["fixture-reference"],
      positions: [
        {
          label: "Monarchy era",
          text: "Written during or soon after David's reign, given the genealogy's focus on him.",
          sources: ["fixture-reference"],
        },
        {
          label: "After the exile",
          text: "Written after the return, perhaps as a voice for welcoming outsiders.",
          sources: ["fixture-reference"],
        },
      ],
    },
    {
      text: "Jewish tradition reads Ruth at the festival of Shavuot (Weeks), the barley-to-wheat harvest season.",
      certainty: "tradition",
      refs: [],
      sources: ["fixture-reference"],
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
