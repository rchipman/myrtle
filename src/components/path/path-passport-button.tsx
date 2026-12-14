"use client";
/**
 * The path's passport, small beside My Journey in the top controls of every
 * step (Rob, 2026-12-13: "tiny passports on the steps for the paths (instead
 * of the deck"): on a path the passport is the award, not a book's deck. It
 * carries the same gilt donut as the little deck, for the steps stamped, and
 * a tap lifts it open at the reader's spread.
 */
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MiniPassport } from "@/components/passport/passport-modal";
import { openingSpread, passportArcs } from "@/components/passport/path-arcs";
import { DonutBadge } from "@/components/progress/deck-button";
import { StepStampCelebration } from "@/components/progress/step-stamp-celebration";
import { passportWon } from "@/components/progress/won";
import { useProgress } from "@/lib/progress/hooks";
import { pathTestStanding } from "@/lib/progress/path-test";
import { usePath, usePathProgress } from "./path-context";

/** The little passport's width in the top controls, as the little deck's. */
const W = 22;

/** Steps whose stamp has had its moment, so it plays once. */
const STAMPED = "myrtle-stamped-steps";
function stampedBefore(step: string) {
  try {
    return (
      JSON.parse(localStorage.getItem(STAMPED) ?? "[]") as string[]
    ).includes(step);
  } catch {
    return false;
  }
}
function markStamped(step: string) {
  try {
    const all = JSON.parse(localStorage.getItem(STAMPED) ?? "[]") as string[];
    if (!all.includes(step))
      localStorage.setItem(STAMPED, JSON.stringify([...all, step]));
  } catch {}
}
/** A lift (the card's moment) is up. */
const liftUp = () => !!document.querySelector('[role="dialog"][aria-modal]');

export function PathPassportButton() {
  const path = usePath();
  const p = usePathProgress();
  const state = useProgress();
  const session = String(useParams()?.session ?? "");
  const here = p?.sessions.find((s) => s.id === session);
  const button = useRef<HTMLSpanElement>(null);
  // The step's stamp has its moment when the step is finished while the
  // reader is on it: after the card's own moment, once per step. The whole
  // path's last step has the passport's bigger one instead.
  const was = useRef<boolean | null>(null);
  /** Lifting now, from this (the button itself). */
  const [stamping, setStamping] = useState<HTMLElement | null>(null);
  const done = !!here?.complete;
  useEffect(() => {
    if (!here) return;
    const before = was.current;
    was.current = done;
    if (before !== false || !done || p?.finished || stampedBefore(session))
      return;
    let t: ReturnType<typeof setTimeout>;
    const wait = () => {
      t = setTimeout(
        () => (liftUp() ? wait() : setStamping(button.current)),
        600,
      );
    };
    wait();
    return () => clearTimeout(t);
  }, [here, done, p?.finished, session]);
  if (!path) return null;
  const tier = state ? pathTestStanding(state, path).tier : null;
  const arcs = passportArcs(
    path.id,
    p?.sessions ?? [],
    (path.sideStops ?? []).map((x) => ({
      id: x.id,
      after: x.after,
      complete: !!p?.sideStops.find((y) => y.id === x.id)?.complete,
    })),
  );
  const got = p?.completed ?? 0;
  // the step's stop: its own id, else (the Whole Story) its place in the road
  const flat = (arcs ?? []).flatMap((a) => a.stops);
  const stop =
    flat.find((x) => x.id === session)?.id ??
    flat[p?.sessions.findIndex((s) => s.id === session) ?? -1]?.id;
  const of = p?.total ?? path.sessions.length;
  return (
    <span
      ref={button}
      data-passport-button
      className="relative grid size-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-ink/5"
    >
      <MiniPassport
        name={path.title}
        look={path.id}
        got={got}
        of={of}
        arcs={arcs ?? undefined}
        openAt={arcs ? openingSpread(arcs) : 1}
        tilt={0}
        width={W}
        won={passportWon(!!p?.finished, tier)}
        seal={tier ?? undefined}
      />
      <DonutBadge got={got} of={of} />
      {stamping && arcs && stop && (
        <StepStampCelebration
          id={path.id}
          title={path.title}
          arcs={arcs}
          stop={stop}
          share={of ? got / of : 0}
          caption={{
            title: `${here?.title ?? "A step"}, stamped`,
            line: `Its stamp is in your passport for ${path.title}.`,
          }}
          origin={stamping}
          onClose={() => {
            markStamped(session);
            setStamping(null);
          }}
        />
      )}
    </span>
  );
}
