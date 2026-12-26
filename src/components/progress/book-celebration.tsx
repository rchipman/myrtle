"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  HandStamp,
  phoneHand,
  STAMPING,
  STAMP_MS,
} from "@/components/passport/flip-passport";
import { cn } from "@/lib/cn";
import { isPhoneLift, liftShadow } from "@/lib/phone-lift";
import { LiftShell } from "./lift-shell";
import {
  COVER_W,
  H,
  OpenBook,
  W,
  type BookPart,
  type ChapterLine,
} from "./book-open";
import {
  BookCover,
  DIAMOND_KEYFRAMES,
  type BookWon,
  type CoverBook,
} from "./journey-row";

const STAMP_KEYFRAMES = `@keyframes seal-under {
  0%, 55% { opacity: 1 } 70%, 100% { opacity: 0 }
}`;

/** When each step starts, in ms from the book appearing: the hand stamp
 * takes longer than the wax seal's drop. */
function stepsFor(to: BookWon, phone: boolean) {
  if (phone) {
    // open at its inside cover from the first frame, and set down from it
    const press = 1100;
    const never = Infinity;
    return {
      open: 0,
      bare: 0,
      press,
      close: never,
      cover: never,
      done: press + (to === "stamp" ? STAMP_MS + 150 : 1300),
    };
  }
  const press = 1700;
  const close = press + (to === "stamp" ? STAMP_MS + 200 : 1300);
  /* bare: the cover's turn (.7s) is over and it is out of sight */
  return {
    open: 700,
    bare: 1500,
    press,
    close,
    cover: close + 800,
    done: close + 3400,
  };
}
type Step = keyof ReturnType<typeof stepsFor>;

/**
 * The celebration when a book is won (Rob, 2026-12-12): the book comes up
 * closed, opens to its inside cover, the stamp or seal is pressed onto it,
 * and it closes again as the cover takes its new metal and the bar's
 * diamonds are set in. On a phone it is the inside cover alone, open from
 * the start and set down from it (lib/phone-lift).
 */
