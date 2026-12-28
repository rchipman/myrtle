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

/**
 * The era the ribbon lights: on an era's own page (/eras/<era>) that era,
 * anywhere else the reader's place on the path, or the start.
 */
export function ribbonEra(page: string | null, onPath?: string): string {
  const own = page?.match(/^\/eras\/([^/]+)\/?$/)?.[1];
  return ERAS.find((e) => e.id === own)?.id ?? onPath ?? ERAS[0].id;
}

/**
 * Each era's rough span in signed years (BC negative), for setting it beside
 * world history: the Atlas's "Elsewhere in the world" and the Worlds. Broad
 * on purpose. Before the kings the dates are traditional and debated (the
 * Exodus span holds both the early and the late date), so they are shown as
 * "about" and never as fact. Creation has none.
 */
export const ERA_YEARS: Record<EraId, [number, number] | null> = {
  creation: null,
  patriarchs: [-2100, -1600],
  exodus: [-1500, -1200],
  "conquest-judges": [-1250, -1050],
  kingdom: [-1050, -930],
  "divided-kingdom": [-930, -586],
  exile: [-597, -538],
  return: [-538, -400],
  jesus: [-6, 33],
  "early-church": [30, 100],
  "after-the-bible": [100, 1650],
};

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
  blurb: "Your progress, levels, awards and collection.",
} as const;
