"use client";

import Link from "@/components/myrtle/link";
import { ArrowRight, MapPin } from "lucide-react";
import type { ReactNode } from "react";
import { MapLink } from "@/components/bible/map-link";
import { KIND_LABEL } from "@/lib/entity-kind";
import { ChipHoverCard } from "./chip-hover-card";
import { ChipSheet } from "./chip-sheet";
import { HoverFacts } from "./hover-facts";
import { MapCopy } from "./map-copy";
import type { MentionView } from "./mention-chip";
import { Portrait } from "./portrait";
import { OriginalName, SayName } from "./say-name";
import { SheetClose } from "./then-now-chip";

/**
 * A name's cards, once: the hover card and the sheet. Every chip that names
 * the same popId shares them (a chapter says "Abraham" thirty times; its
 * cards are on the page once). Drawn in the browser from the name's view
 * when first hovered or opened, so the page carries the view as data once
 * rather than as markup (seo-html-weight). `map` is the place's still map,
 * drawn on the server (PlaceMap reads the chart files), when it has a spot.
 */
export function MentionCards({
  view,
  popId,
  map,
}: {
  view: MentionView;
  popId: string;
  map?: ReactNode;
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
        {!compact && map && <MapCopy className="mt-2.5">{map}</MapCopy>}
        <span className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5">
          {view.glossary !== false && (
            <Link
              href={`/glossary/${view.key}`}
              className="inline-flex items-center gap-1 font-medium link-underline"
            >
              {compact ? "Full sheet" : "Read the full sheet"}
              <ArrowRight aria-hidden className="size-3.5" />
            </Link>
          )}
          {view.map && (
            <MapLink
              href={view.map.href}
              focus={view.map.focus}
              className="flex w-fit items-center gap-1 font-medium link-underline"
            >
              <MapPin aria-hidden className="size-3.5" />
              {compact ? "Map" : "On the map"}
            </MapLink>
          )}
          {view.dive && (
            <Link
              href={`/deep-dives/${view.dive}`}
              className="flex w-fit items-center gap-1 font-medium link-underline"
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
      <ChipSheet popId={popId}>{card(`${popId}-h`)}</ChipSheet>
    </>
  );
}
