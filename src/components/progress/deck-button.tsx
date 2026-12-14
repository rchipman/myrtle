"use client";

import { useEffect, useRef, useState } from "react";
import { CardBack } from "@/components/myrtle/card-back";
import type { CardFaceDisplay } from "@/lib/card-faces";
import { cn } from "@/lib/cn";
import { LIFT, type LiftDetail } from "@/lib/lift-events";
import {
  useFetchedJson,
  useJourney,
  useJourneyData,
} from "@/lib/progress/hooks";
import { CARD_LANDED } from "./card-celebration";
import { useDeck } from "./deck-card";
import { Spread } from "./deck-shelf";

/** The little deck's width in the top controls. */
const W = 22;
/** The size the back is drawn at before it is scaled down to W. */
const DRAWN = 120;
/** The donut badge on the corner of the little deck or passport. */
const R = 5;
const RING = 2 * Math.PI * R;

/**
 * How much is collected, as a little gilt donut on the corner of a small
 * thing in the top controls: the book's deck, or a path's passport.
 */
export function DonutBadge({ got, of }: { got: number; of: number }) {
  const me = useRef<HTMLSpanElement>(null);
  // faded while what it sits on is lifted away (lib/lift-events)
  const [away, setAway] = useState(false);
  useEffect(() => {
    const on = (e: Event) => {
      const { from, up } = (e as CustomEvent<LiftDetail>).detail;
      const host = me.current?.parentElement;
      if (host && (host === from || host.contains(from) || from.contains(host)))
        setAway(up);
    };
    window.addEventListener(LIFT, on);
    return () => window.removeEventListener(LIFT, on);
  }, []);
  return (
    <span
      ref={me}
      aria-hidden
      className={cn(
        "pointer-events-none absolute right-0.5 bottom-1 z-10 grid size-4 place-items-center rounded-full bg-surface-raised shadow-[0_1px_3px_rgb(40_25_10_/_0.45)] ring-2 ring-surface-raised transition-opacity duration-[180ms] motion-reduce:transition-none",
        away && "opacity-0",
      )}
    >
      <svg viewBox="0 0 16 16" className="size-4 -rotate-90">
        <circle
          cx="8"
          cy="8"
          r={R}
          fill="none"
          strokeWidth="3"
          className="stroke-rule"
        />
        {got > 0 && of > 0 && (
          <circle
            cx="8"
            cy="8"
            r={R}
            fill="none"
            strokeWidth="3"
            className="stroke-gilt transition-[stroke-dasharray] duration-700 ease-out motion-reduce:transition-none"
            strokeDasharray={`${(got / of) * RING} ${RING}`}
          />
        )}
      </svg>
    </span>
  );
}

/**
 * The book's deck, small beside My Journey in the top controls of every path
 * step and key idea (Rob, 2026-12-13): a tap opens it in the deck modal, the
 * same fan as My Journey's. An earned card is dropped onto it, and it gives a
 * small bounce as the card lands.
 */
export function DeckButton({
  book,
  width = W,
}: {
  book: string;
  /** The deck's width: small in the top controls, larger on a home card. */
  width?: number;
}) {
  const deck = useDeck(book);
  const [open, setOpen] = useState(false);
  const [landed, setLanded] = useState(0);
  const faces = useFetchedJson<CardFaceDisplay[]>(
    open ? "/api/journey/faces" : null,
  );
  const j = useJourney(useJourneyData());
  useEffect(() => {
    const on = () => setLanded((n) => n + 1);
    window.addEventListener(CARD_LANDED, on);
    return () => window.removeEventListener(CARD_LANDED, on);
  }, []);
  if (!deck) return null;
  const all = deck.ideas.length;
  const ideas = new Set(deck.ideas);
  const got = (j?.cards ?? []).filter((c) => ideas.has(c.idea)).length;
  const mine = faces?.filter((f) => f.book === book) ?? [];
  const standing = new Map((j?.cards ?? []).map((c) => [c.idea, c]));
  return (
    <>
      <button
        type="button"
        data-deck-button
        onClick={() => setOpen(true)}
        aria-label={`Open this book's deck of cards: ${got} of ${all} collected`}
        data-tip={`Your deck: ${got} of ${all}`}
        className={cn(
          "group relative grid shrink-0 place-items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
          width === W
            ? "size-11 rounded-full hover:bg-ink/5"
            : "rounded-sm p-(--space-2)",
        )}
      >
        <span
          key={landed}
          aria-hidden
          className={cn(
            "relative block transition-transform group-hover:-translate-y-0.5",
            landed > 0 && "motion-safe:animate-[deck-land_.45s_ease-out]",
          )}
          style={{ width, height: (width * 7) / 5 }}
        >
          {/* a little fan behind, as the Journey's deck shelf, so it reads
            as more than one card (Rob, 2026-12-13) */}
          {[2, 1].map((n) => (
            <span
              key={n}
              className="absolute inset-0 rounded-[2px] border border-ink/25 bg-surface-sunken shadow-sm"
              style={{
                transform: `translate(${(n * 2.5 * width) / W}px, ${(n * -1.5 * width) / W}px) rotate(${n * 8}deg)`,
              }}
            />
          ))}
          {/* the back drawn at a card's size and scaled down whole, so its
            frame and medallion keep their proportions */}
          <span className="absolute inset-0 overflow-hidden rounded-[2px] bg-surface-raised shadow-sm">
            <span
              className="absolute top-0 left-0 block origin-top-left"
              style={{ transform: `scale(${width / Math.max(DRAWN, width)})` }}
            >
              <CardBack
                back={deck.back}
                width={Math.max(DRAWN, width)}
                simple={width <= DRAWN}
              />
            </span>
          </span>
        </span>
        {/* how much of the deck is collected: a little donut badge on the
          deck's corner, as the gold plus on My Journey (Rob, 2026-12-13) */}
        <DonutBadge got={got} of={all} />
      </button>
      {open && mine.length > 0 && (
        <Spread
          deck={{
            id: book,
            title: mine[0].bookTitle,
            back: deck.back,
            faces: mine,
          }}
          standing={standing}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
