import type { EntityView } from "./entity-chip";
import { MentionButton } from "./mention-button";
import { MentionCards } from "./mention-cards";
import { PlaceMap, type PlaceMapSpot } from "./place-map";
import type { FeatureLink, NameWhere } from "@/lib/content/name-reach";

/** An entity as a mention card shows it; `key` is its glossary anchor. */
export type MentionView = EntityView & {
  key: string;
  /** What it is, when the kind's own label doesn't fit ("People", "Spirit or god"). */
  label?: string;
  /** Whether it has a glossary entry to link to (default yes). */
  glossary?: boolean;
  /** A place in the reader: the Atlas following the book at this chapter, and the place's index id. */
  map?: { href: string; focus: string; spot?: PlaceMapSpot };
  /** In the reader: where else the Bible names it (src/lib/content/name-reach.ts). */
  where?: NameWhere;
  /** In the reader: Path steps and Atlas journeys that feature it. */
  featured?: FeatureLink[];
};

/**
 * A name in the prose (a person, place, object or concept the idea is
 * tagged with) with a dashed underline. Hovering shows a small card; in the
 * Bible reader on a wide screen, pressing it opens the same card as an entry
 * in the side panel. Elsewhere pressing it opens the card as a sheet: the
 * portrait (or its stand-in medallion), what it is, the name, one line about
 * it and a link to its glossary entry.
 *
 * The same native popover as the Then & Now chips, so it shares their
 * placement: in the top layer (never clipped by a card), beside the word, and
 * flipped or centred when the word is near the edge of the screen.
 */
export function MentionChip({
  text,
  view,
  popId,
}: {
  /** The words exactly as they appear in the prose. */
  text: string;
  view: MentionView;
  /** Unique on the page. */
  popId: string;
}) {
  const map = placeMap(view, popId);
  return (
    <>
      <MentionButton
        popId={popId}
        mention={view.key}
        view={view}
        placeMap={map}
        map={view.map?.focus}
        mark={view.mark}
      >
        {text}
      </MentionButton>
      <MentionCards view={view} popId={popId} map={map} />
    </>
  );
}

/**
 * A place's still map for its cards and panel entry, drawn here on the
 * server (the chart files are server only) and shared by all three, so the
 * page carries it once.
 */
export function placeMap(view: MentionView, id: string) {
  const spot = view.map?.spot;
  if (!spot) return undefined;
  return <PlaceMap id={`${id}-map`} name={view.name} spot={spot} />;
}
