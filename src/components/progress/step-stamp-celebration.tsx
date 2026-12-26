"use client";

import { useEffect, useRef, useState } from "react";
import {
  HandStamp,
  LEAF_H,
  LEAF_W,
  PassportStep,
  phoneHand,
  STAMPING,
  STAMP_MS,
} from "@/components/passport/flip-passport";
import type { Arc } from "@/components/passport/arcs";
import { PassportCard, type BookWon } from "./journey-row";
import { cn } from "@/lib/cn";
import { isPhoneLift, liftShadow } from "@/lib/phone-lift";
import { LiftShell } from "./lift-shell";

/** A page turn every this many ms as the passport is flipped through. */
const GAP = 300;

/** Its visa is stamped once every stop on an arc's page is. */
const visaDone = (a: Arc) => a.stops.every((x) => x.got);

/**
 * One step's stamp (Rob, 2026-12-13: "there should be a per stamp
 * celebration as well, it just stamps and closes"): the path's passport
 * lifts from the little one in the top controls, turns to the step's page,
 * the hand stamp presses the step's stamp (and the arc's visa, when it was
 * the arc's last stop), and it closes and sets itself back down. On a phone
 * it is that one page, open from the start (lib/phone-lift). The whole
 * path's finish has its own, bigger moment (PassportCelebration).
 */
export function StepStampCelebration({
  id,
  title,
  arcs,
  stop,
  share,
  won,
  caption,
  origin,
  onClose,
}: {
  id: string;
  title: string;
  /** Its parts as the reader has them now, the step's stop among the got. */
  arcs: Arc[];
  /** The stop being stamped. */
  stop: string;
  share: number;
  won?: BookWon;
  caption: { title: string; line: string };
  origin?: HTMLElement | null;
  onClose: () => void;
}) {
  const [reduce] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  /** One page, opened at once and set down from it (Rob, 2026-12-26). */
  const [phone] = useState(() => !reduce && isPhoneLift());
  const arc = Math.max(
    0,
    arcs.findIndex((a) => a.stops.some((x) => x.id === stop)),
  );
  const a = arcs[arc];
  const withVisa = !!a && visaDone(a);
  /** Arc i is page i + 2; the leaf that shows it open. */
  const leaf = Math.floor((arc + 3) / 2);
  const [S] = useState(() => {
    if (phone) {
      // open at the page from the first frame, and set down from it
      const press = 1100;
      const visa = press + STAMP_MS + 250;
      const done = (withVisa ? visa : press) + STAMP_MS + 1500;
      return { open: 0, press, visa, back: done, shut: done, done };
    }
    const open = 700;
    const press = open + (leaf - 1) * GAP + 900;
    const visa = press + STAMP_MS + 250;
    const back = (withVisa ? visa + STAMP_MS : press + STAMP_MS) + 900;
    const shut = back + leaf * GAP + 300;
    return { open, press, visa, back, shut, done: shut + 1400 };
  });
  const [now, setNow] = useState(reduce ? Infinity : 0);
  const [hit, setHit] = useState<{
    x: number;
    y: number;
    size: number;
    wide?: { w: number; d: number };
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
    const stampAt = (spot: string, t: number, wide: boolean) => [
      setTimeout(() => {
        const el = stage.current?.querySelector(`[data-stamp="${spot}"]`);
        const box = stage.current?.getBoundingClientRect();
        const r = el?.getBoundingClientRect();
        if (!r || !box || !stage.current) return;
        const k = box.width / stage.current.offsetWidth;
        setHit({
          x: (r.left - box.left + r.width / 2) / k,
          y: (r.top - box.top + r.height / 2) / k,
          size: Math.min(r.width, r.height * 1.5) / k,
          ...(wide
            ? { wide: { w: r.width / k + 8, d: r.height / k + 8 } }
            : {}),
        });
      }, t),
      setTimeout(() => setHit(null), t + STAMP_MS + 50),
    ];
    const marks = [
      ...Object.values(S),
      ...Array.from({ length: leaf }, (_, k) => [
        S.open + k * GAP,
        S.back + k * GAP,
      ]).flat(),
    ];
    const timers = [
      ...marks.map((t) => setTimeout(() => setNow(t), t)),
      ...stampAt(stop, S.press, false),
      ...(withVisa && a ? stampAt(`visa-${a.n}`, S.visa, true) : []),
    ];
    return () => timers.forEach(clearTimeout);
    // Once, from the lift. The parent hands down fresh arcs on every render
    // (a progress write mid-celebration); re-running would restart the
    // timeline from zero, wiping the stamp and pressing it again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const at = (k: keyof typeof S) => now >= S[k];
  const open =
    now < S.open
      ? 0
      : now < S.back
        ? Math.min(leaf, 1 + Math.floor((now - S.open) / GAP))
        : Math.max(0, leaf - 1 - Math.floor((now - S.back) / GAP));
  // the step's stamp (and its visa) are blank until they are pressed
  const stamped = at("press");
  const shown = arcs.map((x) => ({
    ...x,
    stops: x.stops.map((y) => (y.id === stop ? { ...y, got: stamped } : y)),
  }));
  const visas = new Set(
    arcs
      .filter((x) => visaDone(x) && (x !== a || !withVisa || at("visa")))
      .map((x) => x.n),
  );
  const fresh =
    withVisa && at("visa") && now < S.visa + STAMP_MS
      ? `visa-${a.n}`
      : stamped && now < S.press + STAMP_MS
        ? stop
        : null;

  return (
    <LiftShell
      origin={origin}
      tilt={0}
      homeWidth={LEAF_W}
      fit={fit}
      phone={phone ? { w: LEAF_W, h: LEAF_H } : undefined}
      caption={caption}
      captionShown={at("press")}
      closeLabel="Back to the step"
      onClose={onClose}
      closeAt={reduce ? 2600 : S.done}
    >
      <style>{STAMPING}</style>
      <div
        ref={stage}
        className={cn("relative", liftShadow(phone))}
        style={{
          width: phone ? LEAF_W : LEAF_W * 2,
          ...(phone && phoneHand(!!hit?.wide)),
        }}
      >
        {hit && a && <HandStamp {...hit} ink={a.ink} />}
        <PassportStep
          title={title}
          look={id}
          arcs={shown}
          open={open}
          page={phone ? arc + 2 : undefined}
          fresh={fresh}
          visas={visas}
          cover={
            <PassportCard
              id={id}
              title={title}
              share={share}
              won={won}
              width={LEAF_W}
            />
          }
        />
      </div>
    </LiftShell>
  );
}
