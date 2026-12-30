"use client";

import { ideaHref } from "@/lib/idea-href";
import { TIP_TONES } from "@/components/myrtle/tip";
import Link from "@/components/myrtle/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { CardBack } from "@/components/myrtle/card-back";
import { Sprig } from "@/components/myrtle/ornament";
import type { CardFaceDisplay } from "@/lib/card-faces";
import { cn } from "@/lib/cn";
import type { DeckView } from "@/lib/content/card-deck";
import { MAX_STRENGTH } from "@/lib/progress/milestones";
import { FixedFace } from "./card-face";
import { CardMark } from "./marks";

/** Each book's deck, fetched once per tab (/api/cards/[book]). */
const decks = new Map<string, DeckView | null>();
const pending = new Map<string, Promise<DeckView | null>>();

function loadDeck(book: string): Promise<DeckView | null> {
  let p = pending.get(book);
  if (!p) {
    p = fetch(`/api/cards/${book}`)
      .then((r) => (r.ok ? (r.json() as Promise<DeckView>) : null))
      .catch(() => null)
      .then((d) => {
        decks.set(book, d);
        return d;
      });
    pending.set(book, p);
  }
  return p;
}

/** A book's card back and its cards' verse audio and other translation. */
export function useDeck(book: string): DeckView | null | undefined {
  const [deck, setDeck] = useState(() => decks.get(book));
  useEffect(() => {
    let live = true;
    void loadDeck(book).then((d) => live && setDeck(d));
    return () => {
      live = false;
    };
  }, [book]);
  return decks.get(book) ?? deck;
}

/** Several books' decks, for cards drawn from more than one book. */
export function useDecks(books: string[]): Map<string, DeckView> {
  const key = [...new Set(books)].join(",");
  const [, loaded] = useState(0);
  useEffect(() => {
    let live = true;
    void Promise.all(key.split(",").map(loadDeck)).then(
      () => live && loaded((n) => n + 1),
    );
    return () => {
      live = false;
    };
  }, [key]);
  const out = new Map<string, DeckView>();
  for (const b of key.split(",")) {
    const d = decks.get(b);
    if (d) out.set(b, d);
  }
  return out;
}

/**
 * The gilt edge: none at strength 0, then a little more gold with each review
 * the card came through. `--gilt` is the brand's only gold, so it stays thin.
 */
const GILT_SHARE = [0, 40, 70, 100];

function edge(strength: number): CSSProperties | undefined {
  const s = Math.max(0, Math.min(MAX_STRENGTH, Math.round(strength)));
  if (s === 0) return undefined;
  return {
    borderColor: `color-mix(in srgb, var(--gilt) ${GILT_SHARE[s]}%, var(--rule))`,
    boxShadow:
      s === MAX_STRENGTH
        ? "inset 0 0 0 1px color-mix(in srgb, var(--gilt) 45%, transparent)"
        : undefined,
  };
}

const MS = 760;
/** A card just earned lies face down this long, then turns over. */
const REST_MS = 600;
/** From a card just earned coming in to its face lying up. */
export const CARD_TURN_MS = REST_MS + MS;
const EASE = "cubic-bezier(.3,.6,.2,1)";

/** The back before the deck arrives: plain, the sprig in the middle. */
function BlankBack({ width }: { width: number }) {
  return (
    <span
      aria-hidden
      className="flex aspect-[5/7] items-center justify-center rounded-md border border-rule bg-surface-sunken text-gilt"
      style={{ width }}
    >
      <Sprig className="opacity-60" />
    </span>
  );
}

/**
 * A key-idea card, the one card everywhere (Rob, 2026-12-11: "we now have
 * canonical cards for all the books"; sizes by place: 180 small, 240 in a
 * grid, 300 alone). One size front and back, 5:7.
 *
 * Collected, it lies face up (the face: FixedFace, its gilt edge growing with
 * each review) and a tap lifts and turns it to its book's back and again.
 * Not collected, it lies face down (its book's back), linking to the idea; a
 * hover or focus says what it is and how to collect it. Just earned
 * (`turnsUp`), it comes in face down and turns itself over.
 * The back and the verse's audio and other translation come per book from
 * /api/cards/[book].
 */
