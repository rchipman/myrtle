"use client";

import {
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import type { CardFaceDisplay } from "@/lib/card-faces";
import { markCelebrated } from "@/lib/progress/cards-celebrated";
import { markSeen } from "@/lib/progress/store";
import type { CardCelebration } from "./card-celebration";
import { useDeck } from "./deck-card";
import { cardMomentKey } from "./moments";

/** The page under the celebration never waits longer than this for it. */
const GIVE_UP_MS = 3000;

/**
 * A card's own celebration (CardCelebration) over the slide its reader has
 * just come to. `playing` is true from `play()` until it is closed: the slide
 * stays inert meanwhile. Marked celebrated as it opens, so it never plays
 * twice, and its toast is spent once it is done, not before, so a deck's own
 * moment waits behind it. If it can't load, the slide is given back and the
 * toast is left to say it.
 */
export function useCardMoment({
  idea,
  book,
  face,
  near,
  answered,
  onDone,
}: {
  idea: string;
  book: string;
  face?: CardFaceDisplay;
  /** The card may be won soon: fetch what the celebration needs. */
  near: boolean;
  /** Its questions are answered: the gold diamond, not the open one. */
  answered: boolean;
  /** Closed, and the slide live again: where focus goes. */
  onDone: () => void;
}): { playing: boolean; play: () => void; celebration: ReactNode } {
  const [playing, setPlaying] = useState(false);
  const [Moment, setMoment] = useState<ComponentType<
    Parameters<typeof CardCelebration>[0]
  > | null>(null);
  const back = useDeck(book)?.back;
  const showing = playing && !!Moment && !!back && !!face;

  const wanted = near || playing;
  useEffect(() => {
    if (!wanted) return;
    let live = true;
    import("./card-celebration").then(
      (m) => live && setMoment(() => m.CardCelebration),
      () => {},
    );
    return () => {
      live = false;
    };
  }, [wanted]);

  useEffect(() => {
    if (!playing || showing) return;
    const t = window.setTimeout(() => setPlaying(false), GIVE_UP_MS);
    return () => window.clearTimeout(t);
  }, [playing, showing]);

  useEffect(() => {
    if (!showing) return;
    markCelebrated(idea);
    const spend = () => markSeen([cardMomentKey(idea)]);
    // closed, or left by the browser's own back button; a reload or a closed
    // tab never gets to the cleanup
    window.addEventListener("pagehide", spend);
    return () => {
      window.removeEventListener("pagehide", spend);
      spend();
    };
  }, [showing, idea]);

  const played = useRef(false);
  useEffect(() => {
    if (played.current && !playing) onDone();
    played.current = playing;
  }, [playing, onDone]);

  return {
    playing,
    play: () => setPlaying(true),
    celebration: showing && (
      <Moment
        face={face}
        back={back}
        answered={answered}
        caption={{
          title: "You earned the card",
          line: `“${face.title}” is in your ${face.bookTitle} deck now.`,
        }}
        onClose={() => setPlaying(false)}
      />
    ),
  };
}
