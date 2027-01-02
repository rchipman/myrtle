"use client";
import { ArrowLeft, ArrowRight, Box, List } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { Button } from "@/components/myrtle/button";
import { CloseButton } from "@/components/myrtle/close-button";
import Link from "@/components/myrtle/link";
import { cn } from "@/lib/cn";
import { useAiArt } from "@/lib/prefs";
import { SHEET, SHEET_SIDE } from "@/lib/ui";

/** Something in the room: an exhibit that opens, a way out, or a shut door. */
export type RoomThing = {
  id: string;
  label: string;
  hint?: string;
  /** Its middle, as a share of the room's width. */
  at: number;
  /** Its width, in hundredths of the room's height. */
  wide: number;
  /** What stands there, drawn or hung. Decoration: the label says what it is. */
  art: ReactNode;
  /** An exhibit's title and what its sheet holds. */
  title?: string;
  sheet?: ReactNode;
  /** A way out. With neither a sheet nor an href it is a door still shut. */
  href?: string;
};

/** How far a press may wander and still be a tap. */
const SLOP = 8;
/** One press of an arrow, as a share of what is on screen. */
const STEP = 0.4;

const reduced = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * A room of the museum as a shadowbox (beyond-room-sample, Rob 2027-01-01):
 * a back wall, the things in the room and a front edge, each a little wider
 * than the last, so they slide past each other as the reader drags. Drag to
 * look around, tap a thing to open it, or take a door out. A drag never opens
 * anything, and up-and-down swipes still scroll the page (touch-pan-y).
 * Arrow keys look around; Tab goes to each thing in order and the room turns
 * to show it. The things are one list, so a screen reader hears a plain list
 * of the room, and "See it as a list" shows that list to anyone. Reduced
 * motion: all layers are one width, so nothing slides past anything. The
 * room is all AI sketches, so with AI art off the list is all there is.
 */
