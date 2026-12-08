/**
 * One sheets (docs/plans/one-sheets.md, Rob, 2026-12-08: "a one sheet for
 * each type of hover card ... each should give a complete picture of the type
 * of thing"): the outline each kind of entry is written to, in the order the
 * sheet shows it, and the two or three sections its hover card lifts to make
 * the reader want the rest (Rob: "the most useful 2-3 pieces of information
 * for each sheet we can pull into the hover card to entice the user to learn
 * more").
 *
 * An entry's prose for a section lives in `sheet.sections[key]`; a sourced
 * fact joins a section with `section: key` on its claim. A section with
 * neither is left out of the sheet, never padded.
 */
import type { Entity } from "./content/schema";

export const SHEET_TYPES = [
  "person",
  "power",
  "land",
  "settlement",
  "landmark",
  "people-group",
  "god",
  "spirit",
  "other-god",
  "term",
  "theme",
] as const;
export type SheetType = (typeof SHEET_TYPES)[number];

export type SheetSection = { key: string; title: string };

export type SheetOutline = {
  label: string;
  sections: SheetSection[];
  /** The sections the hover card shows, in order, at most three. */
  hover: string[];
};

const s = (key: string, title: string): SheetSection => ({ key, title });

/** Every sheet opens the same way. */
const SHORT = s("short", "In short");

export const SHEETS: Record<SheetType, SheetOutline> = {
  person: {
    label: "Person",
    sections: [
      SHORT,
      s("when-where", "When and where"),
      s("family", "Family"),
      s("role", "Role"),
      s("story", "Their story"),
      s("words", "In their own words"),
      s("character", "What they were like"),
      s("allies-rivals", "Allies and rivals"),
      s("end", "How it ended"),
      s("later", "Later in the Bible"),
      s("outside", "Outside the Bible"),
      s("art", "In art and culture"),
      s("questions", "Questions people ask"),
    ],
    hover: ["role", "when-where", "story"],
  },
  power: {
    label: "Kingdom or empire",
    sections: [
      SHORT,
      s("period", "Time period"),
      s("height", "At its height"),
      s("capital", "Capital and great cities"),
      s("places", "Biblical places within it"),
      s("leaders", "Great leaders"),
      s("rulers", "Its rulers in the Bible story"),
      s("figures", "Biblical figures from it"),
      s("israel", "Israel and this power"),
      s("government", "Government and power structure"),
      s("religion", "Religion"),
      s("culture", "Culture"),
      s("language", "Language"),
      s("trade", "Trade and wealth"),
      s("army", "Army and war"),
      s("gifts", "Gifts to the world"),
      s("fall", "The fall"),
      s("survives", "What survives"),
      s("today", "Today"),
    ],
    hover: ["period", "capital", "gifts"],
  },
  land: {
    label: "Land",
    sections: [
      SHORT,
      s("today", "Today"),
      s("landscape", "Landscape"),
      s("borders", "Borders"),
      s("peoples", "Who lived there"),
      s("rulers", "Who ruled it"),
      s("towns", "Main towns"),
      s("events", "What happened there"),
      s("reputation", "Reputation"),
      s("living", "How people lived"),
    ],
    hover: ["today", "landscape", "events"],
  },
  settlement: {
    label: "Place",
    sections: [
      SHORT,
      s("today", "Today"),
      s("size", "Size"),
      s("setting", "Setting"),
      s("rulers", "Who ruled it"),
      s("history", "Its history"),
      s("events", "What happened here"),
      s("people", "People from here"),
      s("stood", "What stood there"),
      s("daily-life", "Daily life"),
      s("archaeology", "Archaeology"),
      s("visiting", "Visiting today"),
    ],
    hover: ["today", "size", "events"],
  },
  landmark: {
    label: "Landmark",
    sections: [
      SHORT,
      s("today", "Today"),
      s("facts", "Facts"),
      s("landscape", "Landscape"),
      s("part-in-life", "Its part in life"),
      s("events", "What happened here"),
      s("meaning", "What it came to mean"),
      s("people", "People linked to it"),
      s("route", "On the route"),
      s("visiting", "Visiting today"),
    ],
    hover: ["today", "facts", "meaning"],
  },
  "people-group": {
    label: "People",
    sections: [
      SHORT,
      s("where-when", "Where and when"),
      s("family-line", "Family line"),
      s("language", "Language"),
      s("way-of-life", "Way of life"),
      s("dress", "Dress and look"),
      s("culture", "Culture"),
      s("government", "Government"),
      s("religion", "Religion"),
      s("israel", "Israel and this people"),
      s("figures", "Key figures from them"),
      s("fate", "What became of them"),
      s("outside", "Outside the Bible"),
    ],
    hover: ["where-when", "way-of-life", "fate"],
  },
  god: {
    label: "God",
    sections: [
      SHORT,
      s("names", "Names of God"),
      s("described", "How God is described"),
      s("known", "How God made himself known"),
      s("trinity", "Father, Son and Spirit"),
      s("art", "In art"),
    ],
    hover: ["names", "known"],
  },
  spirit: {
    label: "Spirit or angel",
    sections: [
      SHORT,
      s("what", "What it is"),
      s("appearances", "Appearances"),
      s("role", "Its role"),
      s("later-thought", "How it grew in later thought"),
      s("art", "In art and culture"),
    ],
    hover: ["what", "role", "appearances"],
  },
  "other-god": {
    label: "God of the nations",
    sections: [
      SHORT,
      s("worshippers", "Who worshipped it"),
      s("domain", "What it was god of"),
      s("symbols", "Symbols and images"),
      s("worship", "Worship"),
      s("clashes", "Clashes in the Bible"),
      s("verdict", "The Bible's verdict"),
      s("outside", "Outside the Bible"),
      s("fate", "What became of it"),
    ],
    hover: ["domain", "worshippers", "clashes"],
  },
  term: {
    label: "Term",
    sections: [
      SHORT,
      s("kind", "Kind"),
      s("how", "How it worked or looked"),
      s("today-terms", "In today's terms"),
      s("why", "Why it matters here"),
      s("when", "When"),
      s("remembers", "What it remembers"),
      s("kept", "How it was kept then and now"),
      s("jesus", "Jesus and this festival"),
      s("changed", "How it changed over time"),
      s("today", "Today"),
    ],
    hover: ["today-terms", "why"],
  },
  theme: {
    label: "Theme",
    sections: [
      SHORT,
      s("words", "The words"),
      s("starts", "Where it starts"),
      s("grows", "How it grows"),
      s("passages", "Key passages"),
      s("people", "People who show it"),
      s("mix-ups", "Common mix-ups"),
      s("think", "To think about"),
      s("related", "Related themes"),
    ],
    hover: ["words", "starts"],
  },
};

/** Which sheet an entry is written to: its own choice, else its kind's. */
export function sheetTypeOf(
  e: Pick<Entity, "kind"> & {
    sheet?: { type?: SheetType };
  },
): SheetType {
  if (e.sheet?.type) return e.sheet.type;
  switch (e.kind) {
    case "person":
      return "person";
    case "place":
      return "settlement";
    case "object":
      return "term";
    case "theme":
      return "theme";
  }
}

/** The section keys a sheet type allows. */
export const sectionKeys = (t: SheetType) =>
  new Set(SHEETS[t].sections.map((x) => x.key));
