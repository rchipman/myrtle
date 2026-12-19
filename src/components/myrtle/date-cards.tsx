"use client";

import { CalendarDays } from "lucide-react";
import { yearsAgo } from "@/lib/then-now";
import type { WorldEventView } from "@/lib/world-events";
import { AroundThisTime } from "./around-this-time";
import { ChipHoverCard } from "./chip-hover-card";
import { ChipSheet } from "./chip-sheet";
import { SheetClose } from "./then-now-chip";

const count = (n: number) => n.toLocaleString("en");

/**
 * A date chip's hover card and sheet: how long ago that was, what BC and AD
 * mean, and an event from elsewhere in the world around then. Drawn in the
 * browser when first hovered or opened (seo-html-weight); the events are
 * picked on the server, so the first one is the same wherever it is drawn.
 */
export function DateCards({
  text,
  popId,
  now,
  events,
}: {
  text: string;
  popId: string;
  now: number;
  events: WorldEventView[];
}) {
  const { era, near, far } = yearsAgo(text, now);
  // h: the sheet's heading id; none for the hover card, which has no close button
  const card = (h?: string) => (
    <>
      <span className="flex items-start gap-1.5">
        <CalendarDays
          aria-hidden
          className="mt-0.5 size-4 shrink-0 text-ink-muted"
          strokeWidth={1.75}
        />
        <span className="sr-only">Date: </span>
        <span
          id={h}
          className="block min-w-0 flex-1 font-reading text-base leading-tight font-medium"
        >
          {text}
        </span>
        {h && <SheetClose popId={popId} />}
      </span>
      <span className="mt-2 block font-reading text-lg leading-snug text-ink">
        About {near === far ? count(near) : `${count(near)} to ${count(far)}`}{" "}
        years ago
      </span>
      <span className="mt-2 block leading-snug text-ink-muted">
        {era === "AD"
          ? "AD, “in the year of the Lord,” counts years from the traditional year of Jesus' birth."
          : "BC, “before Christ,” counts back from the traditional year of Jesus' birth, so larger numbers are longer ago."}{" "}
        There is no year 0.
      </span>
      {events.length > 0 && <AroundThisTime events={events} preview={!h} />}
    </>
  );
  return (
    <>
      <ChipHoverCard popId={popId}>{card()}</ChipHoverCard>
      <ChipSheet popId={popId}>{card(`${popId}-h`)}</ChipSheet>
    </>
  );
}
