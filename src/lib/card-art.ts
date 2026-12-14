import manifest from "../../content/art/cards.json";
import { getPortrait, portraitSrc, stagePortrait } from "./art";
import { CardArtManifest } from "./content/schema";
import type { CardImage, IdeaArt } from "./idea-cards";
import { SHOW_DRAFTS } from "./drafts";

const parsed = CardArtManifest.parse(manifest);

/** Drafts show while SHOW_DRAFTS is on, as for content (see `isVisible`). */
const visible = (status: "draft" | "approved") =>
  status === "approved" || SHOW_DRAFTS;

/** An idea's sprite-sheet tiles, in card order (content/art/cards.json). */
export function cardTiles(
  book: string,
  idea: string,
  ideas: CardArtManifest["ideas"] = parsed.ideas,
): CardImage[] {
  return (ideas[`${book}/${idea}`] ?? [])
    .filter((t) => visible(t.status))
    .map((t) => ({ src: t.src, alt: t.alt, kind: "tile" }));
}

/** A card's own medallion (IdeaCard.portrait), when its art may show. */
export function ownPortrait(
  own: { id: string; alt: string } | undefined,
): CardImage | undefined {
  const asset = own && getPortrait(own.id);
  if (!asset || !(asset.review === "approved" || SHOW_DRAFTS)) return undefined;
  return {
    src: portraitSrc(asset.id, "medallion"),
    alt: own.alt,
    kind: "portrait",
  };
}

/** The portrait of the first tagged person or place that has an approved one.
 * Given the card's verse ("Gen 1:31"), a person takes the life stage they are
 * at there (Adam in Eden on the first chapters, Rob 2026-12-13), not their
 * default. */
export function fallbackPortrait(
  entities: ReadonlyArray<{
    id?: string;
    kind: string;
    name: string;
    portrait?: string;
  }>,
  verse?: string,
): CardImage | undefined {
  const at = verse?.match(/^(\S+) (\d+):(\d+)/);
  for (const e of entities) {
    if (e.kind !== "person" && e.kind !== "place") continue;
    const stage =
      at && e.id
        ? stagePortrait(`${e.kind}:${e.id}`, at[1], +at[2], +at[3])
        : undefined;
    const asset = getPortrait(stage ?? e.portrait);
    if (!asset || !(asset.review === "approved" || SHOW_DRAFTS)) continue;
    return {
      src: portraitSrc(asset.id, "medallion"),
      alt: `Sketch of ${e.name}`,
      kind: "portrait",
    };
  }
  return undefined;
}

/** Everything `IdeaCards` needs to pick an image for each card. */
export function ideaCardArt(
  book: string,
  idea: string,
  entities: Parameters<typeof fallbackPortrait>[0],
  own?: { id: string; alt: string },
  /** The card's first verse, for a life-stage portrait. */
  verse?: string,
): IdeaArt {
  return {
    tiles: cardTiles(book, idea),
    portrait: ownPortrait(own) ?? fallbackPortrait(entities, verse),
  };
}
