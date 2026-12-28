"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/cn";
import { useFlowTarget } from "@/lib/flow";
import { CARD } from "@/lib/ui";
import { buttonClass } from "@/components/myrtle/button";

const KEY_SKIP = "input, textarea, select, [contenteditable], [popover]";

/**
 * The interactive frame around idea cards. CSS decides the layout (globals.css,
 * "Idea cards"), so there is no flash before hydration:
 *  - under `md`, and on wider screens when Reading Settings say "paged": a deck,
 *    one card at a time on a horizontal scroll-snap track (native swipe), with
 *    Previous / Next, a progress row and the left and right arrow keys;
 *  - otherwise a vertical stack of distinct cards.
 * Each card is a labelled group ("Card 3 of 6"). Moving by key focuses the new
 * card, so a screen reader reads it; the buttons keep focus and a polite live
 * region says where you are. Reduced motion jumps instead of scrolling smoothly.
 */
export function CardDeck({
  cards,
  names,
  label,
  className,
}: {
  cards: ReactNode[];
  /** Each card's name as a stop's parts list says it (path-slides-follow-
   * narration, mock B): "idea" for a paragraph of the idea, a reading's ref. */
  names?: string[];
  /** Names the whole set, e.g. "Loyalty in a foreign land: idea cards". */
  label: string;
  className?: string;
}) {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  // The card last turned to by a button or key, inside a Path session: it
  // jumps there and fades up, as a session step does, instead of sliding.
  const [entered, setEntered] = useState<number | null>(null);
  const [announce, setAnnounce] = useState("");
  const total = cards.length;

  const isDeck = () =>
    !!track.current &&
    getComputedStyle(track.current).flexDirection.startsWith("row");

  const cardAt = (i: number) =>
    track.current?.children.item(i) as HTMLElement | null;

  // Which card is showing: the one whose left edge is nearest the scroll position.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      if (!isDeck()) return;
      let best = 0;
      let bestGap = Infinity;
      Array.from(el.children).forEach((c, i) => {
        const gap = Math.abs((c as HTMLElement).offsetLeft - el.scrollLeft);
        if (gap < bestGap) [best, bestGap] = [i, gap];
      });
      setIndex(best);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  // In a deck the track is as tall as the card showing (not the tallest card),
  // so a short card has no empty space and the controls sit right under it.
  // Follows the card as it grows, e.g. when a passage or "Evidence" opens.
  useEffect(() => {
    const el = track.current;
    const card = el?.children.item(index) as HTMLElement | null;
    if (!el || !card) return;
    const fit = () => {
      if (!isDeck()) return el.style.removeProperty("height");
      const pad = parseFloat(getComputedStyle(el).paddingBottom) || 0;
      // offsetHeight rounds to a whole pixel and the track clips: a card
      // 228.33px tall lost the hairline that closes its verse. The computed
      // height keeps the fraction (and, unlike the rect, ignores transforms).
      const tall =
        parseFloat(getComputedStyle(card).height) || card.offsetHeight;
      el.style.height = `${Math.ceil(tall) + pad}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(card);
    window.addEventListener("resize", fit);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, [index]);

  // Announce only real moves, not the first render.
  const shown = useRef(0);
  useEffect(() => {
    if (shown.current === index) return;
    shown.current = index;
    setAnnounce(`Card ${index + 1} of ${total}`);
  }, [index, total]);

  const go = useCallback((i: number, focus: boolean) => {
    const el = track.current;
    const card = cardAt(i);
    if (!el || !card) return;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const inSession = !!el.closest(".session-focus");
    el.scrollTo({
      left: card.offsetLeft,
      behavior: reduce || inSession ? "auto" : "smooth",
    });
    setIndex(i);
    if (inSession) setEntered(i);
    if (focus) card.focus({ preventScroll: true });
  }, []);

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if ((e.target as HTMLElement).closest(KEY_SKIP) || !isDeck()) return;
    const next = e.key === "ArrowRight" ? index + 1 : index - 1;
    e.preventDefault();
    if (next < 0 || next >= total) return;
    // Keep focus on the button if that is where it is; otherwise follow the card.
    const onButton = (e.target as HTMLElement).closest("[data-deck-button]");
    go(next, !onButton);
  };

  // An outer frame (a Path session's Back / Continue) can turn the cards: see
  // useFlowTarget in lib/flow.ts.
  useFlowTarget(root, {
    more: index < total - 1,
    back: index > 0,
    label: "Next card",
    sub: `${index + 2} of ${total}`,
    at: index,
    count: total,
    go: (dir) => go(index + dir, false),
    to: (i) => i >= 0 && i < total && go(i, false),
  });

  const atStart = index === 0;
  const atEnd = index === total - 1;

  return (
    <section
      ref={root}
      aria-label={label}
      aria-roledescription="card deck"
      className={cn("idea-deck", className)}
      onKeyDown={onKeyDown}
    >
      <div ref={track} className="idea-deck-track">
        {cards.map((card, i) => (
          <div
            key={i}
            role="group"
            aria-label={`Card ${i + 1} of ${total}`}
            data-slide-name={names?.[i]}
            tabIndex={-1}
            data-entered={i === entered ? "" : undefined}
            className={cn(
              CARD,
              "idea-card flow-root outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
            )}
          >
            <p
              aria-hidden
              className="idea-card-count mb-3 font-ui text-xs font-medium text-ink-muted tabular-nums"
            >
              {i + 1} / {total}
            </p>
            {card}
          </div>
        ))}
      </div>

      <div className="idea-deck-controls mt-4 items-center justify-between gap-3 font-ui">
        <DeckButton
          label="Previous card"
          disabled={atStart}
          onClick={() => go(index - 1, false)}
        >
          <ArrowLeft aria-hidden className="size-4" />
          <span className="max-[22rem]:sr-only">Previous</span>
        </DeckButton>
        <div className="flex flex-col items-center gap-1.5">
          <span className="text-sm text-ink tabular-nums">
            {index + 1} of {total}
          </span>
          <span aria-hidden className="flex gap-1.5">
            {cards.map((_, i) => (
              <span
                key={i}
                className={cn(
                  "size-1.5 rounded-full",
                  i === index ? "bg-ink" : "bg-rule-strong",
                )}
              />
            ))}
          </span>
        </div>
        <DeckButton
          label="Next card"
          disabled={atEnd}
          onClick={() => go(index + 1, false)}
        >
          <span className="max-[22rem]:sr-only">Next</span>
          <ArrowRight aria-hidden className="size-4" />
        </DeckButton>
      </div>
      <p aria-live="polite" className="sr-only">
        {announce}
      </p>
    </section>
  );
}

/** A pill button that stays focusable at the ends (aria-disabled), so focus never drops. */
function DeckButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      data-deck-button
      aria-label={label}
      aria-disabled={disabled}
      onClick={() => !disabled && onClick()}
      className={cn(
        buttonClass("secondary"),
        "min-w-11 cursor-pointer px-4",
        "aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:border-rule-strong aria-disabled:hover:bg-transparent",
      )}
    >
      {children}
    </button>
  );
}
