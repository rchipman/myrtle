"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { MODAL_BACKDROP, MODAL_CLOSE } from "./modal-chrome";
import { useEffect, useRef, useState } from "react";
import { CardBack } from "@/components/myrtle/card-back";
import type { CardFaceDisplay } from "@/lib/card-faces";
import { cn } from "@/lib/cn";
import type { CardBackView } from "@/lib/content/card-back";
import { BOOKS, bookSlug } from "@/lib/bible/books";
import { bySection } from "@/lib/bible/sections";
import { FixedFace } from "./card-face";
import { DeckCard } from "./deck-card";
import { DeckCard as DeckCover } from "./journey-row";
import type { DeckLevel, DeckLevels } from "@/lib/progress/deck-awards";
import { ProgressBar } from "@/components/myrtle/progress-bar";

export type Standing = {
  strength?: number;
  practice?: boolean;
  explorer?: true;
};

export type Deck = {
  id: string;
  title: string;
  back?: CardBackView;
  faces: CardFaceDisplay[];
  /** Backs by book, for a deck mixing books (a Path stop's); else `back`. */
  backs?: Map<string, CardBackView>;
};

const STACK = 150;
const BOOK_BY_SLUG = new Map(BOOKS.map((b) => [bookSlug(b), b]));

/** A book's deck lying closed: its back on top, two cards peeking out behind. */
function Stack({
  deck,
  got,
  won,
  onOpen,
}: {
  deck: Deck;
  got: number;
  /** How far it has climbed, once every card is in. */
  won?: DeckLevel;
  onOpen: () => void;
}) {
  const none = got === 0;
  const total = deck.faces.length;
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="group flex flex-col items-center gap-3 rounded-lg p-2 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <span
          className={cn(
            "relative block transition-transform duration-300 group-hover:-translate-y-1 motion-reduce:transition-none",
            none && "grayscale",
          )}
          style={{ width: STACK }}
        >
          {[2, 1].map((n) => (
            <span
              key={n}
              aria-hidden
              className="absolute inset-0 rounded-md border border-rule bg-surface-raised shadow-raised transition-transform duration-300"
              style={{
                transform: `translate(${n * 5}px, ${n * -4}px) rotate(${n * 3}deg)`,
              }}
            />
          ))}
          {/* solid behind, so a faded deck isn't see-through */}
          <span className="relative block rounded-md bg-surface-raised">
            {deck.back && won ? (
              /* a full deck wears its award, as on the hub's row: its bar
                 and diamonds, and in gold the sheen (Rob, 2026-12-12) */
              <DeckCover
                back={deck.back}
                has={got}
                all={total}
                won={won}
                width={STACK}
              />
            ) : deck.back ? (
              <CardBack
                back={deck.back}
                width={STACK}
                className={cn(none && "opacity-60")}
              />
            ) : (
              <span
                className="block aspect-[5/7] rounded-md border border-rule bg-surface-sunken"
                style={{ width: STACK }}
              />
            )}
            {/* the reader's progress through this deck, on the deck itself */}
            <span
              aria-hidden
              className="absolute top-2 right-2 rounded-full bg-ink/85 px-2 py-0.5 font-ui text-xs font-semibold text-on-ink tabular-nums shadow-raised"
            >
              {got}/{total}
            </span>
          </span>
        </span>
        <ProgressBar
          value={got}
          max={total}
          tone="gilt"
          style={{ width: STACK }}
        />
        <span>
          <span
            className="block font-reading text-lg leading-tight text-balance"
            style={{ maxWidth: STACK }}
          >
            {deck.title}
          </span>
          {/* the badge and bar show it; this says it aloud */}
          <span className="sr-only">
            {got} of {total} collected
          </span>
        </span>
      </button>
    </li>
  );
}

const CARD = 300;
const SWIPE = 40;
/** How many cards show either side of the chosen one; the last fades out. */
const HAND = 5;

/**
 * A deck opened: its cards fanned, the chosen one in the middle and full size
 * (tap to turn it over, or open the idea if not yet collected); a tap on a
 * card at the side, a swipe, the arrows or the arrow keys move through them.
 */
