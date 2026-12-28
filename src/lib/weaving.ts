/**
 * What a deep dive's weaving is made of (dive-folio-look, mock C): the signs
 * a band can carry, one to a sitting, and the dyes a dive picks from. A dive
 * names its `dye`, and each of its sittings a `sign`, in its own file; a new
 * dive that needs a new sign or dye adds it here. The colours are the wool,
 * wood and clay of a made thing, the same in every theme.
 */
import { METAL } from "./tiers";

/** Each sign, drawn on nine rows of nine stitches. */
export const WEAVING_SIGNS = {
  star: [
    "....#....",
    "....#....",
    "..#.#.#..",
    "...###...",
    "#########",
    "...###...",
    "..#.#.#..",
    "....#....",
    "....#....",
  ],
  tent: [
    "....#....",
    "...###...",
    "...###...",
    "..##.##..",
    "..##.##..",
    ".##...##.",
    ".##...##.",
    "##.....##",
    "##.....##",
  ],
  tree: [
    "...###...",
    "..#####..",
    ".#######.",
    ".#######.",
    "..#####..",
    "....#....",
    "....#....",
    "....#....",
    "..#####..",
  ],
  lamb: [
    ".........",
    ".......##",
    ".#####.##",
    "########.",
    "#######..",
    "#######..",
    ".#...#...",
    ".#...#...",
    ".........",
  ],
  reed: [
    "..#...#..",
    "..#...#..",
    ".###.###.",
    ".###.###.",
    ".###.###.",
    "..#...#..",
    "..#...#..",
    "..#...#..",
    "..#...#..",
  ],
  wave: [
    ".........",
    "..##.....",
    ".#..#....",
    "#....#..#",
    "......##.",
    "..##.....",
    ".#..#....",
    "#....#..#",
    "......##.",
  ],
  fire: [
    "....#....",
    "....##...",
    "..#.##...",
    "..####.#.",
    ".##.####.",
    ".#..#.##.",
    ".##...##.",
    "..#####..",
    "....#....",
  ],
  mount: [
    "....#....",
    "...###...",
    "...#.#...",
    "..##.##..",
    "..#...#..",
    ".##.#.##.",
    ".#.###.#.",
    "##.###.##",
    "#########",
  ],
} as const satisfies Record<string, readonly string[]>;
export type WeavingSign = keyof typeof WEAVING_SIGNS;

/** Each dye: the coloured wool, the undyed wool beside it, and the edging. */
export const WEAVING_DYES = {
  madder: { wool: "#7a2f2b", plain: "#ecdcb9", edge: "#c98a4b" },
  indigo: { wool: "#28495c", plain: "#e9dfc4", edge: "#b9713f" },
} as const;
export type WeavingDye = keyof typeof WEAVING_DYES;

/** The loom itself, the gold thread and the shadows, the same for every dive. */
export const LOOM = {
  gold: METAL.gold.metal,
  goldEdge: METAL.gold.ink,
  wood: ["#8b6543", "#6a472d", "#42291a"],
  post: "#5a3b25",
  grainDark: "#2a180d",
  grainLight: "#c79a6b",
  end: "#a27a52",
  name: "#f0dfc0",
  threadShade: "#5d4a33",
  clay: "#a5694a",
  clayEdge: "#6b3524",
  clayHole: "#4a2417",
  stitchDark: "#000",
  stitchLight: "#fff",
  clothShadow: "drop-shadow(0 4px 5px rgba(40,30,10,.32))",
  beamShadow: "drop-shadow(0 3px 3px rgba(40,30,10,.35))",
} as const;
