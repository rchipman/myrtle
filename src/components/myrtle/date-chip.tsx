import { useId, type ReactNode } from "react";
import { CalendarDays } from "lucide-react";
import { findDates, trailingMarks } from "@/lib/then-now";
import { eventsAround } from "@/lib/world-events";
import { DateCards } from "./date-cards";
import { HeldChip, HeldGlyph } from "./mark-glyph";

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
  return (
    <>
      <button
        type="button"
        popoverTarget={popId}
        aria-haspopup="dialog"
        className="then-now-chip"
      >
        <HeldGlyph
          text={text}
          glyph={
            <CalendarDays
              aria-hidden
              className="then-now-glyph"
              strokeWidth={1.75}
            />
          }
        />
        <span className="sr-only"> (date)</span>
      </button>
      <DateCards
        text={text}
        popId={popId}
        now={now}
        events={eventsAround(text, popId)}
      />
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
    const chip = (
      <DateChip
        key={i}
        text={text.slice(d.start, d.end)}
        popId={`d${id}-${i}`}
      />
    );
    // up to the next date, which has marks of its own
    const [marks] = trailingMarks(text.slice(d.end, dates[i + 1]?.start));
    out.push(marks ? <HeldChip key={i} chip={chip} tail={marks} /> : chip);
    at = d.end + marks.length;
  });
  out.push(text.slice(at));
  return out;
}
