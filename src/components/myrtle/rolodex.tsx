"use client";

import { LayoutGrid, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { createPortal } from "react-dom";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/cn";
import { PANEL_FLOATING } from "@/lib/ui";

/** One book or era on the line. */
export type RoloItem = {
  id: string;
  label: string;
  /** Where tapping it goes. */
  href: string;
  /** The shelf a book sits on (Law, History…); eras have none. */
  group?: string;
  src?: string;
  focus?: [number, number];
  /** For an era: the book whose painting it borrows. */
  from?: string;
  /** For an era: the books set in it, "Exod to Deut · 4 books". */
  books?: string;
  /** For an era: its rough span, "~1500 to 1200 BC". */
  years?: string;
};

/**
 * Rob, 2026-12-11: "it needs to fit in the spot it already sits in, meaning
 * it looks the same but is scrollable", the line fading with the
 * medallions; then one line for both page kinds, and a picker for the far
 * jumps. So: today's book line exactly (middle, one named neighbour each
 * side), plus two smaller, fainter medallions further out. Each stretch of
 * line runs only between two medallions and wears the fainter one's fade.
 */
const FAR = [
  { scale: 0.72, fade: 0.5 },
  { scale: 0.5, fade: 0.22 },
];
const MID = 52;
const NEAR = 34;

/**
 * The book and era pages' line (approved by Rob, 2026-12-12, from
 * /design/rolodex): this one in the middle, its neighbours named, two
 * fainter ones further out. Swipe, drag, scroll sideways or use the arrow
 * keys to turn it; a side medallion opens its page; the middle opens a
 * picker of every book or era.
 */
export function Rolodex({
  items,
  current,
  kind,
  className,
}: {
  items: RoloItem[];
  current: number;
  kind: "book" | "era";
  className?: string;
}) {
  const [at, setAt] = useState(current);
  const [dir, setDir] = useState<"left" | "right">();
  const [picker, setPicker] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const mid = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<{
    left: number;
    top?: number;
    bottom?: number;
    width: number;
    maxHeight: number;
  }>();
  const wheel = useRef(0);
  const drag = useRef<{ x: number; moved: boolean } | null>(null);
  const last = items.length - 1;
  const word = kind === "book" ? "book" : "era";

  const go = (to: number) => {
    const next = Math.max(0, Math.min(last, to));
    if (next === at) return;
    setDir(next > at ? "right" : "left");
    setAt(next);
  };
  const goRef = useRef(go);
  useEffect(() => {
    goRef.current = go;
  });

  // Only a sideways scroll (or shift + wheel) turns the line; an up-down
  // scroll is left to the page.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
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
  }, []);

  // The picker closes on Escape or a tap anywhere else.
  useEffect(() => {
    if (!picker) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPicker(false);
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!wrap.current?.contains(t) && !panel.current?.contains(t))
        setPicker(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [picker]);

  // The picker sits in a portal on the page's top layer (Rob, 2026-12-12:
  // "needs to be portaled and edge aware"): centred under the middle
  // medallion but kept 8px inside the window, opening above when there is
  // more room there, and never taller than the room it has.
  useLayoutEffect(() => {
    if (!picker) return;
    const want = kind === "book" ? 576 : 704;
    const fit = () => {
      const r = mid.current?.getBoundingClientRect();
      if (!r) return;
      const vw = document.documentElement.clientWidth;
      const vh = window.innerHeight;
      const gap = 12;
      const edge = 8;
      const width = Math.min(want, vw - edge * 2);
      const centre = r.left + r.width / 2;
      const left = Math.min(
        Math.max(centre - width / 2, edge),
        vw - width - edge,
      );
      const below = vh - r.bottom - gap - edge;
      const above = r.top - gap - edge;
      const down = below >= 320 || below >= above;
      setPlace(
        down
          ? {
              left,
              width,
              top: r.bottom + gap,
              maxHeight: Math.min(416, below),
            }
          : {
              left,
              width,
              bottom: vh - r.top + gap,
              maxHeight: Math.min(416, above),
            },
      );
    };
    fit();
    window.addEventListener("scroll", fit, { capture: true, passive: true });
    window.addEventListener("resize", fit);
    return () => {
      window.removeEventListener("scroll", fit, { capture: true });
      window.removeEventListener("resize", fit);
    };
  }, [picker, kind]);

  // A tap at the end of a drag only turns the line; it opens nothing.
  const open = (e: MouseEvent) => {
    if (drag.current?.moved) e.preventDefault();
    else setPicker(false);
  };

  const seg = (d: 1 | -1, key: string, cls: string, fade = 1) => (
    <span
      key={key}
      aria-hidden
      className={cn("h-px shrink-0 bg-gilt", cls)}
      style={{ opacity: fade }}
    />
  );

  const side = (d: 1 | -1) => {
    const near = items[at + d];
    if (!near) return null;
    const parts: ReactNode[] = [seg(d, "in", "w-4 sm:w-8")];
    parts.push(
      <Link
        key={near.id}
        href={near.href}
        draggable={false}
        onClick={open}
        aria-label={`${d < 0 ? "Before" : "After"}: ${near.label}`}
        className={cn(
          "group flex shrink-0 items-center gap-2 rounded-full p-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
          d < 0 && "flex-row-reverse",
        )}
      >
        <span className="shrink-0 rounded-full transition-transform group-hover:scale-110 group-hover:shadow-lift motion-safe:duration-200">
          <Pic item={near} px={NEAR} />
        </span>
        <span className="max-w-[9rem] truncate font-sans text-xs whitespace-nowrap text-ink-muted group-hover:text-ink group-hover:underline">
          {near.label}
        </span>
      </Link>,
    );
    FAR.forEach((f, k) => {
      const i = at + d * (k + 2);
      if (!items[i]) return;
      parts.push(seg(d, `s${k}`, "w-2 sm:w-4", f.fade));
      parts.push(
        <Link
          key={items[i].id}
          href={items[i].href}
          draggable={false}
          tabIndex={-1}
          onClick={open}
          className="shrink-0 rounded-full"
          style={{ opacity: f.fade }}
          aria-label={items[i].label}
          title={items[i].label}
        >
          <Pic item={items[i]} px={Math.round(NEAR * f.scale)} />
        </Link>,
      );
    });
    return parts;
  };

  const groups = items.reduce<{ name?: string; list: number[] }[]>(
    (acc, it, i) => {
      const g = acc[acc.length - 1];
      if (g && g.name === it.group) g.list.push(i);
      else acc.push({ name: it.group, list: [i] });
      return acc;
    },
    [],
  );

  return (
    <div ref={wrap} className={cn("relative", className)}>
      <div
        ref={box}
        data-at={at}
        role="group"
        aria-label={`Every ${word}, turned to ${items[at].label}. Use the arrow keys to turn.`}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          const k = e.key;
          if (
            k === "ArrowLeft" ||
            k === "ArrowRight" ||
            k === "Home" ||
            k === "End"
          ) {
            e.preventDefault();
            go(
              k === "ArrowLeft"
                ? at - 1
                : k === "ArrowRight"
                  ? at + 1
                  : k === "Home"
                    ? 0
                    : last,
            );
          }
        }}
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, moved: false };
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
        className="grid touch-pan-y grid-cols-[1fr_auto_1fr] items-center rounded-full select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
      >
        <span
          key={`l${at}`}
          className={cn(
            "flex min-w-0 flex-row-reverse items-center overflow-hidden py-1",
            dir && `rolo-from-${dir}`,
          )}
        >
          {side(-1)}
        </span>
        <button
          ref={mid}
          type="button"
          onClick={() => !drag.current?.moved && setPicker((p) => !p)}
          aria-expanded={picker}
          aria-label={`${items[at].label}. Show every ${word}`}
          className="group relative rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <span
            key={`m${at}`}
            className={cn("block", dir && `rolo-from-${dir}`)}
          >
            <Pic item={items[at]} px={MID} />
          </span>
          {/* a small badge says the middle opens the full list */}
          <span
            aria-hidden
            className={cn(
              "absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full border border-gilt bg-surface-raised text-ink-muted shadow-raised transition-colors group-hover:text-ink",
              picker && "bg-ink text-on-ink group-hover:text-on-ink",
            )}
          >
            <LayoutGrid className="size-3" />
          </span>
        </button>
        <span
          key={`r${at}`}
          className={cn(
            "flex min-w-0 items-center overflow-hidden py-1",
            dir && `rolo-from-${dir}`,
          )}
        >
          {side(1)}
        </span>
      </div>

      {!picker && at !== current && (
        // its own frosted chip, so it reads on a page or on a dark era cover
        <p className="absolute inset-x-0 top-full mt-1.5 text-center font-sans text-[11px] text-ink-muted">
          <span className="inline-block rounded-full bg-surface-raised/90 px-2.5 py-0.5 shadow-raised backdrop-blur-sm">
            {at !== current && (
              // once turned, the middle is no longer the page's own book, so
              // it says which one it is (Rob, 2026-12-12)
              <span className="font-medium text-ink">{items[at].label} · </span>
            )}
            {at !== current && (
              <button
                type="button"
                onClick={() => go(current)}
                className="underline underline-offset-2 hover:text-ink"
              >
                Back to {items[current].label}
              </button>
            )}
          </span>
        </p>
      )}

      {picker &&
        place &&
        createPortal(
          <div
            ref={panel}
            role="dialog"
            aria-label={`Every ${word}`}
            className={cn(
              PANEL_FLOATING,
              "rolo-open fixed z-50 overflow-y-auto overscroll-contain p-4 text-left",
            )}
            style={place}
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="type-ui-label">
                {kind === "book" ? "Every book" : "Every era"}
              </span>
              <button
                type="button"
                onClick={() => setPicker(false)}
                aria-label="Close"
                className="grid size-8 place-items-center rounded-full text-ink-muted hover:bg-surface-sunken hover:text-ink"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
            {groups.map((g) => (
              <div key={g.name ?? "all"} className="mb-3 last:mb-0">
                {g.name && (
                  <p className="mb-1 font-sans text-[11px] tracking-wide text-ink-muted uppercase">
                    {g.name}
                  </p>
                )}
                <ul
                  className={cn(
                    "grid gap-x-2 gap-y-0.5 sm:grid-cols-3",
                    kind === "book" ? "grid-cols-2" : "grid-cols-1",
                  )}
                >
                  {g.list.map((i) => (
                    <li key={items[i].id}>
                      <Link
                        href={items[i].href}
                        onClick={() => setPicker(false)}
                        aria-current={i === current ? "page" : undefined}
                        className={cn(
                          "flex w-full items-center gap-2 p-1 pr-3 text-left font-sans text-xs hover:bg-surface-sunken",
                          kind === "book" ? "rounded-full" : "rounded-2xl",
                          i === current
                            ? "bg-surface-sunken font-medium text-ink"
                            : "text-ink-muted hover:text-ink",
                        )}
                      >
                        <Pic item={items[i]} px={kind === "book" ? 24 : 30} />
                        {items[i].books || items[i].years ? (
                          <span className="min-w-0 py-0.5">
                            <span className="block truncate font-semibold">
                              {items[i].label}
                            </span>
                            {items[i].books && (
                              <span className="block text-[11px] leading-snug whitespace-nowrap text-ink-muted">
                                {items[i].books}
                              </span>
                            )}
                            {items[i].years && (
                              <span className="block text-[11px] leading-snug whitespace-nowrap text-ink-muted/70 tabular-nums">
                                {items[i].years}
                              </span>
                            )}
                          </span>
                        ) : (
                          <span className="truncate">{items[i].label}</span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>,
          document.body,
        )}
    </div>
  );
}

/** Today's book thumb: a gilt-ringed round painting, or the first letter. */
function Pic({ item, px }: { item: RoloItem; px: number }) {
  const [fx, fy] = item.focus ?? [0.5, 0.4];
  return (
    <span
      className="relative grid shrink-0 place-items-center overflow-hidden rounded-full border-2 border-gilt bg-surface-sunken font-read text-ink-muted"
      style={{ width: px, height: px }}
    >
      {item.src ? (
        <Image
          src={item.src}
          alt=""
          fill
          sizes={`${px * 2}px`}
          className="rounded-full object-cover p-[2px]"
          style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }}
        />
      ) : (
        item.label[0]
      )}
    </span>
  );
}
