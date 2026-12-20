import { VolumeX } from "lucide-react";
import { cn } from "@/lib/cn";
import { PANEL_INSET } from "@/lib/ui";

/**
 * The quiet note where narration would be while the media host is down,
 * blocked or capped (media-fail-soft, Rob 2026-12-20: "Listening is resting,
 * read on"; mock A). Hidden until the boot probe in lib/media.ts sets
 * <html data-listening="resting">; the controls it stands in for carry
 * data-listen and hide at the same moment (globals.css, "Media fail soft").
 * Server-rendered and stateless, so it is right before hydration too.
 *
 * On a page it is an inset note, the hard-chapter note's recipe, in the
 * Listen pill's place and no taller. In a Path step's foot bar (`foot`) it
 * is words only, since a slide never holds a card, and marked as the
 * footer's centre action so Back and Continue keep to their arrows on a
 * phone, as they do beside the narrator.
 */
export function ListeningResting({
  className,
  foot,
}: {
  className?: string;
  foot?: boolean;
}) {
  if (foot)
    return (
      <span
        data-listening-note
        data-side-action
        role="note"
        className={cn(
          "min-h-11 items-center gap-1.5 font-ui type-ui-caption text-ink-muted",
          className,
        )}
      >
        <VolumeX aria-hidden className="size-4 shrink-0" />
        <span>
          Listening is resting<span className="max-sm:hidden">. Read on.</span>
        </span>
      </span>
    );
  return (
    <p
      data-listening-note
      role="note"
      className={cn(
        PANEL_INSET,
        "w-fit max-w-prose items-start gap-2.5 px-3 py-2.5 font-ui type-ui-caption text-ink",
        className,
      )}
    >
      <VolumeX aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-muted" />
      <span>Listening is resting for now. Read on: every word is here.</span>
    </p>
  );
}
