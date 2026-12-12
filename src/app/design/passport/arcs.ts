import { INK, type DRAWINGS, type Frame } from "./stamp";

export type Stop = {
  id: string;
  place: string;
  date: string;
  drawing?: keyof typeof DRAWINGS;
  frame?: Frame;
  got?: boolean;
  side?: Stop[];
};

export type Arc = {
  n: string;
  title: string;
  books: string;
  ink: string;
  stops: Stop[];
};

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
        side: [
          s("uz", "UZ", "Long ago", {
            drawing: "uz",
            frame: "circle",
            got: true,
          }),
        ],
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
      s("word", "BETHLEHEM", "", { side: [s("christmas", "THE MANGER")] }),
      s("follow", "GALILEE"),
      s("kingdom", "THE MOUNT"),
      s("who", "CAESAREA"),
      s("cross", "GOLGOTHA"),
      s("risen", "THE TOMB"),
    ],
  },
  {
    n: "VI",
    title: "To the Ends of the Earth",
    books: "Acts and the letters",
    ink: INK.silver,
    stops: [
      s("spirit", "PENTECOST"),
      s("door", "ANTIOCH", "", { side: [s("letters", "LETTERS")] }),
      s("rome", "ROME"),
    ],
  },
  {
    n: "VII",
    title: "All Things New",
    books: "Revelation",
    ink: INK.gold,
    stops: [s("lamb", "PATMOS"), s("new", "NEW JERUSALEM")],
  },
];
