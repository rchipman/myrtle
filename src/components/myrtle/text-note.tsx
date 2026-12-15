"use client";

import { Lightbulb } from "lucide-react";
import { ChipHoverCard } from "./chip-hover-card";
import { useEdgeAware } from "./edge-aware";
import { PANEL_FLOATING } from "@/lib/ui";
import { cn } from "@/lib/cn";

function NoteBody({ text }: { text: string }) {
  return (
    <span className="block max-w-72 font-ui leading-snug not-italic">
      <span className="flex items-center gap-1 text-xs font-semibold text-ink-muted">
        <Lightbulb aria-hidden className="size-3.5 text-gilt" />
        Did you know?
      </span>
      <span className="mt-1 block text-sm text-ink">{text}</span>
    </span>
  );
}

/**
 * A "Did you know?" note on a debated passage (src/lib/bible/text-notes.ts):
 * a small lightbulb set as a superscript. Hovering it shows the note in a
 * hover card; pressing it (or tapping, on a phone) opens it as a popover.
 */
export function TextNoteMark({
  id,
  text,
  verse,
  className,
}: {
  /** Unique on the page. */
  id: string;
  text: string;
  /** For the label, in the reader. */
  verse?: number;
  className?: string;
}) {
  useEdgeAware([id], { align: "center" });
  return (
    <sup className={className ?? "ml-0.5 leading-none"}>
      <button
        type="button"
        popoverTarget={id}
        aria-label={
          verse ? `Did you know? A note on verse ${verse}` : "Did you know?"
        }
        className="inline-grid size-4 place-items-center rounded-full align-baseline text-gilt hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-focus"
      >
        <Lightbulb aria-hidden className="size-3" />
      </button>
      <span
        id={id}
        popover="auto"
        role="note"
        className={cn(
          PANEL_FLOATING,
          "fixed inset-auto m-0 w-72 max-w-[calc(100vw-1rem)] p-3 text-left",
        )}
      >
        <NoteBody text={text} />
      </span>
      <ChipHoverCard popId={id}>
        <NoteBody text={text} />
      </ChipHoverCard>
    </sup>
  );
}
