"use client";

import { useEffect, useState } from "react";
import { CardBack } from "@/components/myrtle/card-back";
import type { CardFaceDisplay } from "@/lib/card-faces";
import { cn } from "@/lib/cn";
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

/**
 * The book's deck, small beside My Journey in the top controls of every path
 * step and key idea (Rob, 2026-12-13): a tap opens it in the deck modal, the
 * same fan as My Journey's. An earned card is dropped onto it, and it gives a
 * small bounce as the card lands.
 */
export function DeckButton({ book }: { book: string }) {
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
  const mine = faces?.filter((f) => f.book === book) ?? [];
  const standing = new Map((j?.cards ?? []).map((c) => [c.idea, c]));
  return (
    <>
      <button
        type="button"
        data-deck-button
        onClick={() => setOpen(true)}
        aria-label="Open this book's deck of cards"
        title="Your deck"
        className="group grid size-11 shrink-0 place-items-center rounded-full hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <span
          key={landed}
          aria-hidden
          className={cn(
            "relative block transition-transform group-hover:-translate-y-0.5",
            landed > 0 && "motion-safe:animate-[deck-land_.45s_ease-out]",
          )}
          style={{ width: W, height: (W * 7) / 5 }}
        >
          <span className="absolute inset-0 translate-x-[2px] translate-y-[2px] rounded-[3px] border border-rule bg-surface-sunken" />
          <span className="absolute inset-0 overflow-hidden rounded-[3px] shadow-sm [&>*]:!rounded-[3px]">
            <CardBack back={deck.back} width={W} simple className="border-0" />
          </span>
        </span>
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
