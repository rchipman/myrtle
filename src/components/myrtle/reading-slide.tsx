import { Headphones } from "lucide-react";
import { formatRef } from "@/lib/bible/reference";
import { cn } from "@/lib/cn";
import { KICKER } from "@/lib/ui";
import { QuoteBlock, type QuoteView } from "./quote-block";

/**
 * A reading's slide on a narrated Path stop (path-slides-follow-narration,
 * mock B): the reading's reference, the narrator's lead-in printed above
 * the verses and lit word by word as it is said (`data-said="lead:<ref>"`),
 * then the verses themselves in the idea deck's verse block, each verse lit
 * as it is read (`data-said="verse:<ref>"`). A reader with the sound off
 * gets the same way in.
 */
export function ReadingSlide({
  verseRef,
  lead,
  quote,
}: {
  verseRef: string;
  /** What the narrator says before the reading, when it is voiced. */
  lead?: string;
  quote: QuoteView;
}) {
  return (
    <div className="mx-auto max-w-(--read-measure)">
      <p className={KICKER}>{formatRef(verseRef)}</p>
      {lead && (
        <LeadIn verseRef={verseRef} className="mt-(--space-2)">
          {lead}
        </LeadIn>
      )}
      <div className="now-verse mt-5 flow-root" data-said={`verse:${verseRef}`}>
        <QuoteBlock className="flow-root" quote={quote} named />
      </div>
    </div>
  );
}

/** The narrator's lead-in into a reading, printed where the reading is
 * shown and lit as it is said. */
export function LeadIn({
  verseRef,
  className,
  children,
}: {
  verseRef: string;
  className?: string;
  children: string;
}) {
  return (
    <p
      className={cn("now-verse type-ui-body text-ink-muted", className)}
      data-said={`lead:${verseRef}`}
    >
      <Headphones
        aria-hidden
        className="mr-1.5 inline size-4 align-[-0.15em]"
      />
      {children}
    </p>
  );
}
