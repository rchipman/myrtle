import type { ReactNode } from "react";
import type { UnreadSlide } from "@/lib/progress/slide-reads";

/**
 * The words for what a deck still asks to be read before its award, the
 * first one a tap away, or null when nothing is left: one line for a Path
 * stop's stamp (stamp-needs-every-slide-read) and a key idea's card
 * (idea-card-needs-every-card-read). What is done is counted, never what
 * is left (RULES.md): "Read Genesis 6:5–6 to stamp this stop.", "3 of 16
 * slides read. Read on from Genesis 6:5–6 to stamp this stop."
 */
export function readLeft({
  unread,
  asked,
  go,
  unit,
  goal,
  done = asked - unread.length,
}: {
  unread: UnreadSlide[];
  asked: number;
  /** How many are read, when `unread` leaves out the one on screen. */
  done?: number;
  go: (step: number, slide: number) => void;
  /** What is counted: "slides", "pages". */
  unit: string;
  /** What reading earns: "stamp this stop", "earn the card". */
  goal: string;
}): ReactNode | null {
  const first = unread[0];
  if (!first) return null;
  // a button, not a #hash: the deck turns to the slide itself
  const link = (
    <button
      type="button"
      onClick={() => go(first.step, first.slide)}
      className="link-underline hover:text-ink"
    >
      {first.name}
    </button>
  );
  return unread.length === 1 ? (
    <>
      Read {link} to {goal}.
    </>
  ) : (
    <>
      {done} of {asked} {unit} read. Read on from {link} to {goal}.
    </>
  );
}
