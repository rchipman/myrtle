import manifest from "../../content/art/portraits.json";
import { PortraitAsset, type PlaceholderKind } from "./content/schema";
import { SHOW_DRAFTS } from "./drafts";

const portraits = new Map(
  manifest.portraits.map((p) => {
    const asset = PortraitAsset.parse(p);
    return [asset.id, asset] as const;
  }),
);

export function getPortrait(id: string | undefined): PortraitAsset | undefined {
  return id ? portraits.get(id) : undefined;
}

export function allPortraits(): PortraitAsset[] {
  return [...portraits.values()];
}

export function portraitSrc(
  id: string,
  variant: "medallion" | "bust" | "face" | "painted",
) {
  return `/art/portraits/${id}-${variant}.webp`;
}

/**
 * The stand-in medallion for a kind (an unfinished, faceless painting), or
 * undefined if there is none. Stand-ins awaiting Rob's review show while
 * drafts do (SHOW_DRAFTS).
 */
export function standIn(kind: PlaceholderKind | undefined): string | undefined {
  const p = kind && portraits.get(`placeholder-${kind}`);
  return p && (p.review === "approved" || SHOW_DRAFTS) ? p.id : undefined;
}

/** A journey era's setting, for a place with no portrait of its own. */
export const ERA_PLACE: Record<string, PlaceholderKind> = {
  creation: "place-patriarchs",
  patriarchs: "place-patriarchs",
  exodus: "place-israel",
  "conquest-judges": "place-israel",
  kingdom: "place-israel",
  exile: "place-exile",
  return: "place-exile",
  jesus: "place-roman",
  "early-church": "place-roman",
};

const EXILE_BOOKS = new Set(["Ezra", "Neh", "Esth", "Dan", "Ezek"]);
const NT_BOOKS = new Set(
  "Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev".split(
    " ",
  ),
);

/**
 * The stand-in kind for a name from the Bible's name index (one Myrtle has
 * not written up). People: an Egyptian, Babylonian or Persian, or Roman man
 * by the index's nation or description; otherwise a man or woman of the
 * patriarchs' time, the first century, or (between) the plain Israelite set.
 * Places: the setting of the book that first names them. Anything else: a
 * concept.
 */
export function nameStandInKind(e: {
  kind: string;
  gender?: "male" | "female";
  first?: string;
  tribe?: string;
  about?: string;
  brief?: string;
}): PlaceholderKind {
  if (e.kind === "person") {
    const woman = e.gender === "female";
    const tribe = e.tribe ?? "";
    if (!woman) {
      if (tribe === "Egypt") return "egyptian";
      if (/^(Mesopotamia|Persian?|Assyria)$/.test(tribe)) return "babylonian";
      if (tribe === "Italy" || /\b(Roman|centurion)\b/i.test(e.brief ?? ""))
        return "roman";
    }
    const about = e.about ?? "";
    if (/New Testament/.test(about))
      return woman ? "woman-first-century" : "man-first-century";
    if (/Patriarchs/.test(about) || tribe === "Early Patriarch")
      return woman ? "woman-patriarchs" : "man-patriarchs";
    return woman ? "woman" : "man";
  }
  if (e.kind !== "place") return "concept";
  const book = (e.first ?? "").split(/[.\s]/)[0];
  if (NT_BOOKS.has(book)) return "place-roman";
  if (EXILE_BOOKS.has(book)) return "place-exile";
  if (book === "Gen") return "place-patriarchs";
  return "place-israel";
}

const TERM_KIND: Record<string, PlaceholderKind> = {
  money: "artifact-coins",
  weight: "artifact-coins",
  length: "artifact-measure",
  volume: "artifact-measure",
  time: "concept",
  role: "man",
  custom: "artifact-harvest",
  word: "concept",
};

/** The stand-in kind for a Then & Now term: its own choice, else by its kind. */
export const termStandInKind = (t: {
  kind: string;
  placeholder?: PlaceholderKind;
}): PlaceholderKind => t.placeholder ?? TERM_KIND[t.kind] ?? "concept";
