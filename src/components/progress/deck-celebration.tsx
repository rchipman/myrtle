"use client";

import { useEffect, useState } from "react";
import { CardBack } from "@/components/myrtle/card-back";
import type { CardBackView } from "@/lib/content/card-back";
import type { CardFaceDisplay } from "@/lib/card-faces";
import { FixedFace } from "./card-face";
import { CardMark, DeckCard, DIAMOND_KEYFRAMES } from "./journey-row";
import { cardFlick, cardRiffle, cardTap } from "./card-sound";
import { LiftShell } from "./lift-shell";

/** A card at the middle of the hand, at its own size in the stage, as the deck modal's. */
const CW = 300;
const CH = (CW * 7) / 5;
/** How many cards show either side of the middle one; the last fades out (as the deck modal). */
const HAND = 5;

function stepsFor(n: number) {
  /** Each card's turn in the middle as the hand is gone through. */
  const gap = Math.round(Math.min(240, Math.max(140, 2600 / n)));
  const deal = 700;
  const up = deal + 650;
  const through = up + 450 + n * 30;
  const back = through + n * gap + 500;
  const gather = back + 650;
  const mark = gather + 650;
  return { gap, deal, up, through, back, gather, mark, done: mark + 2400 };
}

/**
 * The celebration when a deck is complete (Rob, 2026-12-12): it lifts off
 * the page and opens into a hand, each card turns face up in turn, the hand
 * turns back over and gathers into the deck, and the mark is drawn on its
 * bar: gold when every card's questions were answered, the open diamond
 * when even one is an Explorer card.
 */
export function DeckCelebration({
  back,
  cards,
  caption,
  onClose,
  origin,
  tilt = -2,
}: {
  back: CardBackView;
  /** Every card in the deck, in order; `explorer` when taken without its questions. */
  cards: { face: CardFaceDisplay; explorer?: boolean }[];
  caption: { title: string; line: string };
  onClose: () => void;
  origin?: HTMLElement | null;
  tilt?: number;
}) {
  const n = cards.length;
  const won = cards.some((c) => c.explorer) ? "stamp" : "gold";
  const [reduce] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [S] = useState(() => stepsFor(n));
  /** ms since the lift, in steps: what has happened so far. */
  const [now, setNow] = useState(reduce ? Infinity : 0);
  const [fit] = useState(() =>
    Math.min(
      1,
      (window.innerWidth - 24) / CW,
      (window.innerHeight - 48 - 2 * 150) / (CH + 60),
    ),
  );
  useEffect(() => {
    if (reduce) return;
    const marks = [
      S.deal,
      S.up,
      ...cards.map((_, i) => S.through + i * S.gap),
      S.back,
      S.gather,
      S.mark,
      S.done,
    ];
    const timers = marks.map((t) => setTimeout(() => setNow(t), t));
    const play = (t: number, f: () => void) => timers.push(setTimeout(f, t));
    play(S.deal, () => cardRiffle(n));
    play(S.up, () => cardRiffle(n));
    cards.forEach((_, i) => i && play(S.through + i * S.gap, cardFlick));
    play(S.back, () => cardRiffle(n));
    play(S.gather + 380, cardTap);
    return () => timers.forEach(clearTimeout);
  }, [reduce, S, cards, n]);

  const dealt = now >= S.deal && now < S.gather;
  const faceUp = now >= S.up && now < S.back;
  /** The card in the middle of the hand. */
  const at =
    now < S.through
      ? 0
      : Math.min(n - 1, Math.floor((now - S.through) / S.gap));

  return (
    <LiftShell
      origin={origin}
      tilt={tilt}
      homeWidth={CW}
      fit={fit}
      caption={caption}
      captionShown={now >= S.done}
      closeLabel={origin ? "Back to my decks" : "Close"}
      onClose={onClose}
    >
      <style>{DIAMOND_KEYFRAMES}</style>
      <div className="relative" style={{ width: CW, height: CH }}>
        {cards.map((c, i) => {
          const d = i - at;
          const far = Math.abs(d);
          const mid = d === 0;
          // a hand, as the deck modal's: every card turns about a point far
          // below, so they arc; the middle one rises out of it
          return (
            <div
              key={c.face.idea}
              className="absolute inset-0"
              style={{
                zIndex: 20 - Math.min(far, 19),
                transformOrigin: "50% 420%",
                transform: !dealt
                  ? `translate(${(n - 1 - i) * -0.8}px, ${(n - 1 - i) * 0.8}px)`
                  : mid
                    ? "translateY(-28px)"
                    : `rotate(${d * 5}deg) translateY(${20 + far * 4}px)`,
                opacity: dealt && far >= HAND ? 0 : 1,
                transition:
                  "transform .5s cubic-bezier(.3,.6,.2,1), opacity .4s",
                transitionDelay:
                  now >= S.through || now >= S.gather ? "0ms" : `${far * 45}ms`,
                perspective: 1400,
              }}
            >
              <div
                className="h-full w-full origin-top transition-transform duration-500"
                style={{ transform: mid || !dealt ? "none" : "scale(.86)" }}
              >
                <div
                  className="relative h-full w-full"
                  style={{
                    transformStyle: "preserve-3d",
                    transform: faceUp ? "rotateY(180deg)" : "none",
                    transition: "transform .5s cubic-bezier(.4,.1,.3,1)",
                    transitionDelay: faceUp
                      ? `${i * 30}ms`
                      : `${(n - 1 - i) * 45}ms`,
                  }}
                >
                  <div
                    className="absolute inset-0 rounded-md shadow-raised"
                    style={{ backfaceVisibility: "hidden" }}
                  >
                    <CardBack
                      back={back}
                      width={CW}
                      simple
                      className="border-0"
                    />
                  </div>
                  <div
                    inert
                    className="absolute inset-0 overflow-hidden rounded-md bg-surface-raised shadow-raised [&_.animate-bounce]:hidden"
                    style={{
                      backfaceVisibility: "hidden",
                      transform: "rotateY(180deg)",
                    }}
                  >
                    <FixedFace face={c.face} width={CW} scene={false} />
                    <CardMark scholar={!c.explorer} />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        {/* the gathered deck, its bar drawn in */}
        <div
          className="absolute inset-0 z-[200] transition-opacity duration-500"
          style={{ opacity: now >= S.mark ? 1 : 0 }}
        >
          <DeckCard
            back={back}
            has={n}
            all={n}
            won={won}
            pop={now >= S.mark && !reduce}
            width={CW}
          />
        </div>
      </div>
    </LiftShell>
  );
}
