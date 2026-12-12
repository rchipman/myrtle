"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { EraArt } from "@/components/atlas/atlas-timeline";
import { cn } from "@/lib/cn";
import type { EraId } from "@/lib/story";

export type RoloBook = { id: string; title: string; src?: string };
type RoloEra = { id: EraId; label: string };

/**
 * Rob, 2026-12-11: "it needs to fit in the spot it already sits in, meaning
 * it looks the same but is scrollable", and the line fades with the
 * medallions so it never shows through them. So the line is today's line
 * exactly (middle, one each side, named), plus two smaller, fainter
 * medallions further out. Each stretch of line runs only between two
 * medallions and wears the fainter one's fade.
 */
const FAR = [
  { scale: 0.72, fade: 0.5 },
  { scale: 0.5, fade: 0.22 },
];

type Look = {
  kind: "book" | "era";
  /** Middle and neighbour sizes, as on the live page. */
  mid: number;
  near: number;
  /** The gilt stretch between the middle and a neighbour. */
  inner: string;
  /** The fading tail past the last medallion (eras have one today). */
  tail?: string;
  sides: string;
  art: (i: number, px: number, on: boolean) => ReactNode;
};

export function RolodexMock({
  books,
  eras,
}: {
  books: RoloBook[];
  eras: RoloEra[];
}) {
  const [tap, setTap] = useState<"turn" | "open">("turn");
  const bookItems = books.map((b) => ({ id: b.id, label: b.title }));
  const eraItems = eras.map((e) => ({ id: e.id, label: e.label }));
  const bookLook: Look = {
    kind: "book",
    mid: 52,
    near: 34,
    inner: "w-4 sm:w-8",
    sides: "grid-cols-[1fr_auto_1fr]",
    art: (i, px) => <BookThumb book={books[i]} px={px} />,
  };
  const eraLook: Look = {
    kind: "era",
    mid: 60,
    near: 36,
    inner: "w-5 sm:w-8",
    tail: "w-8 sm:w-14",
    sides: "grid-cols-[1fr_auto_1fr] sm:grid-cols-[13rem_auto_13rem]",
    art: (i, px, on) => <EraArt era={eras[i].id} on={on} px={px} />,
  };
  const exodus = Math.max(
    0,
    books.findIndex((b) => b.id === "exodus"),
  );
  const exile = Math.max(
    0,
    eras.findIndex((e) => e.id === "exile"),
  );

  return (
    <div className="mt-8 space-y-12">
      <style>{KEYFRAMES}</style>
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
        note="Under the framed painting, the same width it has today. Top: today. Bottom: the Rolodex."
      >
        <div className="mx-auto max-w-[30rem] space-y-10">
          <Line items={bookItems} current={exodus} look={bookLook} depth={1} />
          <Line
            items={bookItems}
            current={exodus}
            look={bookLook}
            depth={3}
            tap={tap}
          />
        </div>
      </Panel>

      <Panel
        title="Book page: Genesis, the first book"
        note="At either end the line simply stops, as it does today."
      >
        <div className="mx-auto max-w-[30rem]">
          <Line
            items={bookItems}
            current={0}
            look={bookLook}
            depth={3}
            tap={tap}
          />
        </div>
      </Panel>

      <Panel
        title="Era front door: Exile"
        note="In the frosted pill on the cover. Top: today. Bottom: the Rolodex."
      >
        <div className="space-y-10 rounded-md bg-linear-to-br from-ink/85 to-gilt/70 p-8">
          {[1, 3].map((depth) => (
            <div
              key={depth}
              className="mx-auto w-fit rounded-full bg-surface-raised/85 px-(--space-2) py-1.5 shadow-raised backdrop-blur-sm"
            >
              <Line
                items={eraItems}
                current={exile}
                look={eraLook}
                depth={depth}
                tap={depth > 1 ? tap : undefined}
              />
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

const KEYFRAMES = `
@keyframes rolo-from-right { from { transform: translateX(14px); opacity: .5 } }
@keyframes rolo-from-left { from { transform: translateX(-14px); opacity: .5 } }
@media (prefers-reduced-motion: no-preference) {
  .rolo-from-right { animation: rolo-from-right 180ms ease-out }
  .rolo-from-left { animation: rolo-from-left 180ms ease-out }
}`;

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
      <div className="rounded-md border border-rule bg-surface-raised p-6 shadow-raised">
        {children}
      </div>
    </section>
  );
}

function BookThumb({ book, px }: { book: RoloBook; px: number }) {
  return (
    <span
      className="relative grid shrink-0 place-items-center overflow-hidden rounded-full border-2 border-gilt bg-surface-sunken font-read text-ink-muted"
      style={{ width: px, height: px }}
    >
      {book.src ? (
        <Image
          src={book.src}
          alt=""
          fill
          sizes={`${px}px`}
          className="rounded-full object-cover p-[2px]"
        />
      ) : (
        book.title[0]
      )}
    </span>
  );
}

/**
 * Today's line when depth is 1; with depth 3 it turns through every item.
 * The middle and its neighbours sit where they do today; the far
 * medallions are clipped at the edge when there is no room.
 */
function Line({
  items,
  current,
  look,
  depth,
  tap,
}: {
  items: { id: string; label: string }[];
  current: number;
  look: Look;
  depth: number;
  tap?: "turn" | "open";
}) {
  const [at, setAt] = useState(current);
  const [dir, setDir] = useState<"left" | "right">();
  const [opened, setOpened] = useState<string>();
  const box = useRef<HTMLDivElement>(null);
  const wheel = useRef(0);
  const drag = useRef<{ x: number; moved: boolean } | null>(null);
  const live = depth > 1;
  const last = items.length - 1;

  const go = (to: number) => {
    const next = Math.max(0, Math.min(last, to));
    if (next === at) return;
    setDir(next > at ? "right" : "left");
    setAt(next);
    setOpened(undefined);
  };
  const goRef = useRef(go);
  useEffect(() => {
    goRef.current = go;
  });

  // Only a sideways scroll (or shift + wheel) turns the line; an up-down
  // scroll is left to the page.
  useEffect(() => {
    const el = box.current;
    if (!el || !live) return;
    const onWheel = (e: WheelEvent) => {
      const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0;
      const d = dx || (e.shiftKey ? e.deltaY : 0);
      if (!d) return;
      e.preventDefault();
      wheel.current += d;
      if (Math.abs(wheel.current) > 40) {
        goRef.current(Number(el.dataset.at ?? 0) + Math.sign(wheel.current));
        wheel.current = 0;
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [live]);

  const pick = (i: number) => {
    if (drag.current?.moved) return;
    if (i === at) {
      if (live) setOpened(items[i].label);
      return;
    }
    if (!live || tap === "open") setOpened(items[i].label);
    else go(i);
  };

  const seg = (d: 1 | -1, key: string, cls: string, fade = 1, grad = false) => (
    <span
      key={key}
      aria-hidden
      className={cn(
        "h-px shrink-0",
        grad
          ? d < 0
            ? "bg-linear-to-r from-transparent to-gilt"
            : "bg-linear-to-l from-transparent to-gilt"
          : "bg-gilt",
        cls,
      )}
      style={{ opacity: fade }}
    />
  );

  const side = (d: 1 | -1) => {
    const near = items[at + d];
    if (!near) return null;
    const parts: ReactNode[] = [seg(d, "in", look.inner)];
    parts.push(
      <button
        key={near.id}
        type="button"
        tabIndex={-1}
        onClick={() => pick(at + d)}
        className={cn(
          "group flex shrink-0 items-center gap-2 rounded-full p-1",
          d < 0 && "flex-row-reverse",
        )}
      >
        <span className="shrink-0 transition-transform group-hover:scale-110 motion-safe:duration-200">
          {look.art(at + d, look.near, false)}
        </span>
        <span
          className={cn(
            "max-w-[9rem] truncate font-sans text-xs whitespace-nowrap text-ink-muted group-hover:text-ink group-hover:underline",
            look.kind === "era" && "max-sm:hidden",
          )}
        >
          {near.label}
        </span>
      </button>,
    );
    let fade = 1;
    if (live) {
      FAR.forEach((f, k) => {
        const i = at + d * (k + 2);
        if (!items[i]) return;
        fade = f.fade;
        parts.push(seg(d, `s${k}`, "w-2 sm:w-4", f.fade));
        parts.push(
          <button
            key={items[i].id}
            type="button"
            tabIndex={-1}
            onClick={() => pick(i)}
            className="shrink-0 rounded-full"
            style={{ opacity: f.fade }}
            aria-label={items[i].label}
            title={items[i].label}
          >
            {look.art(i, Math.round(look.near * f.scale), false)}
          </button>,
        );
      });
    }
    if (look.tail) parts.push(seg(d, "tail", look.tail, fade, true));
    return parts;
  };

  return (
    <div className="relative">
      <div
        ref={box}
        data-at={at}
        role={live ? "group" : undefined}
        tabIndex={live ? 0 : undefined}
        aria-label={
          live
            ? `Every ${look.kind}, turned to ${items[at].label}. Use the arrow keys to turn.`
            : undefined
        }
        onKeyDown={(e) => {
          if (!live) return;
          const k = e.key;
          if (k === "ArrowLeft") {
            e.preventDefault();
            go(at - 1);
          } else if (k === "ArrowRight") {
            e.preventDefault();
            go(at + 1);
          } else if (k === "Home") {
            e.preventDefault();
            go(0);
          } else if (k === "End") {
            e.preventDefault();
            go(last);
          } else if (k === "Enter") setOpened(items[at].label);
        }}
        onPointerDown={(e) => {
          if (live) drag.current = { x: e.clientX, moved: false };
        }}
        onPointerMove={(e) => {
          const g = drag.current;
          if (!g) return;
          const dx = e.clientX - g.x;
          if (Math.abs(dx) > 36) {
            go(at - Math.sign(dx));
            drag.current = { x: e.clientX, moved: true };
          }
        }}
        onPointerUp={() => {
          setTimeout(() => (drag.current = null), 0);
        }}
        onPointerLeave={() => (drag.current = null)}
        className={cn(
          "grid items-center rounded-full select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus",
          live && "touch-pan-y",
          look.sides,
        )}
      >
        <span
          key={`l${at}`}
          className={cn(
            "flex min-w-0 flex-row-reverse items-center overflow-hidden",
            dir && `rolo-from-${dir}`,
          )}
        >
          {side(-1)}
        </span>
        <button
          type="button"
          tabIndex={-1}
          onClick={() => pick(at)}
          aria-current={at === current ? "page" : undefined}
          aria-label={`${look.kind === "book" ? "This book" : "This era"}: ${items[at].label}`}
          className="rounded-full"
        >
          <span
            key={`m${at}`}
            className={cn("block", dir && `rolo-from-${dir}`)}
          >
            {look.art(at, look.mid, true)}
          </span>
        </button>
        <span
          key={`r${at}`}
          className={cn(
            "flex min-w-0 items-center overflow-hidden",
            dir && `rolo-from-${dir}`,
          )}
        >
          {side(1)}
        </span>
      </div>
      {live && (at !== current || opened) && (
        <p className="absolute inset-x-0 top-full mt-1 text-center font-sans text-[11px] text-ink-muted">
          {opened ? <>Would open {opened}. </> : null}
          {at !== current && (
            <button
              type="button"
              onClick={() => go(current)}
              className="underline underline-offset-2 hover:text-ink"
            >
              Back to {items[current].label}
            </button>
          )}
        </p>
      )}
    </div>
  );
}
