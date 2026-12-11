import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { MapLink } from "@/components/bible/map-link";
import type { EntityView } from "./entity-chip";
import { Portrait } from "./portrait";
import { OriginalName, SayName } from "./say-name";
import { SheetClose } from "./then-now-chip";
import { KIND_LABEL } from "@/lib/entity-kind";
import { ChipHoverCard } from "./chip-hover-card";
import { MentionButton } from "./mention-button";
import { MentionEntry } from "./mention-entry";
import { HoverFacts } from "./hover-facts";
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
  return (
    <>
      <MentionButton
        popId={popId}
        mention={view.key}
        entry={<MentionEntry view={view} />}
        map={view.map?.focus}
        mark={view.mark}
      >
        {text}
      </MentionButton>
      <MentionCards view={view} popId={popId} />
    </>
  );
}

/**
 * A name's cards, once: the hover card and the sheet. Every chip that names
 * the same popId shares them (a chapter says "Abraham" thirty times; its
 * cards are on the page once).
 */
export function MentionCards({
  view,
  popId,
}: {
  view: MentionView;
  popId: string;
}) {
  /**
   * The hover card is the short form (Rob: "the hover cards will have to have
   * a condensed view"): summary to two lines, each fact on one line, no map;
   * the tapped sheet and the side panel keep everything.
   */
  const card = (h?: string) => {
    const compact = !h && (view.facts?.length ?? 0) > 0;
    return (
      <>
        <span className="flex items-start gap-3">
          <Portrait
            id={view.portrait ?? ""}
            alt={view.portrait ? "" : view.name}
            kind={view.kind}
            size={48}
            variant="bust"
          />
          <span className="min-w-0 flex-1">
            <span className="flex items-start">
              <span className="sr-only">
                {view.label ?? KIND_LABEL[view.kind]}:{" "}
              </span>
              <span
                id={h}
                className="block min-w-0 flex-1 font-reading text-base leading-tight font-medium"
              >
                {view.name}
              </span>
              <SheetClose popId={popId} />
            </span>
            {view.say && (
              <SayName name={view.name} say={view.say} className="mt-0.5" />
            )}
          </span>
        </span>
        <span
          className={`mt-2 leading-snug text-ink-muted ${compact ? "line-clamp-2" : "block"}`}
        >
          {view.summary}
        </span>
        <HoverFacts facts={view.facts} compact={compact} className="mt-2" />
        {!compact && view.original && (
          <OriginalName original={view.original} className="mt-2" />
        )}
        {!compact && view.map?.spot && (
          <PlaceMap
            id={`${popId}${h ? "-s" : ""}`}
            name={view.name}
            spot={view.map.spot}
            className="mt-2.5"
          />
        )}
        <span className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5">
          {view.glossary !== false && (
            <Link
              href={`/glossary/${view.key}`}
              className="inline-flex items-center gap-1 font-medium underline decoration-rule-strong underline-offset-2 hover:decoration-ink"
            >
              {compact ? "Full sheet" : "Read the full sheet"}
              <ArrowRight aria-hidden className="size-3.5" />
            </Link>
          )}
          {view.map && (
            <MapLink
              href={view.map.href}
              focus={view.map.focus}
              className="flex w-fit items-center gap-1 font-medium underline decoration-rule-strong underline-offset-2 hover:decoration-ink"
            >
              <MapPin aria-hidden className="size-3.5" />
              {compact ? "Map" : "On the map"}
            </MapLink>
          )}
          {view.dive && (
            <Link
              href={`/deep-dives/${view.dive}`}
              className="flex w-fit items-center gap-1 font-medium underline decoration-rule-strong underline-offset-2 hover:decoration-ink"
            >
              {compact ? "Deep dive" : "Take the deep dive"}
              <ArrowRight aria-hidden className="size-3.5" />
            </Link>
          )}
        </span>
      </>
    );
  };
  return (
    <>
      <ChipHoverCard popId={popId}>{card()}</ChipHoverCard>
      <span
        id={popId}
        popover="auto"
        role="dialog"
        aria-labelledby={`${popId}-h`}
        className="context-sheet border-rule bg-surface-raised font-ui text-ink"
      >
        {card(`${popId}-h`)}
      </span>
    </>
  );
}
