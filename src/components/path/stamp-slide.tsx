"use client";
/**
 * The stop's stamp, on the slide after Reflect (stamp-needs-every-slide-read,
 * mock B as Rob changed it, 2026-12-25: "the progress should be its own slide
 * at the end so it doesn't block the reflection"). The stamp stands in a ring
 * with one mark for each slide the reader's mode asks for: inked when read,
 * faint when not, a diamond for a slide of questions. While any are unread it
 * names them, with a filled button back to the first; once all are read
 * session-steps gives the stop its mark here and the passport's own moment
 * plays (PathPassportButton).
 */
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Circle,
  Diamond,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/myrtle/button";
import { FRAME_OF } from "@/components/passport/arcs";
import { stopStamp } from "@/components/passport/path-arcs";
import { PAPER, Stamp } from "@/components/passport/stamp";
import { useProgress } from "@/lib/progress/hooks";
import { readerMode } from "@/lib/progress/rules";
import { KICKER } from "@/lib/ui";
import { usePath } from "./path-context";
import { useSlidesLeft } from "./slides-left";
import { placeName, usePathArcs } from "./step-stamp";
import type { UnreadLine } from "./stop-parts";

export type RingMark = { quiz: boolean; read: boolean };

/** The unread rows shown before "Show N more". */
const ROWS = 3;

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

/** One line still unread: what it is, and a tap to it. */
function UnreadRow({ line, go }: { line: UnreadLine; go: () => void }) {
  const Mark = line.quiz ? Diamond : Circle;
  return (
    <li className="border-t border-rule">
      <button
        type="button"
        onClick={go}
        className="flex min-h-12 w-full items-center gap-3 py-2 text-left type-ui-body text-ink hover:bg-ink/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
      >
        <Mark aria-hidden className="size-3 shrink-0 text-ink-muted" />
        <span className="min-w-0 flex-1">
          {line.label}
          {line.name && <span className="text-ink-muted"> · {line.name}</span>}
        </span>
        <ArrowRight aria-hidden className="size-4 shrink-0 text-ink-muted" />
      </button>
    </li>
  );
}

export function StampSlide({
  session,
  children,
}: {
  session: string;
  /** What its gilt still asks for (StampLeftLine), once it is stamped. */
  children?: ReactNode;
}) {
  const [all, setAll] = useState(false);
  const path = usePath();
  const progress = useProgress();
  const left = useSlidesLeft();
  const { arcs } = usePathArcs();
  const at = stopStamp(arcs, path, session);
  const place = at ? placeName(at.stop.place) : "This step";
  const marks = left?.marks ?? [];
  const read = marks.filter((m) => m.read).length;
  const first = left?.unread[0];
  // folded past three rows as every list is; never to hide a single one
  const shown = left?.unread.length === ROWS + 1 ? ROWS + 1 : ROWS;
  const stamped = !!left?.stamped;
  const waits = !!left && !stamped && !!first;
  const scholarChecks =
    waits &&
    !!progress &&
    readerMode(progress) === "scholar" &&
    left.unread.some((u) => u.quiz);
  return (
    <div data-stamp-slide className="flex flex-col items-center text-center">
      <ReadRing
        marks={marks}
        paper={!!at?.stop.got}
        label={
          waits
            ? `The ${place} stamp, not yet earned. ${read} of ${marks.length} slides read.`
            : `The ${place} stamp`
        }
      >
        {at && (
          <Stamp
            id={`step-${at.stop.id}`}
            place={at.stop.place}
            date={at.stop.date}
            drawing={at.stop.drawing ?? "uz"}
            frame={FRAME_OF[at.stop.id] ?? at.stop.frame}
            ink={at.arc.ink}
            state={at.stop.gilt ? "gilt" : at.stop.got ? "plain" : "ghost"}
            size={164}
          />
        )}
      </ReadRing>
      {left && (
        <>
          <h3 className="mt-(--space-4) type-headline-s text-balance">
            {place} is {waits ? "not stamped yet" : "stamped"}
          </h3>
          {waits ? (
            <>
              <p
                data-slides-left
                className="mt-(--space-2) max-w-md type-ui-body text-pretty text-ink-muted"
              >
                You have read {read} of {marks.length} slides. The stamp comes
                when you have read them all.
              </p>
              <Button
                className="mt-(--space-4) max-sm:w-full"
                onClick={() => left.go(first.step, first.slide)}
              >
                {/* it goes back through the deck, never on */}
                <ArrowLeft aria-hidden className="size-4" />
                Pick up at {first.label}
              </Button>
              <section className="mt-(--space-6) w-full text-left">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 pb-(--space-2)">
                  <h4 className={KICKER}>Still unread</h4>
                  {scholarChecks && (
                    <p className="type-ui-caption text-ink-muted">
                      You chose Scholar, so the checks count too.
                    </p>
                  )}
                </div>
                <ul className="list-none border-b border-rule p-0">
                  {(all ? left.unread : left.unread.slice(0, shown)).map(
                    (u) => (
                      <UnreadRow
                        key={`${u.step}:${u.slide}`}
                        line={u}
                        go={() => left.go(u.step, u.slide)}
                      />
                    ),
                  )}
                </ul>
                {!all && left.unread.length > shown && (
                  <button
                    type="button"
                    onClick={() => setAll(true)}
                    className="inline-flex min-h-11 items-center gap-1 type-ui-label text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  >
                    Show {left.unread.length - shown} more
                    <ChevronDown aria-hidden className="size-4" />
                  </button>
                )}
              </section>
            </>
          ) : (
            <>
              <p className="mt-(--space-2) max-w-md type-ui-body text-pretty text-ink-muted">
                Its stamp is in your passport for {path?.title ?? "this path"}.
              </p>
              {children}
            </>
          )}
        </>
      )}
    </div>
  );
}