export function Spread({
  deck,
  standing,
  onClose,
  start,
}: {
  deck: Deck;
  standing: Map<string, Standing>;
  onClose: () => void;
  /** The card to open on (a tap on it in a small fan); else the first collected. */
  start?: number;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [at, setAt] = useState(() => {
    if (start !== undefined) return start;
    const first = deck.faces.findIndex((f) => standing.has(f.idea));
    return Math.max(0, first);
  });
  // the cards leave the deck a frame after it opens, so they fan out
  const [dealt, setDealt] = useState(false);
  const [settled, setSettled] = useState(false);
  const down = useRef<number | null>(null);
  const swiped = useRef(false);
  const n = deck.faces.length;
  const go = (i: number) => setAt(Math.max(0, Math.min(n - 1, i)));

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (!d.open) d.showModal();
    const t = requestAnimationFrame(() =>
      requestAnimationFrame(() => setDealt(true)),
    );
    const u = setTimeout(() => setSettled(true), 900);
    return () => {
      cancelAnimationFrame(t);
      clearTimeout(u);
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={`${deck.title}: ${n} cards`}
      onClose={onClose}
      onCancel={onClose}
      onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(at - 1);
        else if (e.key === "ArrowRight") go(at + 1);
      }}
      className={cn(
        "m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-transparent p-0",
        MODAL_BACKDROP,
      )}
    >
      <div className="pointer-events-none flex h-full flex-col items-center justify-center gap-4 overflow-hidden px-4">
        <div className="pointer-events-auto flex w-full max-w-3xl items-center justify-between text-on-ink">
          <p className="font-reading text-2xl">
            {deck.title}
            <span className="ml-3 font-ui text-sm text-on-ink/70 tabular-nums">
              {at + 1} of {n}
            </span>
          </p>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label="Close the deck"
            className={MODAL_CLOSE}
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>

        <div
          className="pointer-events-auto relative touch-pan-y select-none"
          style={{ width: CARD, height: (CARD * 7) / 5 + 60 }}
          onPointerDown={(e) => {
            down.current = e.clientX;
            swiped.current = false;
          }}
          onPointerUp={(e) => {
            if (down.current === null) return;
            const dx = e.clientX - down.current;
            down.current = null;
            if (Math.abs(dx) < SWIPE) return;
            swiped.current = true;
            go(dx < 0 ? at + 1 : at - 1);
          }}
          onClickCapture={(e) => {
            // a swipe is not also a tap on the card under it
            if (!swiped.current) return;
            swiped.current = false;
            e.preventDefault();
            e.stopPropagation();
          }}
        >
          {deck.faces.map((f, i) => {
            const d = i - at;
            const far = Math.abs(d);
            if (far > HAND) return null;
            const c = standing.get(f.idea);
            const back = deck.backs?.get(f.book) ?? deck.back;
            const mid = d === 0;
            // a hand: every card turns about a point far below, so they arc;
            // the chosen one rises out of it. Before the deal, all sit in the deck.
            return (
              <div
                key={f.idea}
                className="absolute top-0 left-0 transition-[transform,opacity] duration-500 ease-[cubic-bezier(.3,.6,.2,1)] motion-reduce:transition-none"
                style={{
                  transformOrigin: "50% 420%",
                  transform: !dealt
                    ? "translateY(30%) scale(.55)"
                    : mid
                      ? "translateY(-28px)"
                      : `rotate(${d * 5}deg) translateY(${20 + far * 4}px)`,
                  transitionDelay: settled ? "0ms" : `${far * 45}ms`,
                  zIndex: 20 - far,
                  opacity: far === HAND ? 0 : 1,
                }}
              >
                {/* a solid base, so a faded card doesn't show those behind it */}
                {mid ? (
                  <div className={cn(!c && "rounded-md bg-surface-raised")}>
                    <DeckCard
                      face={f}
                      collected={!!c}
                      strength={c?.strength}
                      practice={c?.practice}
                      explorer={!!c?.explorer}
                      width={CARD}
                      heading="h3"
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label={`Show ${f.title}`}
                    onClick={() => go(i)}
                    className="block origin-top scale-[.86] cursor-pointer rounded-md bg-surface-raised"
                  >
                    <span inert className="block [&_.animate-bounce]:hidden">
                      {/* not collected: face down (Rob, 2026-12-15) */}
                      {!c && back ? (
                        <CardBack back={back} width={CARD} />
                      ) : !c ? (
                        // its back still loading: a blank, never the face
                        <span
                          className="block rounded-md border border-rule bg-surface-sunken"
                          style={{ width: CARD, height: CARD * 1.4 }}
                        />
                      ) : (
                        <FixedFace face={f} width={CARD} scene={false} />
                      )}
                    </span>
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="pointer-events-auto relative z-30 flex items-center gap-4 rounded-full bg-ink/60 px-2 py-1 text-on-ink">
          <button
            type="button"
            onClick={() => go(at - 1)}
            disabled={at === 0}
            aria-label="Previous card"
            className="grid size-11 place-items-center rounded-full border border-on-ink/40 hover:bg-on-ink/10 focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-30"
          >
            <ChevronLeft aria-hidden className="size-5" />
          </button>
          <span className="font-ui text-sm text-on-ink/70">
            Swipe or tap a card at the side
          </span>
          <button
            type="button"
            onClick={() => go(at + 1)}
            disabled={at === n - 1}
            aria-label="Next card"
            className="grid size-11 place-items-center rounded-full border border-on-ink/40 hover:bg-on-ink/10 focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-30"
          >
            <ChevronRight aria-hidden className="size-5" />
          </button>
        </div>
      </div>
    </dialog>
  );
}

/**
 * Every book's deck, stacked under the nine sections of the Bible (Rob,
 * 2026-12-28, in place of the eras), Beyond the Bible's last. A deck expands
 * only when tapped (Rob, 2026-12-11: "like a fan in a modal, click or swipe
 * to go through them").
 */
export function DeckShelf({
  faces,
  backs,
  standing,
  levels,
}: {
  faces: CardFaceDisplay[];
  backs: Record<string, CardBackView>;
  standing: Map<string, Standing>;
  levels: DeckLevels;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const decks: Deck[] = [];
  for (const f of faces) {
    const d = decks.at(-1);
    if (d && d.id === f.book) d.faces.push(f);
    else
      decks.push({
        id: f.book,
        title: f.bookTitle,
        back: backs[f.book],
        faces: [f],
      });
  }
  const shown = decks.find((d) => d.id === open);
  const gotIn = (d: Deck) => d.faces.filter((f) => standing.has(f.idea)).length;
  const started = decks.filter((d) => gotIn(d) > 0).length;
  // Only the decks begun, unless asked or none are (Rob, 2026-12-11).
  const [all, setAll] = useState(false);
  const showAll = all || started === 0;
  const listed = decks.filter((d) => showAll || gotIn(d) > 0);
  // a deck that isn't one of the 66 books' is a Beyond era's
  const beyond = listed.filter((d) => !BOOK_BY_SLUG.has(d.id));
  const shelves = [
    ...bySection(listed, (d) => BOOK_BY_SLUG.get(d.id)?.osis),
    ...(beyond.length > 0
      ? [{ id: "beyond", label: "Beyond the Bible", books: beyond }]
      : []),
  ];
  return (
    <div>
      {started > 0 && started < decks.length && (
        <div className="mb-8 flex items-center gap-3 font-ui text-sm">
          <button
            type="button"
            role="switch"
            aria-checked={all}
            aria-labelledby="deck-all-label"
            onClick={() => setAll((a) => !a)}
            className={cn(
              "inline-flex h-8 w-14 shrink-0 items-center rounded-pill border border-rule bg-surface-raised p-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
              all && "border-ink",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "size-6 rounded-full transition-transform motion-reduce:transition-none",
                all ? "translate-x-6 bg-ink" : "bg-rule",
              )}
            />
          </button>
          <span id="deck-all-label">
            Show the decks you haven&apos;t started ({decks.length - started})
          </span>
        </div>
      )}
      <div className="flex flex-wrap gap-x-12 gap-y-10">
        {shelves.map((shelf) => {
          return (
            <section key={shelf.id} aria-labelledby={`decks-${shelf.id}`}>
              <h3 id={`decks-${shelf.id}`} className="type-kicker text-ink">
                {shelf.label}
              </h3>
              <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-6 [&>li>button]:p-0">
                {shelf.books.map((d) => (
                  <Stack
                    key={d.id}
                    deck={d}
                    got={gotIn(d)}
                    won={levels.get(d.id)}
                    onOpen={() => setOpen(d.id)}
                  />
                ))}
              </ul>
            </section>
          );
        })}
        {shown && (
          <Spread
            key={shown.id}
            deck={shown}
            standing={standing}
            onClose={() => setOpen(null)}
          />
        )}
      </div>
    </div>
  );
}
