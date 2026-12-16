"use client";

import { useState } from "react";
import { EventMark } from "@/components/myrtle/event-type-icon";
import { FilterPill } from "@/components/myrtle/filter-pill";
import { EVENT_TYPE_LABEL, type EventType } from "@/lib/event-types";

export type ElsewhereKind = EventType | "power";

/**
 * The key above an Elsewhere map (atlas-event-icons, Rob's mock B): the
 * kinds on this map, each with its mark and count, so the icons are learnt
 * before they are met. Each is a filter, as on the Atlas: none on shows
 * all; one or more on hides the pins and rows of other kinds. The map is
 * drawn on the server, so the filter is a style rule on its `scope`.
 */
export function ElsewhereKey({
  scope,
  kinds,
}: {
  /** The id of the map's wrapper, whose `[data-kinds]` pins and rows it filters. */
  scope: string;
  kinds: { kind: ElsewhereKind; count: number }[];
}) {
  const [on, setOn] = useState<ElsewhereKind[]>([]);
  const toggle = (k: ElsewhereKind) =>
    setOn(on.includes(k) ? on.filter((x) => x !== k) : [...on, k]);
  // a mixed pin shows unfiltered; under a filter its one-kind pins do
  const at = `#${scope}`;
  const hide = on.length
    ? `${at} [data-mixed]{display:none}${at} [data-kinds]:not(${on
        .map((k) => `[data-kinds~="${k}"]`)
        .join(",")}){display:none}`
    : `${at} [data-only]{display:none}`;
  return (
    <>
      <style>{hide}</style>
      <ul
        aria-label="Kinds of event on this map"
        className="mt-4 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] md:flex-wrap"
      >
        {kinds.map(({ kind, count }) => (
          <li key={kind} className="shrink-0">
            <FilterPill
              on={on.includes(kind)}
              count={count}
              onClick={() => toggle(kind)}
              className="pl-1"
            >
              <EventMark
                type={kind === "power" ? "ruler" : kind}
                power={kind === "power"}
                chosen={on.includes(kind)}
                size="xs"
              />
              {kind === "power" ? "A power" : EVENT_TYPE_LABEL[kind]}
            </FilterPill>
          </li>
        ))}
      </ul>
    </>
  );
}