export function Shadowbox({
  name,
  things,
  back,
  front,
}: {
  name: string;
  things: RoomThing[];
  back: ReactNode;
  front: ReactNode;
}) {
  const [listed, setListed] = useState(false);
  const noArt = useAiArt() === "off";
  const asList = listed || noArt;
  const [ends, setEnds] = useState({ left: true, right: false });
  const ids = useId();
  const stage = useRef<HTMLDivElement>(null);
  const layers = useRef<HTMLElement[]>([]);
  const dialogs = useRef(new Map<string, HTMLDialogElement>());
  /** How far in the reader has looked, 0 to 1. */
  const look = useRef(0);
  const room = useRef({ view: 0, spare: [0, 0, 0] });
  const frame = useRef(0);
  const press = useRef<{
    id: number;
    x: number;
    from: number;
    last: number;
    at: number;
    speed: number;
    dragging: boolean;
  } | null>(null);
  /** The click that ends a drag is not a tap. */
  const dragged = useRef(false);

  const show = useCallback((to: number) => {
    const p = Math.min(1, Math.max(0, to));
    look.current = p;
    layers.current.forEach((el, i) => {
      el.style.transform = `translate3d(${-p * room.current.spare[i]}px,0,0)`;
    });
    const left = p <= 0.001;
    const right = p >= 0.999;
    setEnds((e) =>
      e.left === left && e.right === right ? e : { left, right },
    );
  }, []);

  const glide = useCallback(
    (to: number) => {
      cancelAnimationFrame(frame.current);
      if (reduced()) return show(to);
      const from = look.current;
      const end = Math.min(1, Math.max(0, to));
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - start) / 250));
        show(from + (end - from) * (1 - (1 - t) ** 3));
        if (t < 1) frame.current = requestAnimationFrame(tick);
      };
      frame.current = requestAnimationFrame(tick);
    },
    [show],
  );

  // The layers' widths follow the stage's size; measure once per size, never
  // while dragging.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    layers.current = [...el.querySelectorAll<HTMLElement>("[data-layer]")];
    const measure = () => {
      const view = el.clientWidth;
      room.current = {
        view,
        spare: layers.current.map((l) => l.offsetWidth - view),
      };
      show(look.current);
    };
    const seen = new ResizeObserver(measure);
    seen.observe(el);
    // And the layers: reduced motion gives all three one width.
    for (const l of layers.current) seen.observe(l);
    return () => {
      seen.disconnect();
      cancelAnimationFrame(frame.current);
    };
  }, [show, asList]);

  // A name inside a sheet links to another page, and Next keeps this one alive
  // but hidden: a sheet left open would block the next page, and come back with
  // the reader.
  useLayoutEffect(() => {
    const sheets = dialogs.current;
    return () => {
      for (const d of sheets.values()) {
        d.close();
        // A browser without popovers throws on the selector.
        if (!("popover" in HTMLElement.prototype)) continue;
        for (const pop of d.querySelectorAll<HTMLElement>(":popover-open"))
          pop.hidePopover();
      }
    };
  }, []);

  const down = (e: PointerEvent) => {
    dragged.current = false;
    if (!e.isPrimary || e.button !== 0) return;
    cancelAnimationFrame(frame.current);
    press.current = {
      id: e.pointerId,
      x: e.clientX,
      from: look.current,
      last: e.clientX,
      at: e.timeStamp,
      speed: 0,
      dragging: false,
    };
  };

  const move = (e: PointerEvent) => {
    const p = press.current;
    const spare = room.current.spare[1];
    if (!p || p.id !== e.pointerId || spare <= 0) return;
    // The button was let go outside the room, which never heard of it.
    if (e.pointerType === "mouse" && !(e.buttons & 1)) {
      press.current = null;
      return;
    }
    if (!p.dragging) {
      if (Math.abs(e.clientX - p.x) < SLOP) return;
      p.dragging = true;
      dragged.current = true;
      // From here, not from the press, so the room doesn't jump by the slop.
      p.x = e.clientX;
      stage.current?.setPointerCapture(e.pointerId);
    }
    const dt = e.timeStamp - p.at;
    if (dt > 0) {
      p.speed = 0.7 * ((e.clientX - p.last) / dt) + 0.3 * p.speed;
      p.last = e.clientX;
      p.at = e.timeStamp;
    }
    show(p.from - (e.clientX - p.x) / spare);
  };

  const up = (e: PointerEvent) => {
    const p = press.current;
    press.current = null;
    if (!p?.dragging || e.type === "pointercancel" || reduced()) return;
    // A flick carries on a little and slows down.
    let speed = e.timeStamp - p.at > 60 ? 0 : p.speed;
    let then = performance.now();
    const coast = (now: number) => {
      const dt = Math.min(40, Math.max(0, now - then));
      then = now;
      show(look.current - (speed * dt) / room.current.spare[1]);
      speed *= Math.exp(-dt / 220);
      if (Math.abs(speed) > 0.02 && look.current > 0 && look.current < 1)
        frame.current = requestAnimationFrame(coast);
    };
    frame.current = requestAnimationFrame(coast);
  };

  // A press that leaves before it is a drag is over: the room never hears the
  // button come up, and a later press outside would look like the same one.
  const leave = () => {
    if (!press.current?.dragging) press.current = null;
  };

  const turn = (by: -1 | 1) => {
    const { view, spare } = room.current;
    if (spare[1] > 0) glide(look.current + (by * STEP * view) / spare[1]);
  };

  const keys = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowLeft") turn(-1);
    else if (e.key === "ArrowRight") turn(1);
    else if (e.key === "Home") glide(0);
    else if (e.key === "End") glide(1);
    else return;
    e.preventDefault();
  };

  /** Turn the room so a thing reached by Tab stands in the middle. */
  const face = (t: RoomThing) => {
    const { view, spare } = room.current;
    if (spare[1] > 0) glide((t.at * (view + spare[1]) - view / 2) / spare[1]);
  };

  const open = (id: string) => dialogs.current.get(id)?.showModal();

  return (
    <div>
      {asList ? (
        <ul className="divide-y divide-rule border-y border-rule">
          {things.map((t) => {
            const words = (
              <>
                <span className="block font-reading text-xl leading-snug font-medium">
                  {t.label}
                </span>
                {t.hint && (
                  <span className="mt-1 block font-ui text-sm text-ink-muted">
                    {t.hint}
                  </span>
                )}
              </>
            );
            const row =
              "block w-full cursor-pointer py-(--space-4) text-left hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-focus";
            return (
              <li key={t.id}>
                {t.sheet ? (
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    onClick={() => open(t.id)}
                    className={row}
                  >
                    {words}
                  </button>
                ) : t.href ? (
                  <Link href={t.href} className={row}>
                    {words}
                  </Link>
                ) : (
                  <div className="py-(--space-4)">{words}</div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <div
          ref={stage}
          role="group"
          tabIndex={0}
          aria-label={`${name}. The left and right arrow keys look around.`}
          data-shadowbox
          onKeyDown={keys}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onPointerLeave={leave}
          onDragStart={(e) => e.preventDefault()}
          onClickCapture={(e) => {
            // A key press clicks with detail 0, and is never the end of a drag.
            if (!dragged.current || e.detail === 0) return;
            dragged.current = false;
            e.preventDefault();
            e.stopPropagation();
          }}
          style={{ containerType: "size" }}
          className="relative -mx-6 h-[64svh] max-h-[38rem] min-h-[26rem] cursor-grab touch-pan-y overflow-clip border-y-8 border-ink bg-surface-sunken select-none sm:mx-0 sm:rounded-md sm:border-x-8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus active:cursor-grabbing ink:border-rule-strong"
        >
          <div
            data-layer
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-0 w-[max(222cqh,134cqw)] will-change-transform motion-reduce:w-[max(256cqh,150cqw)]"
          >
            {back}
          </div>
          <ul
            data-layer
            aria-label="In this room"
            className="absolute inset-y-0 left-0 w-[max(256cqh,150cqw)] will-change-transform"
          >
            {things.map((t) => {
              const style: CSSProperties = {
                left: `${t.at * 100}%`,
                width: `${t.wide}cqh`,
              };
              const inside = (
                <>
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-0 transition-transform duration-200 group-hover:-translate-y-0.5 motion-reduce:transition-none"
                  >
                    {t.art}
                  </span>
                  <span
                    className={cn(
                      "absolute inset-x-0 bottom-[5cqh] mx-auto flex min-h-11 w-fit max-w-full items-center justify-center rounded-xs border border-rule-strong px-3 py-1 text-center type-ui-label leading-snug text-balance",
                      t.sheet || t.href
                        ? "bg-surface-raised text-ink group-hover:border-ink"
                        : "bg-surface-sunken text-ink-muted",
                    )}
                  >
                    {t.label}
                  </span>
                </>
              );
              const thing =
                "group absolute inset-y-0 block -translate-x-1/2 cursor-pointer rounded-md focus-visible:outline-3 focus-visible:-outline-offset-4 focus-visible:outline-focus";
              const shown = {
                style,
                onFocus: (e: { currentTarget: HTMLElement }) => {
                  if (e.currentTarget.matches(":focus-visible")) face(t);
                },
              };
              return (
                <li key={t.id}>
                  {t.sheet ? (
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      onClick={() => open(t.id)}
                      className={thing}
                      {...shown}
                    >
                      {inside}
                    </button>
                  ) : t.href ? (
                    <Link
                      href={t.href}
                      draggable={false}
                      className={thing}
                      {...shown}
                    >
                      {inside}
                    </Link>
                  ) : (
                    <div
                      style={style}
                      className="absolute inset-y-0 -translate-x-1/2"
                    >
                      {inside}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <div
            data-layer
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-0 w-[max(290cqh,172cqw)] will-change-transform motion-reduce:w-[max(256cqh,150cqw)]"
          >
            {front}
          </div>
          {/* The box's own depth: shade cast in from its frame. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 shadow-[inset_0_0_3rem_rgb(0_0_0/0.35)]"
          />
        </div>
      )}
      {!noArt && (
        <div className="mt-(--space-3) flex min-h-11 flex-wrap items-center justify-between gap-(--space-3)">
          {asList ? (
            <span />
          ) : (
            <div className="flex items-center gap-(--space-2)">
              <Look label="Look left" off={ends.left} onClick={() => turn(-1)}>
                <ArrowLeft aria-hidden className="size-5" />
              </Look>
              <Look label="Look right" off={ends.right} onClick={() => turn(1)}>
                <ArrowRight aria-hidden className="size-5" />
              </Look>
              <p className="type-ui-caption text-ink-muted">
                Drag to look around.
                <br className="sm:hidden" /> Tap a thing to open it.
              </p>
            </div>
          )}
          <Button
            variant="quiet"
            size="sm"
            className="min-h-11"
            onClick={() => setListed((v) => !v)}
          >
            {asList ? (
              <Box aria-hidden className="size-4" />
            ) : (
              <List aria-hidden className="size-4" />
            )}
            {asList ? "Back to the room" : "See it as a list"}
          </Button>
        </div>
      )}
      {things.map(
        (t) =>
          t.sheet && (
            <dialog
              key={t.id}
              ref={(el) => {
                if (el) dialogs.current.set(t.id, el);
                else dialogs.current.delete(t.id);
              }}
              aria-labelledby={`${ids}-${t.id}`}
              onClick={(e) => {
                // A click on the dialog itself is a click on the backdrop.
                if (e.target === e.currentTarget) e.currentTarget.close();
              }}
              className={cn(SHEET, SHEET_SIDE)}
            >
              <div className="flex shrink-0 items-center gap-2 border-b border-rule py-1 pr-2 pl-5">
                <h2
                  id={`${ids}-${t.id}`}
                  className="flex-1 font-reading text-xl leading-snug font-medium"
                >
                  {t.title}
                </h2>
                <CloseButton
                  label="Close and go back to the room"
                  onClick={(e) => e.currentTarget.closest("dialog")?.close()}
                  size="md"
                />
              </div>
              <div className="overflow-y-auto overscroll-contain px-5 pt-(--space-4) pb-(--space-6)">
                {t.sheet}
              </div>
            </dialog>
          ),
      )}
    </div>
  );
}

function Look({
  label,
  off,
  onClick,
  children,
}: {
  label: string;
  off: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      data-tip={label}
      // Not `disabled`: that would drop the focus of someone pressing it.
      aria-disabled={off}
      onClick={onClick}
      className={cn(
        "grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border border-rule-strong text-ink hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
        off && "cursor-default opacity-40 hover:bg-transparent",
      )}
    >
      {children}
    </button>
  );
}
