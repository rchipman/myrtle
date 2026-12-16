"use client";

import { EventMark } from "@/components/myrtle/event-type-icon";
import { FilterPill } from "@/components/myrtle/filter-pill";
import { cn } from "@/lib/cn";
import {
  EVENT_TYPE_LABEL,
  EVENT_TYPES,
  type EventType,
} from "@/lib/event-types";
import { KICKER, PANEL_FLOATING } from "@/lib/ui";

/**
 * "Kinds of event" (atlas-event-icons, Rob's mock B): each type on the map
 * with its mark and how many events it holds, most first, as filter pills.
 * The one place the icons are taught. None on shows every kind; one or more
 * on shows only those. A list in a panel on a wide screen, a swipe row of
 * pills under the top bar on a phone.
 */
export function EventKey({
  counts,
  on,
  onChange,
  className,
}: {
  /** Events of each type in the era shown; types with none are left out. */
  counts: Partial<Record<EventType, number>>;
  on: EventType[];
  onChange: (kinds: EventType[]) => void;
  className?: string;
}) {
  const kinds = EVENT_TYPES.filter((t) => counts[t]).sort(
    (a, b) => counts[b]! - counts[a]!,
  );
  if (!kinds.length) return null;
  const toggle = (t: EventType) =>
    onChange(on.includes(t) ? on.filter((k) => k !== t) : [...on, t]);
  return (
    <nav
      aria-label="Kinds of event"
      className={cn(
        PANEL_FLOATING,
        "sm:w-60 sm:p-3 max-sm:rounded-none max-sm:border-0 max-sm:bg-transparent max-sm:shadow-none",
        className,
      )}
    >
      <div className="flex items-center justify-between max-sm:hidden">
        <p className={KICKER}>Kinds of event</p>
        {on.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="type-ui-caption text-ink-muted link-underline hover:text-ink"
          >
            Show all
          </button>
        )}
      </div>
      <ul className="flex gap-1.5 overflow-x-auto px-3 pb-1 [scrollbar-width:none] sm:mt-2 sm:max-h-[calc(100dvh-17rem)] sm:flex-col sm:gap-1 sm:overflow-y-auto sm:px-0 sm:pb-0">
        {kinds.map((t) => (
          <li key={t} className="shrink-0">
            <FilterPill
              on={on.includes(t)}
              count={counts[t]}
              onClick={() => toggle(t)}
              className="pl-1 max-sm:bg-surface-raised max-sm:shadow-raised max-sm:aria-pressed:bg-ink sm:w-full sm:border-transparent sm:aria-pressed:border-ink"
            >
              <EventMark type={t} size="xs" chosen={on.includes(t)} />
              <span className="sm:mr-auto">{EVENT_TYPE_LABEL[t]}</span>
            </FilterPill>
          </li>
        ))}
      </ul>
    </nav>
  );
}
