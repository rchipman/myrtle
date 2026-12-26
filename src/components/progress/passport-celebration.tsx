"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  finishLeaf,
  HandStamp,
  LEAF_H,
  LEAF_W,
  PassportFinish,
  phoneHand,
  STAMPING,
  STAMP_MS,
} from "@/components/passport/flip-passport";
import type { Arc } from "@/components/passport/arcs";
import { INK } from "@/components/passport/stamp";
import { DIAMOND_KEYFRAMES, PassportCard, type BookWon } from "./journey-row";
import { cn } from "@/lib/cn";
import { isPhoneLift, liftShadow } from "@/lib/phone-lift";
import { LiftShell } from "./lift-shell";

/** A page turn every this many ms as the passport is flipped through. */
const GAP = 300;

/** When each step starts, in ms from the passport lifting; `last` is the leaf open at the last page. */
function stepsFor(to: BookWon, last: number, phone: boolean) {
  if (phone) {
    // open at the last page from the first frame, and set down from it
    const press = 1100;
    const seal = press + STAMP_MS + 150;
    const done = to === "stamp" ? seal : seal + 900;
    return { open: 0, press, seal, back: Infinity, cover: Infinity, done };
  }
  const open = 700;
  const press = open + (last - 1) * GAP + 1000;
  const seal = press + STAMP_MS + 150;
  const back = to === "stamp" ? seal + 300 : seal + 1100;
  const cover = back + last * GAP + 350;
  return { open, press, seal, back, cover, done: cover + 2600 };
}

/**
 * The celebration when a path is walked (Rob, 2026-12-12), as the book's:
 * the passport lifts from the shelf and opens at its last page, the hand
 * stamp presses the path's own stamp, in Scholar mode the seal of the path
 * test is set beside it, and it closes as the cover takes its metal and the
 * bar's diamonds are drawn in. On a phone it is that last page alone, open
 * from the start and set down from it (lib/phone-lift).
 */
export function PassportCelebration({
  id,
  title,
  arcs,
  to,
  caption,
  note,
  onClose,
  origin,
  tilt = -2,
}: {
  id: string;
  title: string;
  /** Its parts, every stop stamped. */
  arcs: Arc[];
  /** The Explorer stamp, or the tier of the path test's seal. */
  to: BookWon;
  caption: { title: string; line: string };
  /** A quiet line under the caption (the support note). */
  note?: ReactNode;
  onClose: () => void;
  origin?: HTMLElement | null;
  tilt?: number;
}) {
  const [reduce] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  /** One page, opened at once and set down from it (Rob, 2026-12-26). */
  const [phone] = useState(() => !reduce && isPhoneLift());
  const last = finishLeaf(arcs);
  const [S] = useState(() => stepsFor(to, last, phone));
  /** ms since the lift, in steps: what has happened so far. */
  const [now, setNow] = useState(reduce ? Infinity : 0);
  const [hit, setHit] = useState<{
    x: number;
    y: number;
    size: number;
  } | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [fit] = useState(() =>
    Math.min(
      1.2,
      (window.innerWidth - 24) / (LEAF_W * 2),
      (window.innerHeight - 48 - 2 * 150) / LEAF_H,
    ),
  );
  useEffect(() => {
    if (reduce) return;
    const marks = [
      ...Object.values(S),
      ...Array.from({ length: last }, (_, k) => [
        S.open + k * GAP,
        S.back + k * GAP,
      ]).flat(),
      // a step a phone doesn't take
    ].filter(Number.isFinite);
    const timers = marks.map((t) => setTimeout(() => setNow(t), t));
    timers.push(
      setTimeout(() => {
        const spot = stage.current?.querySelector('[data-stamp="done"]');
        const box = stage.current?.getBoundingClientRect();
        const r = spot?.getBoundingClientRect();
        if (!r || !box || !stage.current) return;
        const k = box.width / stage.current.offsetWidth;
        setHit({
          x: (r.left - box.left + r.width / 2) / k,
          y: (r.top - box.top + r.height / 2) / k,
          size: Math.min(r.width, r.height * 1.5) / k,
        });
      }, S.press),
      setTimeout(() => setHit(null), S.press + STAMP_MS + 50),
    );
    return () => timers.forEach(clearTimeout);
  }, [reduce, S, last]);

  const at = (k: keyof typeof S) => now >= S[k];
  /** Through the pages one leaf at a time to the last, then back to the cover. */
  const open =
    now < S.open
      ? 0
      : now < S.back
        ? Math.min(last, 1 + Math.floor((now - S.open) / GAP))
        : Math.max(0, last - 1 - Math.floor((now - S.back) / GAP));
  const seal = to === "stamp" ? null : to;
  const newCover = at("cover");
  const cover = (
    <div className="relative h-full w-full">
      {/* the old cover stays solid under the new one as it fades in, so
          the cover never goes see-through mid-change */}
      <div className="absolute inset-0">
        <PassportCard
          id={id}
          title={title}
          share={1}
          width={LEAF_W}
          /* once the cover's turn (.7s) is over and it is out of sight */
          bare={now >= S.open + 800}
        />
      </div>
      <div
        className="absolute inset-0 transition-opacity duration-1000"
        style={{ opacity: newCover ? 1 : 0 }}
      >
        <PassportCard
          id={id}
          title={title}
          share={1}
          won={to}
          pop={newCover && !reduce}
          width={LEAF_W}
        />
      </div>
    </div>
  );

  return (
    <LiftShell
      origin={origin}
      tilt={tilt}
      homeWidth={LEAF_W}
      fit={fit}
      phone={phone ? { w: LEAF_W, h: LEAF_H } : undefined}
      caption={caption}
      note={note}
      captionShown={at("done")}
      closeLabel={origin ? "Back to my passports" : "Close"}
      onClose={onClose}
    >
      <style>{STAMPING + DIAMOND_KEYFRAMES}</style>
      <div
        ref={stage}
        className={cn("relative", liftShadow(phone))}
        style={{
          width: phone ? LEAF_W : LEAF_W * 2,
          ...(phone && phoneHand(false)),
        }}
      >
        {hit && <HandStamp {...hit} ink={INK.green} />}
        <PassportFinish
          title={title}
          look={id}
          arcs={arcs}
          open={open}
          page={phone ? last * 2 : undefined}
          cover={cover}
          stamped={at("press")}
          fresh={at("press") && !at("seal") && !reduce}
          seal={at("seal") ? seal : null}
          sealDrop={at("seal") && !at("back") && !reduce}
        />
      </div>
    </LiftShell>
  );
}