export function BookCelebration({
  s,
  of,
  title,
  chapters,
  parts,
  from,
  to,
  award,
  caption,
  note,
  onClose,
  origin,
  tilt = -2,
}: {
  s: CoverBook;
  of: number;
  title?: string;
  chapters: ChapterLine[];
  parts: BookPart[];
  /** What the book had won before: nothing, the stamp or a lower seal. */
  from: BookWon | null;
  /** What it has just won. */
  to: BookWon;
  /** The stamp or seal for what has been won (null: none yet), at this size. */
  award: (won: BookWon | null, size: number) => ReactNode;
  caption: { title: string; line: string };
  /** A quiet line under the caption (the support note). */
  note?: ReactNode;
  onClose: () => void;
  /** The small book on the page it is lifted from and set back on (Rob, 2026-12-12); else it rises in the middle. */
  origin?: HTMLElement | null;
  /** How crooked the small book lies, in degrees. */
  tilt?: number;
}) {
  const [reduce] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  /** One page, opened at once and set down from it (Rob, 2026-12-26). */
  const [phone] = useState(() => !reduce && isPhoneLift());
  const [STEPS] = useState(() => stepsFor(to, phone));
  const [step, setStep] = useState<Step | "up">(reduce ? "done" : "up");
  /** Where the hand stamp comes down, in the stage's own (unscaled) px. */
  const [hit, setHit] = useState<{ x: number; y: number } | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [fit] = useState(() =>
    Math.min(
      1,
      (window.innerWidth - 24) / (W * 2),
      (window.innerHeight - 48 - 2 * 150) / H,
    ),
  );
  useEffect(() => {
    if (reduce) return;
    const timers = (Object.keys(STEPS) as Step[])
      // a step a phone doesn't take
      .filter((k) => Number.isFinite(STEPS[k]))
      .map((k) => setTimeout(() => setStep(k), STEPS[k]));
    // the passport's own hand stamp, for the Explorer stamp (Rob, 2026-12-12)
    if (to === "stamp") {
      timers.push(
        setTimeout(() => {
          const spot = stage.current?.querySelector("[data-award]");
          const box = stage.current?.getBoundingClientRect();
          const r = spot?.getBoundingClientRect();
          if (!r || !box || !stage.current) return;
          const k = box.width / stage.current.offsetWidth;
          setHit({
            x: (r.left - box.left + r.width / 2) / k,
            y: (r.top - box.top + r.height / 2) / k,
          });
        }, STEPS.press),
        setTimeout(() => setHit(null), STEPS.press + STAMP_MS + 50),
      );
    }
    return () => timers.forEach(clearTimeout);
  }, [reduce, STEPS, to]);
  const at = (k: Step) =>
    phone
      ? step !== "up" && STEPS[step] >= STEPS[k]
      : step === "done" || (step !== "up" && STEPS[step] >= STEPS[k]);
  const pressed = at("press");
  const newCover = at("cover");
  const turn = at("open") && !at("close") ? 1 : 0;
  const read = chapters.filter((c) => c.read).length;

  const cover = (
    <div className="relative h-full w-full">
      {/* the old cover stays solid under the new one as it fades in, and its
          bar comes off once the cover has turned out of sight, so the award is drawn onto a
          clean cover when it closes (Rob, 2026-12-12) */}
      <div className="absolute inset-0">
        <BookCover
          s={s}
          read={read}
          of={of}
          width={COVER_W}
          ribbon={false}
          won={from ?? undefined}
          bare={at("bare")}
        />
      </div>
      <div
        className="absolute inset-0 transition-opacity duration-1000"
        style={{ opacity: newCover ? 1 : 0 }}
      >
        <BookCover
          s={s}
          read={read}
          of={of}
          width={COVER_W}
          ribbon={false}
          won={to}
          pop={newCover && !reduce}
        />
      </div>
    </div>
  );
  // the stamp is inked under the hand stamp as in the passport; a seal
  // drops on in wax, as on the passport's cover
  const stamping = to === "stamp";
  const inside = (
    <div
      data-award
      className={cn(
        "relative grid place-items-center",
        pressed && !reduce && "ps-thud",
      )}
      style={
        pressed && !reduce && stamping
          ? { animation: `ps-thud ${STAMP_MS}ms both` }
          : undefined
      }
    >
      <div
        style={
          pressed
            ? reduce
              ? { opacity: 0 }
              : {
                  animation: stamping
                    ? `ps-under ${STAMP_MS}ms both`
                    : "seal-under .7s both",
                }
            : undefined
        }
      >
        {award(from, 90)}
      </div>
      {pressed && (
        <div
          className={cn("absolute", stamping && "ps-ink")}
          style={{
            animation: reduce
              ? undefined
              : stamping
                ? `ps-ink ${STAMP_MS}ms ease-out both`
                : "ps-drop .7s cubic-bezier(.3,.1,.3,1) both",
            ["--r" as string]: "0deg",
          }}
        >
          {award(to, 90)}
        </div>
      )}
    </div>
  );

  return (
    <LiftShell
      origin={origin}
      tilt={tilt}
      homeWidth={W}
      fit={fit}
      phone={phone ? { w: W, h: H } : undefined}
      caption={caption}
      note={note}
      captionShown={step === "done"}
      closeLabel={origin ? "Back to my books" : "Close"}
      onClose={onClose}
    >
      <style>{STAMPING + STAMP_KEYFRAMES + DIAMOND_KEYFRAMES}</style>
      {/* the book is closed on its right half, as a passport lies before it opens */}
      <div
        ref={stage}
        className="relative"
        style={{
          width: phone ? W : W * 2,
          ...(phone && phoneHand(false)),
        }}
      >
        {hit && <HandStamp x={hit.x} y={hit.y} size={80} ink="#5d7458" />}
        <div className={liftShadow(phone)}>
          <OpenBook
            s={s}
            read={read}
            of={of}
            title={title}
            chapters={chapters}
            parts={parts}
            award={inside}
            openTo={turn}
            page={phone ? 1 : undefined}
            settled={false}
            cover={cover}
            still
          />
        </div>
      </div>
    </LiftShell>
  );
}
