import type { NameEntry } from "@/lib/bible/names-core";
import type { SheetType } from "@/lib/one-sheet";

/**
 * The small glyph after a marked name in the text (Rob, 2026-12-08: "could we
 * add icons to others?"), one per kind of thing. God has none: no symbol
 * stands in for God. Readers can drop the glyphs (lib/prefs.ts, marks).
 */
export type MarkKind =
  | "person"
  | "group"
  | "power"
  | "town"
  | "land"
  | "landmark"
  | "place"
  | "spirit"
  | "other-god"
  | "object"
  | "theme";

const BY_SHEET: Record<SheetType, MarkKind | undefined> = {
  person: "person",
  "people-group": "group",
  power: "power",
  settlement: "town",
  land: "land",
  landmark: "landmark",
  god: undefined,
  spirit: "spirit",
  "other-god": "other-god",
  term: "object",
  theme: "theme",
};

/** The glyph for one of our entries, by the sheet it is written to. */
export const markOfSheet = (t: SheetType) => BY_SHEET[t];

/** Spirits in the name index (the rest of its beings are other gods). */
const SPIRITS = new Set([
  "gabriel",
  "michael",
  "satan",
  "abaddon",
  "apollyon",
  "legion",
  "beelzebul",
  "beelzebub",
]);

/** The glyph for a name in the Bible's name index that has no entry of ours. */
export function markOfName(e: Pick<NameEntry, "id" | "kind">) {
  switch (e.kind) {
    case "person":
      return "person";
    case "group":
      return "group";
    case "place":
      return "place";
    case "being":
      if (e.id === "lord" || e.id === "god") return undefined;
      return SPIRITS.has(e.id) ? "spirit" : "other-god";
    default:
      return undefined;
  }
}
