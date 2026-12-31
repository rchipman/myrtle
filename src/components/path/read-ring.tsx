"use client";
/**
 * What is read and what isn't, for something earned by reading every slide: a
 * ring of one mark a slide around it, and the unread ones listed, each a tap
 * away. A stop's stamp (StampSlide) and a key idea's card (SkippedSlide,
 * myrtle/idea-deck-end.tsx) both wait this way.
 */
import { CornerUpLeft, ChevronDown, Circle, Diamond } from "lucide-react";
import { useState, type ReactNode } from "react";
import { PAPER } from "@/components/passport/stamp";
import { KICKER } from "@/lib/ui";

export type RingMark = { quiz: boolean; read: boolean };

/** The ring's radius, in a box 140 across with the stamp's 120 inside it. */
const R = 66;

/** A ring of one mark a slide around whatever stands in it, from the top
 * clockwise. */
export function ReadRing({
  marks,
  label,
  paper = false,
  children,
}: {
  marks: RingMark[];
  /** What it says to a screen reader ("11 of 17 slides read"). */
  label: string;
  /** Set what stands in it on passport paper (a stamp that is inked). */
  paper?: boolean;
  children: ReactNode;
}) {
  const n = Math.max(1, marks.length);
  const point = (turn: number) => {
    const a = (turn / n) * 2 * Math.PI - Math.PI / 2;
    return [R * Math.cos(a), R * Math.sin(a)].map((v) => v.toFixed(2));
  };
  return (
    <div
      role="img"
      aria-label={label}
      data-read-ring
      className="relative grid size-52 place-items-center sm:size-60"
    >
      <svg
        aria-hidden
        viewBox="-73 -73 146 146"
        className="absolute inset-0 size-full"
      >
        {/* the passport's paper: a stamp's ink is made for it, and would be
            lost on the dark card. A ghost keeps none, as at home */}
        {paper && <circle r={60} fill={PAPER} />}
        {marks.map((m, i) => {
          if (m.quiz) {
            const [x, y] = point(i + 0.5);
            return (
              <rect
                key={i}
                data-mark={m.read ? "read" : "unread"}
                x={-3.5}
                y={-3.5}
                width={7}
                height={7}
                rx={0.8}
                strokeWidth={1.5}
                transform={`translate(${x} ${y}) rotate(45)`}
                className={
                  m.read
                    ? "fill-ink stroke-ink"
                    : "fill-none stroke-rule-strong"
                }
              />
            );
          }
          const [x1, y1] = point(i + 0.14);
          const [x2, y2] = point(i + 0.86);
          return (
            <path
              key={i}
              data-mark={m.read ? "read" : "unread"}
              d={`M${x1} ${y1} A${R} ${R} 0 ${n === 1 ? 1 : 0} 1 ${x2} ${y2}`}
              fill="none"
              strokeWidth={m.read ? 4 : 1.5}
              className={m.read ? "stroke-ink" : "stroke-rule-strong"}
            />
          );
        })}
      </svg>
      <span aria-hidden className="grid place-items-center">
        {children}
      </span>
    </div>
  );
}

/** Something still to read: what it is, and the way to it. */
export type Unread = {
  key: string;
  label: string;
  name?: string;
  /** A slide of questions. */
  quiz?: boolean;
  go: () => void;
};

/** The unread rows shown before "Show N more". */
const ROWS = 3;

/** What is still unread, folded past three rows as every list is. */
export function UnreadList({
  rows,
  note,
}: {
  rows: Unread[];
  /** A quiet line beside the heading. */
  note?: ReactNode;
}) {
  const [all, setAll] = useState(false);
  // never folded to hide a single one
  const shown = all || rows.length === ROWS + 1 ? rows.length : ROWS;
  return (
    <section className="mt-(--space-6) w-full text-left">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 pb-(--space-2)">
        <h4 className={KICKER}>Still unread</h4>
        {note && <p className="type-ui-caption text-ink-muted">{note}</p>}
      </div>
      <ul className="list-none border-b border-rule p-0">
        {rows.slice(0, shown).map((u) => (
          <UnreadRow key={u.key} row={u} />
        ))}
      </ul>
      {rows.length > shown && (
        <button
          type="button"
          onClick={() => setAll(true)}
          className="inline-flex min-h-11 items-center gap-1 type-ui-label text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          Show {rows.length - shown} more
          <ChevronDown aria-hidden className="size-4" />
        </button>
      )}
    </section>
  );
}

/** One line still unread: what it is, and a tap to it. */
function UnreadRow({ row }: { row: Unread }) {
  const Mark = row.quiz ? Diamond : Circle;
  return (
    <li className="border-t border-rule">
      <button
        type="button"
        onClick={row.go}
        className="flex min-h-12 w-full items-center gap-3 py-2 text-left type-ui-body text-ink hover:bg-ink/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
      >
        <Mark aria-hidden className="size-3 shrink-0 text-ink-muted" />
        <span className="min-w-0 flex-1">
          {row.label}
          {row.name && <span className="text-ink-muted"> · {row.name}</span>}
        </span>
        <CornerUpLeft aria-hidden className="size-4 shrink-0 text-ink-muted" />
      </button>
    </li>
  );
}
