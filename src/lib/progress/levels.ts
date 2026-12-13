/**
 * The levels (Rob, 2026-12-12, from /tfl/ideas/journey-rethink): seventeen
 * places along the story, each with its title and the portraits it opens.
 * The XP for each grows a little every level. No level opens a portrait of
 * Jesus or of God, and none ever should.
 */
export type Level = { place: string; title: string; portraits: string[] };

export const LEVELS: Level[] = [
  {
    place: "Eden",
    title: "Wanderer",
    portraits: ["placeholder-theme-creation", "placeholder-theme-image-of-god"],
  },
  {
    place: "Ur",
    title: "Wanderer",
    portraits: ["placeholder-place-patriarchs", "placeholder-man-patriarchs"],
  },
  {
    place: "Canaan",
    title: "Pilgrim",
    portraits: ["placeholder-woman-patriarchs", "placeholder-theme-blessing"],
  },
  {
    place: "Egypt",
    title: "Pilgrim",
    portraits: ["placeholder-egyptian", "placeholder-theme-covenant"],
  },
  {
    place: "The Wilderness",
    title: "Pilgrim",
    portraits: ["placeholder-theme-law", "placeholder-artifact-altar"],
  },
  {
    place: "The Promised Land",
    title: "Traveler",
    portraits: [
      "placeholder-place-israel",
      "placeholder-theme-loyalty",
      "placeholder-artifact-harvest",
    ],
  },
  {
    place: "Jerusalem",
    title: "Traveler",
    portraits: ["placeholder-artifact-scroll", "placeholder-theme-hope"],
  },
  {
    place: "Exile in Babylon",
    title: "Traveler",
    portraits: ["placeholder-place-exile", "placeholder-babylonian"],
  },
  {
    place: "The Return",
    title: "Scribe",
    portraits: ["placeholder-theme-forgiveness", "placeholder-theme-faith"],
  },
  {
    place: "Bethlehem",
    title: "Scribe",
    portraits: ["sketch-noah", "sketch-abraham", "sketch-ruth"],
  },
  {
    place: "Galilee",
    title: "Scribe",
    portraits: ["sketch-joseph", "sketch-moses", "sketch-jonah"],
  },
  {
    place: "Jerusalem",
    title: "Messenger",
    portraits: ["sketch-david", "sketch-solomon", "sketch-jeremiah"],
  },
  {
    place: "Pentecost",
    title: "Messenger",
    portraits: [
      "sketch-mary",
      "sketch-john-the-baptist",
      "sketch-mary-magdalene",
    ],
  },
  {
    place: "Antioch",
    title: "Messenger",
    portraits: ["sketch-peter", "sketch-john-son-of-zebedee", "sketch-andrew"],
  },
  {
    place: "Ephesus",
    title: "Witness",
    portraits: ["sketch-barnabas", "sketch-timothy", "sketch-luke"],
  },
  {
    place: "Rome",
    title: "Witness",
    portraits: ["sketch-stephen", "sketch-paul"],
  },
  {
    place: "To the ends of the earth",
    title: "Storykeeper",
    portraits: [
      "sketch-jerusalem",
      "placeholder-theme-kingdom-of-god",
      "placeholder-theme-love",
    ],
  },
];
export const XP_AT = LEVELS.map((_, i) => 40 * i + (15 * i * (i - 1)) / 2);

/** The level (1-based) a total of XP reaches. */
export const levelFor = (xp: number) => XP_AT.filter((x) => x <= xp).length;

/** Every portrait the levels up to `level` open, in order. */
export const portraitsTo = (level: number) =>
  LEVELS.slice(0, level).flatMap((l) => l.portraits);

/** Where a total of XP stands: the level, its place, and the way to the next. */
export function levelStanding(xp: number) {
  const level = Math.max(1, levelFor(xp));
  const at = XP_AT[level - 1];
  const nextAt = XP_AT[level];
  return {
    level,
    here: LEVELS[level - 1],
    next: LEVELS[level] as (typeof LEVELS)[number] | undefined,
    toNext: nextAt === undefined ? 0 : nextAt - xp,
    along: nextAt === undefined ? 100 : ((xp - at) / (nextAt - at)) * 100,
  };
}
