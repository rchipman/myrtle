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
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/myrtle/button";
import { FRAME_OF } from "@/components/passport/arcs";
import { stopStamp } from "@/components/passport/path-arcs";
import { Stamp } from "@/components/passport/stamp";
import { useProgress } from "@/lib/progress/hooks";
import { readerMode } from "@/lib/progress/rules";
import { usePath } from "./path-context";
import { ReadRing, UnreadList } from "./read-ring";
import { useSlidesLeft } from "./slides-left";
import { placeName, usePathArcs } from "./step-stamp";

export function StampSlide({
  session,
  children,
}: {
  session: string;
  /** What its gilt still asks for (StampLeftLine), once it is stamped. */
  children?: ReactNode;
}) {
  const path = usePath();
  const progress = useProgress();
  const left = useSlidesLeft();
  const { arcs } = usePathArcs();
  const at = stopStamp(arcs, path, session);
  const place = at ? placeName(at.stop.place) : "This step";
  const marks = left?.marks ?? [];
  const read = marks.filter((m) => m.read).length;
  const first = left?.unread[0];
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
              <UnreadList
                rows={left.unread.map((u) => ({
                  key: `${u.step}:${u.slide}`,
                  label: u.label,
                  name: u.name,
                  quiz: u.quiz,
                  go: () => left.go(u.step, u.slide),
                }))}
                note={
                  scholarChecks && "You chose Scholar, so the checks count too."
                }
              />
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
