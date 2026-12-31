"use client";

import { liftFrom } from "@/lib/lift-events";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CardBack } from "@/components/myrtle/card-back";
import type { CardBackView } from "@/lib/content/card-back";
import type { CardFaceDisplay } from "@/lib/card-faces";
import { FixedFace } from "./card-face";
import { CardMark } from "./marks";
import { cardFlick, cardTap } from "./card-sound";
import { ModalClose, ModalDim } from "./modal-chrome";

/** The card at its own size in the middle, as the deck modal's. */
const CW = 300;
const CH = (CW * 7) / 5;
/** The book's deck it is dropped on when closed. */
const DW = 96;
const DH = (DW * 7) / 5;
/** The little deck in the top controls (DeckButton's W). */
const HOME_W = 22;

/** When each beat starts, in ms from the dim. */
const T = { rise: 60, flip: 850, pulse: 1350, caption: 1900 };
/** The way out, in ms from the close. */
const OUT = { deck: 0, drop: 350, away: 1000, done: 1650 };

const KEYFRAMES = `@keyframes card-swell {
  0% { transform: scale(1) } 35% { transform: scale(1.07) }
  70% { transform: scale(.985) } 100% { transform: scale(1) }
}
@keyframes card-ring {
  0% { transform: scale(1); opacity: .85 }
  100% { transform: scale(1.45, 1.32); opacity: 0 }
}`;

/** Where the deck button in the top controls is, if there is one. */
function deckButton() {
  return document.querySelector<HTMLElement>("[data-deck-button]");
}

/** Tells the deck button a card has landed, so it can answer. */
export const CARD_LANDED = "myrtle:card-landed";
/** The card is home: the deck bounces and its badge comes back. */
function landed() {
  window.dispatchEvent(new Event(CARD_LANDED));
  liftFrom(deckButton(), false);
}

/**
 * The moment a card is earned (Rob, 2026-12-13): the card rises out of the
 * book's little deck in the top controls back side up ("the card can fly up
 * from the deck since we have a deck on the screen"), or from the foot of the
 * screen where there is none, flips to its face, swells as a pulse
 * rings out from behind it, and the words come in below. Closed, it turns
 * back over and goes home into that little deck; with no deck on screen the
 * book's deck rises at the foot, the card drops onto it, and the deck slides away
 * to the deck button in the top controls (or off the foot of the screen).
 * The same dim, X and caption as the passport, book and deck celebrations.
 */