export function DeckCard({
  face,
  collected,
  width = 240,
  strength = 0,
  practice = false,
  explorer = false,
  captioned = true,
  turnsUp = false,
  heading = "h3",
  link = true,
  className,
}: {
  face: CardFaceDisplay;
  collected: boolean;
  width?: number;
  strength?: number;
  practice?: boolean;
  /** Earned by reading, its questions not all answered: the open diamond, not
   * the gold one. */
  explorer?: boolean;
  /** Off where the page around it says how its diamond turns gold. */
  captioned?: boolean;
  /** Just earned: starts face down and turns up by itself. */
  turnsUp?: boolean;
  heading?: "h2" | "h3" | "h4";
  /** The title opens the idea's deck; off inside that deck. */
  link?: boolean;
  className?: string;
}) {
  const deck = useDeck(face.book);
  const [up, setUp] = useState(
    () => !turnsUp || matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [turns, setTurns] = useState(0);
  // turned once, by itself, unless the reader's tap got there first
  const owed = useRef(!up);
  useEffect(() => {
    if (!owed.current) return;
    const t = window.setTimeout(() => {
      if (!owed.current) return;
      owed.current = false;
      setTurns((n) => n + 1);
      setUp(true);
    }, REST_MS);
    return () => window.clearTimeout(t);
  }, []);
  const back = deck?.back ? (
    <CardBack back={deck.back} width={width} />
  ) : (
    <BlankBack width={width} />
  );

  // Not collected: face down, its book's back (Rob, 2026-12-15: never a
  // greyed face); a hover or focus says what it is and how to collect it.
  if (!collected)
    return (
      <article className={cn("relative", className)} style={{ width }}>
        <Link
          href={ideaHref(face.book, face.idea)}
          className="group relative block rounded-md bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
        >
          <div inert aria-hidden>
            {back}
          </div>
          <span
            role="tooltip"
            // the shared tooltip's ink look, set in the card (Rob, 2026-12-13)
            className={cn(
              TIP_TONES.ink,
              "pointer-events-none absolute inset-x-3 bottom-3 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100",
            )}
          >
            <span className="block font-reading text-sm">{face.title}</span>
            <span className="mt-0.5 block opacity-80">
              Not collected yet. Read every page of this key idea to collect the
              card.
            </span>
          </span>
          <span className="sr-only">
            {face.title}: not collected yet. Open the key idea to collect it.
          </span>
        </Link>
      </article>
    );

  const s = Math.max(0, Math.min(MAX_STRENGTH, strength));
  const turn = () => {
    owed.current = false;
    setTurns((t) => t + 1);
    setUp((u) => !u);
  };
  return (
    <article className={cn("flex flex-col gap-2", className)} style={{ width }}>
      {/* Not a <button>: the face holds its own (listen, BSB/KJV, the title link). */}
      <div
        role="button"
        tabIndex={0}
        data-deck-card=""
        aria-pressed={!up}
        aria-label={`Turn ${face.title} ${up ? "over" : "face up"}`}
        onClick={turn}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          turn();
        }}
        className="block cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
        style={{
          width,
          perspective: width * 5,
          animation: turns
            ? `deck-lift-${turns % 2 ? "a" : "b"} ${MS}ms ${EASE}`
            : undefined,
        }}
      >
        <div
          className="relative grid text-left"
          style={{
            transformStyle: "preserve-3d",
            transform: up ? "none" : "rotateY(180deg)",
            transition: `transform ${MS}ms ${EASE}`,
          }}
        >
          <div
            inert={!up}
            className="relative"
            style={{ gridArea: "1/1", backfaceVisibility: "hidden" }}
          >
            <FixedFace
              face={face}
              width={width}
              extras={deck?.extras[face.idea]}
              link={link}
              heading={heading}
              edge={edge(s)}
            />
            <CardMark scholar={!explorer} />
          </div>
          <div
            inert={up}
            style={{
              gridArea: "1/1",
              backfaceVisibility: "hidden",
              transform: "rotateY(180deg)",
            }}
          >
            {back}
          </div>
        </div>
      </div>
      {practice && (
        <p className="flex items-center gap-1.5 font-ui text-xs text-ink-muted">
          <span aria-hidden className="size-1.5 rounded-full bg-ink" />
          Ready for practice
        </p>
      )}
      {explorer && captioned && (
        <p className="font-ui text-xs text-ink-muted">
          Earned by reading. Answer its questions to turn the diamond gold.
        </p>
      )}
      <span className="sr-only">
        {explorer ? "Earned by reading" : "Collected"}. Strength {s} of{" "}
        {MAX_STRENGTH}.
      </span>
    </article>
  );
}
