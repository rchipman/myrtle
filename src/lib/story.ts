/** The eras of the grand story, left → right, as shown on the story ribbon. */
export const ERAS = [
  { id: "creation", label: "Creation" },
  { id: "patriarchs", label: "Patriarchs" },
  { id: "exodus", label: "Exodus" },
  { id: "conquest-judges", label: "Conquest & Judges" },
  { id: "kingdom", label: "Kingdom" },
  { id: "divided-kingdom", label: "Divided Kingdom" },
  { id: "exile", label: "Exile" },
  { id: "return", label: "Return" },
  { id: "jesus", label: "Jesus" },
  { id: "early-church", label: "Early Church" },
  { id: "after-the-bible", label: "After the Bible" },
] as const;
export type EraId = (typeof ERAS)[number]["id"];

export const NAV = [
  {
    href: "/read",
    label: "Read",
    blurb: "The book shelf: every book, its arcs and big ideas.",
  },
  {
    href: "/atlas",
    label: "Atlas",
    blurb: "The story on a map, moving through time.",
  },
  {
    href: "/paths",
    label: "Paths",
    blurb:
      "Guided steps through the Bible, a few minutes each, with awards to earn.",
  },
  {
    href: "/beyond",
    label: "Beyond",
    blurb: "The world around the Bible, and what came after.",
  },
] as const;
export const JOURNEY = {
  href: "/journey",
  label: "My Journey",
  blurb: "Your progress, stations, awards and collection.",
} as const;
