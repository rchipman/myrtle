"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { EraArt } from "@/components/atlas/atlas-timeline";
import { cn } from "@/lib/cn";
import type { EraId } from "@/lib/story";

export type RoloBook = { id: string; title: string; src?: string };
type RoloEra = { id: EraId; label: string };

/** Distance from the middle (0 to 4) → where it sits and how it looks. */
/** As a share of half the line's width. */
const X = [0, 0.3, 0.56, 0.78, 0.96];
const SCALE = [1, 0.7, 0.56, 0.46, 0.38];
const FADE = [1, 0.85, 0.55, 0.25, 0];
const SIDE = 3;

export function RolodexMock({
  books,
  eras,
}: {
  books: RoloBook[];
  eras: RoloEra[];
}) {
  const [tap, setTap] = useState<"turn" | "open">("turn");
  return (
    <div className="mt-8 space-y-12">
      <fieldset className="flex flex-wrap items-center gap-3 font-ui text-sm">
        <legend className="sr-only">Tapping a book at the side</legend>
        <span className="text-ink-muted">Tap a book at the side:</span>
        {(
          [
            ["turn", "A. turns it to the middle (tap again to open)"],
            ["open", "B. opens it straight away"],
          ] as const
        ).map(([v, label]) => (
          <label
            key={v}
            className={cn(
              "cursor-pointer rounded-pill border px-3 py-1",
              tap === v
                ? "border-ink bg-ink text-on-ink"
                : "border-rule-strong text-ink-muted hover:text-ink",
            )}
          >
            <input
              type="radio"
              name="tap"
              value={v}
              checked={tap === v}
              onChange={() => setTap(v)}
              className="sr-only"
            />
            {label}
          </label>
        ))}
      </fieldset>

      <Panel
        title="Book page: Exodus"
        note="Under the framed painting, where the book either side sits today."
      >
        <Rolodex
          items={books.map((b) => ({ id: b.id, label: b.title }))}
          current={Math.max(
            0,
            books.findIndex((b) => b.id === "exodus"),
          )}
          kind="book"
          tap={tap}
          size={52}
          render={(i) => <BookThumb book={books[i]} />}
        />
      </Panel>

      <Panel
        title="Book page: Genesis, the first book"
        note="At either end the line simply stops."
      >
        <Rolodex
          items={books.map((b) => ({ id: b.id, label: b.title }))}
          current={0}
          kind="book"
          tap={tap}
          size={52}
          render={(i) => <BookThumb book={books[i]} />}
        />
      </Panel>

      <Panel
        title="Era front door: Exile"
        note="On the cover, in the frosted pill that holds the medallions today."
      >
        <div className="rounded-md bg-linear-to-br from-ink/85 to-gilt/70 p-8">
          <div className="mx-auto max-w-2xl rounded-full bg-surface-raised/85 px-2 py-1.5 shadow-raised backdrop-blur-sm">
            <Rolodex
              items={eras.map((e) => ({ id: e.id, label: e.label }))}
              current={eras.findIndex((e) => e.id === "exile")}
              kind="era"
              tap={tap}
              size={60}
              compact
              render={(i) => <EraArt era={eras[i].id} on px={60} />}
            />
          </div>
        </div>
      </Panel>
    </div>
  );
}

function Panel({
  title,
  note,
  children,
}: {
  title: string;
  note: string;
  children: ReactNode;
}) {
  return (
    <section>
      <h2 className="type-ui-label">{title}</h2>
      <p className="mb-4 font-ui text-sm text-ink-muted">{note}</p>
      <div className="rounded-md border border-rule bg-surface-raised p-4 shadow-raised">
        {children}
      </div>
    </section>
  );
}

function BookThumb({ book }: { book: RoloBook }) {
  return (
    <span className="relative grid size-full place-items-center overflow-hidden rounded-full border-2 border-gilt bg-surface-sunken font-read text-ink-muted">
      {book.src ? (
        <Image
          src={book.src}
          alt=""
          fill
          sizes="52px"
          className="object-cover"
        />
      ) : (
        <span className="text-lg">{book.title[0]}</span>
      )}
    </span>
  );
}

