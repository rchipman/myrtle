"use client";

import { useState } from "react";
import { Globe2 } from "lucide-react";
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
    <span className="mt-3 block border-t border-rule pt-3">
      <span className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[0.6875rem] tracking-[0.12em] text-ink-muted uppercase">
          <Globe2 aria-hidden className="size-3.5" strokeWidth={1.75} />
          Around the same time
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
      <span aria-live="polite" className="block">
        <span className="mt-1 block text-xs text-ink-muted">
          {e.when} · {e.region}
        </span>
        <span className="mt-0.5 block font-reading text-base leading-snug font-medium text-ink">
          {e.title}
        </span>
        <span className="mt-1 block leading-snug text-ink-muted">{e.text}</span>
      </span>
    </span>
  );
}