export function CardCelebration({
  face,
  back,
  caption,
  answered = true,
  onClose,
}: {
  face: CardFaceDisplay;
  back: CardBackView;
  caption: { title: string; line: string };
  /** Off for a card earned by reading: its diamond is still open. */
  answered?: boolean;
  onClose: () => void;
}) {
  const [reduce] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [fit] = useState(() =>
    Math.min(
      1,
      (window.innerWidth - 24) / CW,
      (window.innerHeight - 48 - 2 * 120) / CH,
    ),
  );
  const [beat, setBeat] = useState<keyof typeof T | "start" | "done">(
    reduce ? "done" : "start",
  );
  const [out, setOut] = useState<keyof typeof OUT | "home" | null>(null);
  /** The little deck in the top controls, from the middle of the screen:
   * the card leaves it and goes back into it. */
  const [home] = useState(() => {
    const b = deckButton()?.getBoundingClientRect();
    if (!b || b.width === 0) return null;
    return `translate(${b.left + b.width / 2 - window.innerWidth / 2}px, ${b.top + b.height / 2 - window.innerHeight / 2}px) rotate(0deg) scale(${HOME_W / CW})`;
  });
  /** Where the deck slides away to, from the deck's own middle. */
  const [away, setAway] = useState("translateY(60vh)");

  // the dialog takes focus, and gives it back to what had it, if that is
  // still there
  const dialog = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const before = document.activeElement;
    dialog.current?.focus({ preventScroll: true });
    return () => {
      if (before instanceof HTMLElement && before.isConnected)
        before.focus({ preventScroll: true });
    };
  }, []);

  // the little deck's badge fades while its card is out (lib/lift-events)
  useEffect(() => {
    const deck = deckButton();
    liftFrom(deck, true);
    return () => liftFrom(deck, false);
  }, []);
  useEffect(() => {
    if (reduce) return;
    const timers = (Object.keys(T) as (keyof typeof T)[]).map((k) =>
      setTimeout(() => setBeat(k), T[k]),
    );
    timers.push(setTimeout(cardFlick, T.flip));
    return () => timers.forEach(clearTimeout);
  }, [reduce]);

  const past = (k: keyof typeof T) =>
    beat === "done" || (beat !== "start" && T[beat] >= T[k]);

  const close = () => {
    if (out) return;
    if (reduce) {
      landed();
      onClose();
      return;
    }
    if (home) {
      // back over, and home into the little deck it came from
      setOut("home");
      const timers = [
        setTimeout(cardTap, 560),
        setTimeout(() => {
          landed();
          onClose();
        }, 650),
      ];
      return () => timers.forEach(clearTimeout);
    }
    // the deck sits at the foot; it slides off the foot of the screen
    const deckY = window.innerHeight - 40 - DH / 2;
    const b = deckButton()?.getBoundingClientRect();
    if (b && b.width > 0)
      setAway(
        `translate(${b.left + b.width / 2 - window.innerWidth / 2}px, ${b.top + b.height / 2 - deckY}px) scale(${b.width / DW})`,
      );
    setOut("deck");
    const timers = [
      setTimeout(() => setOut("drop"), OUT.drop),
      setTimeout(cardTap, OUT.drop + 380),
      setTimeout(() => setOut("away"), OUT.away),
      setTimeout(() => {
        landed();
        onClose();
      }, OUT.done),
    ];
    return () => timers.forEach(clearTimeout);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const shown = past("rise") && !out;
  const deckY =
    typeof window === "undefined" ? 0 : window.innerHeight / 2 - 40 - DH / 2;
  const dropped = out === "drop" || out === "away";
  // the card: from its deck (or below the screen), to the middle, and back
  const cardT =
    !past("rise") || out === "home"
      ? (home ??
        `translateY(${window.innerHeight / 2 + CH * fit}px) rotate(-10deg) scale(${fit})`)
      : dropped
        ? `translateY(${deckY}px) rotate(0deg) scale(${DW / CW})`
        : `translateY(0px) rotate(0deg) scale(${fit})`;

  return createPortal(
    <div
      ref={dialog}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={caption.title}
      className="outline-none fixed inset-0 z-50 grid place-items-center overflow-hidden"
    >
      <style>{KEYFRAMES}</style>
      <ModalDim
        shown={past("rise") && out !== "away" && out !== "home"}
        label="Close"
        onClose={close}
      />

      {/* the deck at the foot, and the card dropped on it, slide away together */}
      <div
        className="pointer-events-none absolute inset-0 grid place-items-center"
        style={{
          transform: out === "away" ? `${away}` : "none",
          transformOrigin: `50% calc(100% - ${40 + DH / 2}px)`,
          opacity: out === "away" ? 0 : 1,
          transition:
            "transform .6s cubic-bezier(.55,0,.6,1), opacity .2s ease-in .45s",
        }}
      >
        <div
          className="absolute left-1/2 -ml-[48px]"
          style={{
            bottom: 40,
            width: DW,
            transform: out ? "none" : `translateY(${DH + 60}px)`,
            transition: "transform .4s cubic-bezier(.2,.7,.2,1)",
          }}
        >
          <div className="relative">
            <span
              aria-hidden
              className="absolute inset-0 translate-x-1 translate-y-1 rounded-md border border-rule bg-surface-sunken"
            />
            <div className="relative overflow-hidden rounded-md shadow-raised">
              <CardBack back={back} width={DW} className="border-0" />
            </div>
          </div>
        </div>

        <div
          className="relative"
          style={{
            width: CW,
            height: CH,
            transform: cardT,
            transition:
              out === "home"
                ? "transform .6s cubic-bezier(.5,0,.3,1)"
                : past("rise")
                  ? "transform .7s cubic-bezier(.2,.75,.25,1)"
                  : "none",
          }}
        >
          {/* the pulse rings out from behind the card as it swells */}
          {past("pulse") && !out && !reduce && (
            <>
              {[0, 220].map((d) => (
                <span
                  key={d}
                  aria-hidden
                  className="absolute inset-0 rounded-xl border-2 border-gilt"
                  style={{
                    animation: `card-ring 1.1s cubic-bezier(.2,.6,.3,1) ${d}ms both`,
                    boxShadow:
                      "0 0 24px color-mix(in srgb, var(--gilt) 55%, transparent)",
                  }}
                />
              ))}
            </>
          )}
          <div
            className="relative h-full w-full"
            style={{
              animation:
                past("pulse") && !reduce
                  ? "card-swell .8s ease-out both"
                  : undefined,
              perspective: 1400,
            }}
          >
            <div
              className="relative h-full w-full"
              style={{
                transformStyle: "preserve-3d",
                transform:
                  past("flip") && out !== "home" ? "rotateY(180deg)" : "none",
                transition: "transform .55s cubic-bezier(.4,.1,.3,1)",
              }}
            >
              <div
                className="absolute inset-0 overflow-hidden rounded-md shadow-raised"
                style={{ backfaceVisibility: "hidden" }}
              >
                <CardBack back={back} width={CW} className="border-0" />
              </div>
              <div
                inert
                className="absolute inset-0 overflow-hidden rounded-md bg-surface-raised shadow-raised [&_.animate-bounce]:hidden"
                style={{
                  backfaceVisibility: "hidden",
                  transform: "rotateY(180deg)",
                }}
              >
                <FixedFace face={face} width={CW} scene={false} />
                <CardMark scholar={answered} />
              </div>
            </div>
          </div>
          <div
            className="pointer-events-none absolute top-full left-1/2 mt-8 -ml-[min(13rem,calc(50vw-0.75rem))] w-[min(26rem,calc(100vw-1.5rem))] text-center text-on-ink transition-[opacity,transform] duration-500"
            style={{
              opacity: past("caption") && !out ? 1 : 0,
              transform: past("caption") ? "none" : "translateY(6px)",
            }}
          >
            <p
              className="text-3xl"
              style={{ fontFamily: "var(--font-im-fell), Georgia, serif" }}
            >
              {caption.title}
            </p>
            <p className="mt-2 font-reading text-on-ink/75">{caption.line}</p>
          </div>
        </div>
      </div>

      <ModalClose
        shown={shown}
        label="Put the card in your deck"
        onClose={close}
      />
    </div>,
    document.body,
  );
}