function Rolodex({
  items,
  current,
  kind,
  tap,
  size,
  compact,
  render,
}: {
  items: { id: string; label: string }[];
  current: number;
  kind: "book" | "era";
  tap: "turn" | "open";
  size: number;
  compact?: boolean;
  render: (i: number) => ReactNode;
}) {
  const [at, setAt] = useState(current);
  const [opened, setOpened] = useState<string>();
  const box = useRef<HTMLDivElement>(null);
  const [half, setHalf] = useState(200);
  const wheel = useRef(0);
  const drag = useRef<{ x: number; from: number } | null>(null);
  const last = items.length - 1;
  const go = (i: number) => setAt(Math.max(0, Math.min(last, i)));

  // the line spreads to its width (up to 680px)
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) =>
      setHalf(Math.min(e.contentRect.width / 2, 340)),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, [size]);

  // sideways scrolling (a trackpad, or shift + wheel) turns the line; an
  // up-and-down wheel is left to scroll the page
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const dx = e.shiftKey ? e.deltaY : e.deltaX;
      if (Math.abs(dx) < Math.abs(e.deltaY) && !e.shiftKey) return;
      e.preventDefault();
      wheel.current += dx;
      if (Math.abs(wheel.current) > 50) {
        const step = Math.sign(wheel.current);
        wheel.current = 0;
        setAt((a) => Math.max(0, Math.min(last, a + step)));
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [last]);

  const open = (i: number) =>
    setOpened(
      i === current
        ? undefined
        : `Would open ${kind === "book" ? `/read/${items[i].id}` : `/eras/${items[i].id}`}`,
    );
  const choose = (i: number) => {
    if (tap === "open" || i === at) open(i);
    else go(i);
  };

  const what = kind === "book" ? "books" : "eras";
  const height = size + (compact ? 8 : 34);

  return (
    <div>
      <div className="flex items-center gap-1">
        <Arrow
          side="before"
          disabled={at === 0}
          onClick={() => go(at - 1)}
          label={`Earlier ${what}`}
        />
        <div
          ref={box}
          role="listbox"
          tabIndex={0}
          aria-label={`All the ${what}, turned to ${items[at].label}`}
          aria-activedescendant={`rolo-${kind}-${items[at].id}`}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") {
              e.preventDefault();
              go(at - 1);
            }
            if (e.key === "ArrowRight") {
              e.preventDefault();
              go(at + 1);
            }
            if (e.key === "Home") {
              e.preventDefault();
              go(0);
            }
            if (e.key === "End") {
              e.preventDefault();
              go(last);
            }
            if (e.key === "Enter") open(at);
          }}
          onPointerDown={(e) => {
            drag.current = { x: e.clientX, from: at };
          }}
          onPointerMove={(e) => {
            if (!drag.current || e.buttons === 0) return;
            const steps = Math.round((drag.current.x - e.clientX) / 44);
            go(drag.current.from + steps);
          }}
          onPointerUp={() => (drag.current = null)}
          className="relative min-w-0 flex-1 touch-pan-y overflow-hidden rounded-md select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          style={{
            height,
            maskImage:
              "linear-gradient(to right, transparent, black 18%, black 82%, transparent)",
          }}
        >
          {/* the gilt line the medallions hang on */}
          <span
            aria-hidden
            className="absolute inset-x-0 h-px bg-gilt"
            style={{ top: size / 2 + 4 }}
          />
          {items.map((it, i) => {
            const d = i - at;
            const n = Math.min(Math.abs(d), SIDE + 1);
            const hidden = Math.abs(d) > SIDE;
            const x = Math.sign(d) * X[n] * half;
            return (
              <button
                key={it.id}
                id={`rolo-${kind}-${it.id}`}
                type="button"
                role="option"
                aria-selected={i === at}
                aria-current={i === current ? "page" : undefined}
                tabIndex={-1}
                title={it.label}
                aria-hidden={hidden}
                onClick={() => choose(i)}
                className="absolute top-1 left-1/2 transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none"
                style={{
                  width: size,
                  marginLeft: -size / 2,
                  transform: `translateX(${x}px) scale(${SCALE[n]})`,
                  transformOrigin: "50% 50%",
                  opacity: hidden ? 0 : FADE[n],
                  zIndex: 10 - n,
                  pointerEvents: hidden ? "none" : undefined,
                }}
              >
                <span
                  className={cn(
                    "block rounded-full",
                    i === current &&
                      "ring-2 ring-gilt ring-offset-2 ring-offset-surface-raised",
                  )}
                  style={{ width: size, height: size }}
                >
                  {render(i)}
                </span>
              </button>
            );
          })}
          {!compact &&
            [-1, 0, 1].map((d) => {
              const it = items[at + d];
              if (!it) return null;
              return (
                <span
                  key={it.id}
                  aria-hidden={d !== 0}
                  className={cn(
                    "absolute bottom-0 left-1/2 w-28 -translate-x-1/2 truncate text-center font-sans text-xs",
                    d === 0 ? "text-ink" : "text-ink-muted",
                  )}
                  style={{ marginLeft: d * X[1] * half }}
                >
                  {it.label}
                </span>
              );
            })}
        </div>
        <Arrow
          side="after"
          disabled={at === last}
          onClick={() => go(at + 1)}
          label={`Later ${what}`}
        />
      </div>
      <p className="mt-2 flex min-h-5 flex-wrap items-center justify-center gap-x-3 font-ui text-xs text-ink-muted">
        {compact && <span className="text-ink">{items[at].label}</span>}
        <span>
          {at + 1} of {items.length}
        </span>
        {at !== current && (
          <button
            type="button"
            onClick={() => (go(current), setOpened(undefined))}
            className="underline underline-offset-4 hover:text-ink"
          >
            Back to {items[current].label}
          </button>
        )}
        {opened && <span className="text-gilt">{opened}</span>}
      </p>
    </div>
  );
}

function Arrow({
  side,
  disabled,
  onClick,
  label,
}: {
  side: "before" | "after";
  disabled: boolean;
  onClick: () => void;
  label: string;
}) {
  const Icon = side === "before" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-11 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-surface-sunken hover:text-ink disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-focus"
    >
      <Icon className="size-5" aria-hidden />
    </button>
  );
}
