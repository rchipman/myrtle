import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { PANEL_RAISED } from "@/lib/ui";

/**
 * A native <details>/<summary> disclosure: keyboard operable and working without
 * JavaScript. The chevron turns when open. Used for the depth layers ("Go deeper",
 * "Evidence") and the full-passage expander.
 */
export function Disclosure({
  title,
  hint,
  children,
  className,
  defaultOpen = false,
  depth,
  flat = false,
  ruled = false,
  row = false,
}: {
  title: ReactNode;
  /** Small muted text after the title, e.g. "3 claims". */
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
  defaultOpen?: boolean;
  /**
   * Marks a depth layer ("deeper") that opens by default for readers new to
   * the Bible (see components/path/depth-defaults.tsx).
   */
  depth?: "deeper";
  /** No panel of its own: inside a slide, which is the card already (never a
   * card within a card, Rob 2026-12-17). A hairline above and below instead. */
  flat?: boolean;
  /**
   * The content draws its own rule on its top edge (a quote's book divider):
   * it takes the place of the line under the header, and the content's own
   * closing rule is the disclosure's bottom line, so no two rules stack
   * (Rob, 2026-12-18).
   */
  ruled?: boolean;
  /**
   * One of a list of rows to open (a key idea's questions): the title in the
   * reading face with the chevron at the row's end, and one hairline under
   * the whole row, none between the title and what opens, and none under the
   * last: the section's end is the break.
   */
  row?: boolean;
}) {
  const chevron = (
    <ChevronDown
      aria-hidden
      className={cn(
        "size-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none",
        row && "ml-auto text-ink-muted",
      )}
    />
  );
  return (
    <details
      open={defaultOpen}
      data-depth={depth}
      className={cn(
        "group font-sans",
        row
          ? "border-b border-rule last:border-b-0"
          : flat
            ? "border-y border-rule"
            : PANEL_RAISED,
        className,
      )}
    >
      <summary
        className={cn(
          "flex cursor-pointer list-none items-center gap-2.5 rounded-xl py-3 marker:hidden focus-visible:outline-2 focus-visible:outline-offset-2 [&::-webkit-details-marker]:hidden",
          row ? "min-h-11 type-body-reading" : "text-[0.9375rem] font-medium",
          // flat sits between hairlines: a rounded fill there looks out of place
          flat || row ? "hover:text-ink-muted" : "px-4 hover:bg-surface-raised",
        )}
      >
        {!row && chevron}
        <span>{title}</span>
        {hint && (
          <span className="ml-auto text-sm font-normal text-ink-muted">
            {hint}
          </span>
        )}
        {row && chevron}
      </summary>
      <div
        className={cn(
          ruled || row ? "pb-4" : "border-t border-rule py-4",
          !flat && !row && "px-4",
        )}
      >
        {children}
      </div>
    </details>
  );
}
