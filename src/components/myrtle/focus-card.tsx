"use client";
import { modalOpen } from "@/lib/modal-open";
import Image from "@/components/myrtle/media-image";
import Link from "@/components/myrtle/link";
import { X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import { cn } from "@/lib/cn";
import type { Backdrop } from "./art-swap";
import { useAiArt, useHideNudity } from "@/lib/prefs";
import { FocusJourneyBadge } from "@/components/shell/journey-badge";
import { DeckButton } from "@/components/progress/deck-button";

export type FocusProgress = {
  /** How many segments the bar has. */
  count: number;
  /** Segments up to and including this one are filled. */
  at: number;
  /** Read out for the bar, e.g. "Through the idea". */
  label: string;
  /** Segments from here on are short (an idea's questions). */
  shortFrom?: number;
  /** Segments that can be pressed to jump there, with their names. */
  select?: { go: (i: number) => void; name: (i: number) => string };
  /** The current segment's own parts (a session step's cards or questions):
   * it splits into that many short bars with a dot under each, filling as
   * the reader moves through them. */
  part?: { at: number; count: number };
  /** Segments that end in a small diamond: a step with questions. */
  marked?: (i: number) => boolean;
  /** How many slides each segment holds (a narrated stop's steps, mock B):
   * a segment of more than one is that many short bars, always shown, so the
   * bar has one bar per slide. */
  slides?: (i: number) => number;
  /** Whether a slide has been read (stamp-needs-every-slide-read): given, a
   * slide's bar fills for being read, not for being passed, so one skipped
   * shows as a gap, and the one on screen is full ink. */
  read?: (i: number, slide: number) => boolean;
};

/**
 * The frame shared by an idea read as a card (IdeaCardFlow) and a Path
 * session (SessionSteps). Full screen on a phone; on a wider screen a framed
 * card over a picture, faint across the screen, that fades to the next as the
 * reader moves on. At the top: the way out, a caption, where the reader is,
 * the My Journey menu (theme, BSB/KJV, reading settings), and a segmented bar that fills left to right. Only
 * the middle scrolls; the controls stay at the foot, and the arrow keys do
 * what they do (unless something with focus, such as a deck of cards, has
 * already handled the key).
 */
export function FocusCard({
  label,
  caption,
  status,
  tools,
  deck,
  corner,
  leave,
  progress,
  backdrop: picture,
  onForward,
  onBack,
  scroller,
  footer,
  aside,
  fadeMore,
  className,
  children,
}: {
  /** The card's accessible name. */
  label: string;
  /** Small text beside the close button. */
  caption: ReactNode;
  /** Where the reader is ("Page 2 of 5"), read out when it changes. */
  status: ReactNode;
  /** A quiet control before the status (the idea's sources). */
  tools?: ReactNode;
  /** The book whose deck sits small beside My Journey, a tap from its fan. */
  deck?: string;
  /** In the deck's place: a path's own little passport (PathPassportButton). */
  corner?: ReactNode;
  leave: { href: string; label: string };
  progress: FocusProgress;
  /** The picture faint behind the card: the swap shows when the reader hides nudity. */
  backdrop?: Backdrop;
  onForward: (() => void) | null;
  onBack: (() => void) | null;
  scroller?: Ref<HTMLDivElement>;
  /** A soft fade at the foot of the scroll while more sits below it. */
  fadeMore?: boolean;
  footer: ReactNode;
  /** Beside the scrolling middle, on its left (a stop's parts list). */
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const hideNudity = useHideNudity();
  const ai = useAiArt() !== "off";
  const backdrop =
    typeof picture === "string"
      ? picture
      : picture &&
        ((ai && picture.ai) || (hideNudity && picture.swap) || picture.src);
  // The last two pictures, so the new one fades in over the old.
  const [layers, setLayers] = useState<string[]>(backdrop ? [backdrop] : []);
  if (backdrop && layers.at(-1) !== backdrop)
    setLayers([...layers.slice(-1), backdrop]);

  // Off the top of the scroll: a lead picture that runs under the top
  // controls (globals.css, "Bleeding lead") gives them their ground back.
  const [scrolled, setScrolled] = useState(false);
  // More below the scroll's foot (fadeMore): measured as the card or its
  // content resizes, and as it scrolls
  const [more, setMore] = useState(false);
  const row = useRef<HTMLDivElement>(null);
  // the scroll is the row's last child (an aside may stand before it)
  const measure = () => {
    const box = row.current?.lastElementChild;
    if (box) setMore(box.scrollTop + box.clientHeight < box.scrollHeight - 4);
  };
  useEffect(() => {
    const box = row.current?.lastElementChild;
    if (!fadeMore || !box) return;
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    if (box.firstElementChild) ro.observe(box.firstElementChild);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fadeMore]);

  // Empty on arrival, so the bar fills in once the card is up.
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setArrived(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const keys = useRef({ fwd: onForward, back: onBack });
  useEffect(() => {
    keys.current = { fwd: onForward, back: onBack };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey
      )
        return;
      const t = e.target as HTMLElement | null;
      if (
        t?.closest("input, textarea, select, [contenteditable], dialog") ||
        modalOpen()
      )
        return;
      const act =
        e.key === "ArrowRight"
          ? keys.current.fwd
          : e.key === "ArrowLeft"
            ? keys.current.back
            : null;
      if (!act) return;
      e.preventDefault();
      act();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const { count, at, select, shortFrom, part, marked, slides, read } = progress;
  // One segment: filled to `fill` (0 to 1), growing from the left. Steps done
  // are a softer ink; the one being read is full ink, a little thicker, on a
  // darker track, so it stands out from both sides.
  const bar = (fill: number, active = false, shown = active) => (
    <span
      className={cn(
        "block w-full overflow-hidden rounded-full transition-[height,background-color] duration-300 motion-reduce:transition-none",
        active
          ? "h-1.5 bg-rule-strong"
          : "h-1 bg-rule group-hover:bg-rule-strong",
      )}
    >
      <span
        className={cn(
          "block h-full origin-left rounded-full transition-[transform,background-color] duration-500 ease-out motion-reduce:transition-none",
          shown ? "bg-ink" : "bg-ink-muted/70",
        )}
        style={{ transform: `scaleX(${arrived ? fill : 0})` }}
      />
    </span>
  );
  // Every segment has the same shape, so becoming the current one animates
  // (wider, thicker, darker) rather than swapping in a new element. The step
  // being read through with parts inside it stays one bar, filled part of the
  // way, with a dot under it for each part.
  const segment = (i: number) => {
    const n = slides?.(i) ?? 1;
    // a step of several slides: a bar for each, filled up to the one shown
    const split = n > 1;
    const parts = part && i === at && !split ? part : null;
    const upTo = i < at ? n : i > at ? 0 : part && split ? part.at + 1 : 1;
    const on = (j: number) => i === at && j === (split ? (part?.at ?? 0) : 0);
    const filled = (j: number) => (read ? on(j) || read(i, j) : j < upTo);
    const passed = read ? read(i, 0) : i < at;
    return (
      <span className="relative block w-full">
        {split ? (
          <span className="flex gap-0.5">
            {Array.from({ length: n }, (_, j) => (
              <span key={j} className="flex-1">
                {bar(filled(j) ? 1 : 0, i === at, read ? on(j) : i === at)}
              </span>
            ))}
          </span>
        ) : (
          bar(
            parts ? (parts.at + 1) / parts.count : filled(0) ? 1 : 0,
            i === at,
          )
        )}
        {marked?.(i) && (
          // A milestone at the segment's end: pale until the reader is on the
          // step's last part, then ink; filled once passed (or once read).
          <span
            aria-hidden
            className={cn(
              "absolute top-1/2 right-0 -translate-y-1/2 rotate-45 rounded-[1px] border-[1.5px] transition-[width,height,background-color,border-color] duration-300 motion-reduce:transition-none",
              // As big again as the bar is thick: it grows with the current step.
              i === at ? "size-3" : "size-2",
              passed && i !== at
                ? "border-ink-muted bg-ink-muted"
                : i === at && (!parts || parts.at === parts.count - 1)
                  ? "border-ink bg-surface-raised"
                  : "border-rule-strong bg-surface-raised",
            )}
          />
        )}
        {parts && (
          <span aria-hidden className="absolute inset-x-0 top-full mt-1 flex">
            {Array.from({ length: parts.count }, (_, j) => (
              <span key={j} className="flex flex-1 justify-center">
                <span
                  className={cn(
                    "size-1 rounded-full transition-colors duration-300",
                    j === parts.at ? "bg-ink" : "bg-rule-strong",
                  )}
                />
              </span>
            ))}
          </span>
        )}
      </span>
    );
  };
  // The segment being read through widens with its parts, so each is a usable size.
  const grow = (i: number) =>
    slides
      ? { flexGrow: slides(i) }
      : part && i === at
        ? { flexGrow: Math.max(2, part.count) }
        : undefined;
  const short = (i: number) => shortFrom !== undefined && i >= shortFrom;

  return (
    <div
      className={cn(
        "-mx-6 flex min-h-dvh flex-col md:mx-0 md:items-center md:justify-center md:py-6",
        className,
      )}
    >
      {layers.length > 0 && (
        <div
          aria-hidden
          className="idea-backdrop pointer-events-none fixed inset-0 -z-10 hidden overflow-hidden md:block"
        >
          {layers.map((src) => (
            <Image
              key={src}
              src={src}
              alt=""
              fill
              sizes="100vw"
              quality={60}
              className="object-cover"
            />
          ))}
        </div>
      )}
      <section
        aria-label={label}
        data-scrolled={scrolled || undefined}
        className="focus-card relative flex h-dvh w-full flex-col overflow-hidden bg-page md:h-[min(88dvh,50rem)] md:max-w-[54rem] md:rounded-xl md:border md:border-rule md:bg-surface-raised md:shadow-raised"
      >
        <header className="focus-card-head shrink-0 px-4 pt-2 pb-2">
          {/* tighter on a very narrow phone, so the caption keeps its words */}
          <div className="flex items-center gap-2 max-[374px]:gap-1">
            <Link
              href={leave.href}
              aria-label={leave.label}
              className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <X aria-hidden className="size-5" />
            </Link>
            <p className="min-w-0 flex-1 truncate type-ui-caption text-ink-muted">
              {caption}
            </p>
            {tools}
            <p
              className="shrink-0 type-ui-caption text-ink-muted tabular-nums"
              aria-live="polite"
            >
              {status}
            </p>
            {corner ?? (deck && <DeckButton book={deck} />)}
            <FocusJourneyBadge />
          </div>
          {select ? (
            <nav aria-label={progress.label}>
              <ol className="flex gap-1">
                {Array.from({ length: count }, (_, i) => (
                  <li
                    key={i}
                    className={cn(
                      "flex-1 transition-[flex-grow] duration-300 motion-reduce:transition-none",
                      short(i) && "max-w-10",
                    )}
                    style={grow(i)}
                  >
                    <button
                      type="button"
                      onClick={() => select.go(i)}
                      aria-current={i === at ? "step" : undefined}
                      aria-label={select.name(i)}
                      className="group flex h-6 w-full items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                    >
                      {segment(i)}
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
          ) : (
            <div
              role="progressbar"
              aria-label={progress.label}
              aria-valuemin={0}
              aria-valuemax={count}
              aria-valuenow={Math.min(at + 1, count)}
              className="flex h-6 items-center gap-1"
            >
              {Array.from({ length: count }, (_, i) => (
                <span
                  key={i}
                  className={cn(
                    "flex-1 transition-[flex-grow] duration-300 motion-reduce:transition-none",
                    short(i) && "max-w-10",
                  )}
                  style={grow(i)}
                >
                  {segment(i)}
                </span>
              ))}
            </div>
          )}
        </header>

        <div ref={row} className="flex min-h-0 flex-1">
          {aside}
          <div
            ref={scroller}
            onScroll={(e) => {
              setScrolled(e.currentTarget.scrollTop > 8);
              if (fadeMore) measure();
            }}
            data-more={(fadeMore && more) || undefined}
            className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain [container:idea-card/size] data-more:mask-b-from-92%"
          >
            {children}
          </div>
        </div>

        <nav
          aria-label="Move through"
          // relative: a Path stop's narrator caption rises from its top edge
          // over the slide (narration-caption.tsx)
          className="relative flex shrink-0 items-center gap-2 border-t border-rule px-4 py-3"
        >
          {footer}
        </nav>
      </section>
    </div>
  );
}
