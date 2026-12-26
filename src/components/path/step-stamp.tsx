"use client";
/**
 * A step's stamp, where the reader sees how a step stands: grey with "finish
 * this step to stamp it" until the step is done, then pressed in its arc's
 * ink. On the home card and under each stop of the path map, in place of the
 * step's cards (Rob, 2026-12-13: "earn the stamp to continue, and have the
 * stamp there if they've already earned it").
 */
import { useMemo, type CSSProperties } from "react";
import { FRAME_OF } from "@/components/passport/arcs";
import { passportArcs, stepStop } from "@/components/passport/path-arcs";
import { PAPER, Stamp } from "@/components/passport/stamp";
import { cn } from "@/lib/cn";
import { useProgress } from "@/lib/progress/hooks";
import { readerMode } from "@/lib/progress/rules";
import { usePath, usePathProgress } from "./path-context";

/** "SINAI" as "Sinai", "THE FATHER'S HOUSE" as "The Father's House": a
 * stamp's place is set in capitals. */
export const placeName = (s: string) =>
  s.toLowerCase().replace(/(?<![\w'’])\w/g, (c) => c.toUpperCase());

/** What a stop's stamp card calls its stamp: "Next stamp" only for the first
 * stop not yet stamped; an Explorer who opens a later stop first sees "This
 * stop's stamp" (step-stamp-label). A stamp has two finishes: plain ink for
 * finishing the stop, gilt once its questions are answered. */
export function stampName(got: boolean, id: string, firstOpen?: string) {
  if (got) return "Stamped";
  return id === firstOpen ? "Next stamp" : "This stop's stamp";
}

/** The path's passport pages as the reader has them, and their stamp count. */
export function usePathArcs() {
  const path = usePath();
  const p = usePathProgress();
  return useMemo(() => {
    const arcs = path
      ? passportArcs(
          path.id,
          p?.sessions ?? [],
          (path.sideStops ?? []).map((x) => ({
            id: x.id,
            after: x.after,
            complete: !!p?.sideStops.find((y) => y.id === x.id)?.complete,
            gilt: !!p?.sideStops.find((y) => y.id === x.id)?.gilt,
          })),
        )
      : null;
    const every = (arcs ?? []).flatMap((a) =>
      a.stops.flatMap((x) => [x, ...(x.side ?? [])]),
    );
    return {
      arcs,
      got: every.filter((x) => x.got).length,
      of: every.length,
    };
  }, [path, p]);
}

export function StepStamp({
  step,
  size = 76,
  center = false,
  count = true,
  slip = false,
  className,
}: {
  /** The step's id. */
  step: string | undefined;
  size?: number;
  /** Stamp above its words, centred (the path map); else side by side. */
  center?: boolean;
  /** Show "n of m stamps" under the words. */
  count?: boolean;
  /** Set on a slip of passport paper, where there is no card under it
   * (the path map: "looks odd just floating there", Rob 2026-12-13). */
  slip?: boolean;
  className?: string;
}) {
  const path = usePath();
  const progress = useProgress();
  const { arcs, got, of } = usePathArcs();
  const at = stepStop(arcs, path?.sessions ?? [], step);
  if (!at) return null;
  const { arc, stop } = at;
  // A Scholar's ink stamp that still has questions to answer for its gilt.
  const gildable =
    !!progress &&
    readerMode(progress) === "scholar" &&
    [...(path?.sessions ?? []), ...(path?.sideStops ?? [])].some(
      (x) => x.id === step && x.cards.length > 0,
    );
  const name = placeName(stop.place);
  const firstOpen = arcs?.flatMap((a) => a.stops).find((x) => !x.got)?.id;
  return (
    <div
      className={cn(
        "flex min-w-0 items-center",
        center ? "flex-col gap-1 text-center" : "gap-2",
        slip &&
          "rounded-md border border-rule bg-(--paper) py-1.5 pr-4 pl-2 shadow-raised",
        className,
      )}
      style={slip ? ({ "--paper": PAPER } as CSSProperties) : undefined}
    >
      <span className="shrink-0">
        <Stamp
          id={`step-${stop.id}`}
          place={stop.place}
          date={stop.date}
          drawing={stop.drawing ?? "uz"}
          frame={FRAME_OF[stop.id] ?? stop.frame}
          ink={arc.ink}
          state={stop.gilt ? "gilt" : stop.got ? "plain" : "ghost"}
          size={size}
        />
      </span>
      <p className="type-ui-caption text-ink-muted">
        <span className="text-ink">
          {stop.gilt
            ? `Gilt stamp: ${name}`
            : stop.got
              ? `Stamped: ${name}`
              : stampName(false, stop.id, firstOpen)}
        </span>
        {stop.got && !stop.gilt && gildable && (
          <>
            {center ? " · " : <br />}
            Answer its questions to gild it
          </>
        )}
        {!stop.got && (
          <>
            {center ? " · " : <br />}
            Finish this step to stamp {name}
          </>
        )}
        {count && (
          <>
            <br />
            <span className="tabular-nums">
              {got} of {of} stamps
            </span>
          </>
        )}
      </p>
    </div>
  );
}
