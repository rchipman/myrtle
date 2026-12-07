import Link from "next/link";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { ReadingSettings } from "@/components/myrtle/reading-settings";
import { FocusJourneyBadge } from "@/components/shell/journey-badge";

/**
 * The top bar in focus mode (app/(focus)): a way out on the left, the
 * page's progress in the middle, reading settings on the right. Sticks to
 * the top of the screen.
 */
export function FocusBar({
  leaveHref,
  leaveLabel,
  children,
  wide = false,
}: {
  leaveHref: string;
  /** Read out for the X, e.g. "Leave the session: back to The Whole Story". */
  leaveLabel: string;
  children?: ReactNode;
  /** Match a wide page (an open book) instead of the reading column. */
  wide?: boolean;
}) {
  return (
    <div className="sticky top-0 z-30 -mx-6 border-b border-rule bg-page/95 px-4 py-1.5 backdrop-blur-sm md:-mx-12 md:px-12">
      <div
        className={`mx-auto flex ${wide ? "max-w-6xl" : "max-w-2xl"} items-center gap-(--space-2) sm:gap-(--space-3)`}
      >
        <Link
          href={leaveHref}
          aria-label={leaveLabel}
          className="grid size-11 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <X aria-hidden className="size-5" />
        </Link>
        <div className="min-w-0 flex-1">{children}</div>
        <FocusJourneyBadge />
        <ReadingSettings />
      </div>
    </div>
  );
}
