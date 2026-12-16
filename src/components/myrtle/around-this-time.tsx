"use client";

import { useState } from "react";
import { EventMark } from "@/components/myrtle/event-type-icon";
import { EVENT_TYPE_LABEL } from "@/lib/event-types";
import type { WorldEventView } from "@/lib/world-events";

/**
 * The date card's "Around the same time": one event from elsewhere in the
 * world, and "Another" to walk the rest. The order is set on the server, so
 * the first event is the same in both renders.
 */
export function AroundThisTime({
  events,
  preview = false,
}: {
  events: WorldEventView[];
  /** In the hover card: clickable, but kept out of the tab order (the sheet has the real one). */
  preview?: boolean;
}) {
  const [at, setAt] = useState(0);
  const e = events[at % events.length];
  if (!e) return null;
  return (
    <span className="mt-3 flex items-start gap-1.5 border-t border-rule pt-3">
      <EventMark type={e.type} bible={e.bible} size="xs" className="-mt-0.5" />
      <span className="sr-only">
        Around the same time, {EVENT_TYPE_LABEL[e.type]}:{" "}
      </span>
      <span aria-live="polite" className="block min-w-0 flex-1">
        <span className="block font-reading text-base leading-snug font-medium text-ink">
          {e.title}
        </span>
        <span className="mt-0.5 block text-xs text-ink-muted">
          {e.when} · {e.region}
        </span>
        <span className="mt-1 block leading-snug text-ink-muted">{e.text}</span>
      </span>
      {events.length > 1 && (
        <button
          type="button"
          tabIndex={preview ? -1 : undefined}
          onClick={() => setAt(at + 1)}
          className="-my-2 inline-flex min-h-9 items-center rounded-pill px-2 text-xs text-ink-muted underline decoration-rule underline-offset-2 hover:text-ink hover:decoration-ink"
        >
          Another
          <span className="sr-only"> event from around this time</span>
        </button>
      )}
    </span>
  );
}
