import { INK } from "./ink";
import type { DRAWINGS, Frame } from "./stamp";

export type Stop = {
  id: string;
  place: string;
  date: string;
  drawing?: keyof typeof DRAWINGS;
  frame?: Frame;
  got?: boolean;
  /** The gilt stamp over the ink one: the stop's questions answered. */
  gilt?: boolean;
  side?: Stop[];
};

export type Arc = {
  n: string;
  title: string;
  books: string;
  ink: string;
  stops: Stop[];
};

/** An arc is finished, and its visa stamped, once every stop on its road is; its side stops are never needed. */
export const arcDone = (arc: Arc) => arc.stops.every((x) => x.got);

export const FRAMES: Frame[] = [
  "seal",
  "square",
  "dashed",
  "diamond",
  "rings",
  "circle",
];

const s = (
  id: string,
  place: string,
  date = "",
  rest: Partial<Stop> = {},
): Stop => ({ id, place, date, ...rest });

/** Arcs 1 and 2 as far as the mock reader has come; the rest not reached. */
export const ARCS: Arc[] = [
  {
    n: "I",
    title: "In the Beginning",
    books: "Genesis",
    ink: INK.green,
    stops: [
      s("eden", "EDEN", "Before history", { drawing: "eden", got: true }),
      s("babel", "BABEL", "The distant past", { drawing: "babel", got: true }),
      s("moriah", "MORIAH", "About 2000 BC", { drawing: "moriah", got: true }),
      s("peniel", "PENIEL", "Jacob's day", { drawing: "peniel", got: true }),
      s("egypt", "EGYPT", "Joseph's day", {
        drawing: "egypt",
        got: true,
        side: [s("uz", "UZ", "Long ago", { drawing: "uz", got: true })],
      }),
    ],
  },
  {
    n: "II",
    title: "Out of Egypt",
    books: "Exodus to Deuteronomy",
    ink: INK.blue,
    stops: [
      s("horeb", "HOREB", "1400s or 1200s BC", { drawing: "horeb", got: true }),
      s("sea", "THE SEA", "Months later", { drawing: "sea", got: true }),
      s("sinai", "SINAI", "Three months on", { side: [s("feasts", "FEASTS")] }),
      s("moab", "MOAB", "Forty years on"),
    ],
  },
  {
    n: "III",
    title: "A Land and a King",
    books: "Joshua to 2 Samuel",
    ink: INK.bronze,
    stops: [
      s("jericho", "JERICHO", "After Sinai", { drawing: "jericho" }),
      s("judges", "OPHRAH", "1200 to 1050 BC", {
        drawing: "ophrah",
        side: [
          s("ruth", "BETHLEHEM", "Days of the judges", {
            drawing: "bethlehem",
          }),
        ],
      }),
      s("king", "ELAH", "1050 to 1010 BC", { drawing: "elah" }),
      s("david", "JERUSALEM", "1010 to 970 BC", {
        drawing: "davidcity",
        side: [s("psalms", "ZION", "1000 to 450 BC", { drawing: "songbook" })],
      }),
    ],
  },
  {
    n: "IV",
    title: "Kingdoms Fall and Rise",
    books: "1 Kings to Nehemiah",
    ink: INK.red,
    stops: [
      s("temple", "GIBEON", "970 to 930 BC", {
        drawing: "gibeon",
        side: [
          s("wisdom", "JERUSALEM", "Solomon's day", { drawing: "wisdom" }),
        ],
      }),
      s("split", "CARMEL", "930 to 860 BC", {
        drawing: "carmel",
        side: [
          s("jonah", "JOPPA", "The 700s BC", { drawing: "joppa" }),
          s("prophets", "TEKOA", "760 to 700 BC", { drawing: "tekoa" }),
        ],
      }),
      s("fall", "SAMARIA", "722 BC", { drawing: "samaria" }),
      s("exile", "BABYLON", "600 to 570 BC", { drawing: "babylon" }),
      s("home", "WATER GATE", "538 to 445 BC", {
        drawing: "watergate",
        side: [
          s("esther", "SUSA", "About 480 BC", { drawing: "susa" }),
          s("between", "JERUSALEM", "430 BC onward", { drawing: "menorah" }),
        ],
      }),
    ],
  },
  {
    n: "V",
    title: "The King Has Come",
    books: "The four Gospels",
    ink: INK.violet,
    stops: [
      s("word", "BETHLEHEM", "6 to 4 BC", {
        drawing: "manger",
        side: [s("christmas", "NAZARETH", "6 to 4 BC", { drawing: "lily" })],
      }),
      s("follow", "GALILEE", "About AD 28", { drawing: "fish" }),
      s("kingdom", "THE MOUNT", "AD 28 to 29", { drawing: "mount" }),
      s("who", "CAESAREA", "About AD 29", { drawing: "keys" }),
      s("cross", "GOLGOTHA", "AD 30 or 33", { drawing: "golgotha" }),
      s("risen", "THE TOMB", "The third day", { drawing: "tomb" }),
    ],
  },
  {
    n: "VI",
    title: "To the Ends of the Earth",
    books: "Acts and the letters",
    ink: INK.silver,
    stops: [
      s("spirit", "PENTECOST", "AD 30 to 34", { drawing: "flames" }),
      s("door", "CAESAREA", "AD 34 to 40", {
        drawing: "helmet",
        side: [s("letters", "LETTERS", "AD 50 to 100", { drawing: "letter" })],
      }),
      s("rome", "ROME", "AD 45 to 65", { drawing: "arch" }),
    ],
  },
  {
    n: "VII",
    title: "All Things New",
    books: "Revelation",
    ink: INK.gold,
    stops: [
      s("lamb", "PATMOS", "Near AD 95", { drawing: "patmos" }),
      s("new", "NEW JERUSALEM", "Beyond history", { drawing: "newcity" }),
    ],
  },
];

/**
 * Each stamp's frame, in reading order through the passport (side stops
 * included). A stamp never shares a frame with the three before it, so no two
 * in a row match and the one above it in the grid differs too; which of the
 * three left it gets comes from its id, so the pattern doesn't repeat.
 */
export const FRAME_OF: Record<string, Frame> = (() => {
  const out: Record<string, Frame> = {};
  const recent: Frame[] = [];
  for (const arc of ARCS)
    for (const stop of arc.stops)
      for (const x of [stop, ...(stop.side ?? [])]) {
        let h = 0;
        for (const c of x.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
        const open = FRAMES.filter((f) => !recent.includes(f));
        const f = x.frame ?? open[h % open.length];
        out[x.id] = f;
        recent.push(f);
        if (recent.length > 3) recent.shift();
      }
  return out;
})();

/**
 * A blank page after the arcs when their count is even (Joseph has 2). The
 * closing pages (the endpaper, the path's stamp page, the back cover) are
 * laid out for an odd count, so the pad keeps them on the same sides and
 * gives every leaf a back (r2-passport-even-arcs).
 */
export const arcsPad = (arcs: readonly unknown[]) =>
  arcs.length % 2 === 0 ? 1 : 0;

/** A passport's pages: cover, inside cover, one per arc, the pad, the endpaper, the last page and the back cover. */
export const passportPages = (arcs: readonly unknown[]) =>
  arcs.length + arcsPad(arcs) + 5;
