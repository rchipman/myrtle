"use client";

import { useEffect, useRef, useState } from "react";
import {
  BAND_ROWS,
  DiveWeaving,
  type WeavingPlay,
} from "@/components/deep-dive/dive-weaving";
import { ROW_MS } from "@/components/deep-dive/use-weaving-moment";
import type { WeavingView } from "@/lib/content/dive-weaving";
import type { WeavingStanding } from "@/lib/progress/weaving";
import { LIFT_FADE } from "@/lib/lift-events";
import { isPhoneLift, liftShadow } from "@/lib/phone-lift";
import { LiftShell } from "./lift-shell";

/** The stage: the weaving at its largest, in its own px. */
const W = 400;
const H = 456;

/** The lift has left the page: its badge's fade, then its own (LiftShell). */
const UP = LIFT_FADE + 250;
/** When each step starts, in ms from the lift. */
const WEAVE = 950;
const OFF = WEAVE + BAND_ROWS * ROW_MS + 250;
const GOLD = OFF + 700;
const DIAMOND = GOLD + 700;

/**
 * The celebration when a deep dive's last sitting is finished
 * (dive-weaving-moment): the loom lifts from the page, its last band weaves
 * in, the cloth comes off onto its rod, the thread turns gold, with the
 * diamond sewn on if every answer is right, and it is set back down.
 */
export function WeavingCelebration({
  view,
  standing,
  last,
  origin,
  onUp,
  onLeave,
  onClose,
}: {
  view: WeavingView;
  standing: WeavingStanding;
  /** The small one on the page; else it rises in the middle. */
  /** The sitting whose band weaves in before it comes off the loom. */
  last: string;
  origin?: HTMLElement | null;
  /** Once it has left the page, so its place there can empty. */
  onUp?: () => void;
  /** As it starts back down, so its place can take it again, finished. */
  onLeave?: () => void;
  onClose: () => void;
}) {
  const [play, setPlay] = useState<WeavingPlay>({
    weaving: [last],
    grown: 0,
    off: false,
    gold: false,
    diamond: false,
  });
  const [done, setDone] = useState(false);
  const leaving = useRef(false);
  /** The steps still to come, dropped if it is closed before they are. */
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [phone] = useState(isPhoneLift);
  const [fit] = useState(() =>
    Math.min(
      1,
      (window.innerWidth - 48) / W,
      (window.innerHeight - 48 - 2 * 150) / H,
    ),
  );
  const { diamond } = standing;
  const end: WeavingPlay = {
    weaving: [],
    grown: 0,
    off: true,
    gold: true,
    diamond,
  };
  useEffect(() => {
    const step = (ms: number, to: Partial<WeavingPlay>) =>
      setTimeout(() => setPlay((p) => ({ ...p, ...to })), ms);
    const all = [
      ...Array.from({ length: BAND_ROWS }, (_, i) =>
        step(WEAVE + i * ROW_MS, { grown: (i + 1) / BAND_ROWS }),
      ),
      step(OFF, { off: true }),
      step(GOLD, { gold: true }),
      ...(diamond ? [step(DIAMOND, { diamond: true })] : []),
      setTimeout(() => setDone(true), (diamond ? DIAMOND : GOLD) + 700),
    ];
    timers.current = all;
    return () => all.forEach(clearTimeout);
  }, [diamond]);
  useEffect(() => {
    const t = setTimeout(() => !leaving.current && onUp?.(), UP);
    return () => clearTimeout(t);
    // once, from the lift
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <LiftShell
      origin={origin}
      // it hangs askew by its own drawing
      tilt={0}
      homeWidth={W}
      fit={fit}
      // a little wider than it is, for the rod's ends once it hangs askew
      phone={phone ? { w: W + 24, h: H } : undefined}
      caption={{
        title: `${view.name}, woven`,
        line: diamond
          ? `Every question right: you earned the ${view.award} award.`
          : "Every sitting finished, and off the loom.",
      }}
      captionShown={done}
      closeLabel="Back to the deep dive"
      onLeave={() => {
        leaving.current = true;
        timers.current.forEach(clearTimeout);
        onLeave?.();
        setPlay(end);
      }}
      onClose={onClose}
    >
      <div className={liftShadow(phone)} style={{ width: W }}>
        <DiveWeaving view={view} standing={standing} play={play} />
      </div>
    </LiftShell>
  );
}
