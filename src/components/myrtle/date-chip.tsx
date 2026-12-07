import { useId, type CSSProperties, type ReactNode } from "react";
import { CalendarDays } from "lucide-react";
import { findDates, yearsAgo } from "@/lib/then-now";
import { eventsAround } from "@/lib/world-events";
import { SheetClose } from "./then-now-chip";
import { AroundThisTime } from "./around-this-time";

const count = (n: number) => n.toLocaleString("en");

/**
 * This year, read once when the module loads (at build) rather than during a
 * render, which prerendering forbids. "About N years ago" is approximate, so a
 * page built last December is still right.
 */
const THIS_YEAR = new Date().getFullYear();

/**
 * A date in the prose ("AD 70", "20 or 19 BC") with the Then & Now dotted
 * underline. Pressing it opens a small card: how long ago that was, and what
 * BC and AD mean, and an event from elsewhere in the world around then. The
 * same native popover as the other chips.
 */
export function DateChip({
  text,
  popId,
  now = THIS_YEAR,
}: {
  /** The date exactly as it appears in the prose. */
  text: string;
  /** Unique on the page. */
  popId: string;
  now?: number;
}) {
  const anchor = `--${popId}`;
  const { era, near, far } = yearsAgo(text, now);
  const events = eventsAround(text, popId);
  // h: the sheet's heading id; none for the hover card, which has no close button
  const card = (h?: string) => (
    <>
      <span className="flex items-center gap-1.5 text-[0.6875rem] tracking-[0.12em] text-ink-muted uppercase">
        <CalendarDays aria-hidden className="size-3.5" strokeWidth={1.75} />
        Date
        {h && <SheetClose popId={popId} />}
      </span>
      <span
        id={h}
        className="mt-1 block font-reading text-base leading-tight font-medium"
      >
        {text}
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
      <button
        type="button"
        popoverTarget={popId}
        aria-haspopup="dialog"
        className="then-now-chip"
        style={{ anchorName: anchor } as CSSProperties}
      >
        {text}
        <CalendarDays
          aria-hidden
          className="then-now-glyph"
          strokeWidth={1.75}
        />
        <span className="sr-only"> (date)</span>
      </button>
      {/* not inert, unlike the other chips' hover cards: "Another" is pressed here */}
      <span
        aria-hidden
        className="then-now-pop then-now-pop-live rounded-lg border border-rule bg-surface-raised p-3 font-ui text-sm text-ink shadow-raised"
        style={{ positionAnchor: anchor } as CSSProperties}
      >
        {card()}
      </span>
      <span
        id={popId}
        popover="auto"
        role="dialog"
        aria-labelledby={`${popId}-h`}
        className="context-sheet border-rule bg-surface-raised font-ui text-ink"
      >
        {card(`${popId}-h`)}
      </span>
    </>
  );
}

/**
 * Plain text (a claim, a scholar's position) with every date in it marked.
 * Text without a date comes back unchanged.
 */
export function DatedText({ text }: { text: string }) {
  const id = useId().replace(/[^\w-]/g, "");
  const dates = findDates(text);
  if (dates.length === 0) return text;
  const out: ReactNode[] = [];
  let at = 0;
  dates.forEach((d, i) => {
    out.push(text.slice(at, d.start));
    out.push(
      <DateChip
        key={i}
        text={text.slice(d.start, d.end)}
        popId={`d${id}-${i}`}
      />,
    );
    at = d.end;
  });
  out.push(text.slice(at));
  return out;
}
