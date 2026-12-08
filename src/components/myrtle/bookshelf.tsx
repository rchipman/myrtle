"use client";
/**
 * The Read shelf: all 66 books as spines in Bible order, grouped by genre,
 * on one shelf that scrolls sideways. A book Myrtle has written is a link:
 * taking it slides the spine up off the shelf, then the book opens full
 * screen in focus mode (/read/[book]/open), where the reader picks the key
 * ideas or the Bible text. Books without key ideas yet stand quieter on the
 * shelf and open straight into the Bible text, so the whole Bible is here.
 *
 * Coming back from a book (/read#mark) brings its spine into view.
 * Pointing at a spine (or tabbing to it) shows a card of quick facts: its
 * chapters, the people and themes its ideas turn on, and how far the reader
 * has got (Rob, 2026-12-07).
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import type { ShelfBook, ShelfGroup } from "@/lib/content/shelf";
import { useProgress } from "@/lib/progress/hooks";
import { bookSide } from "@/lib/progress/model";
import { chaptersRead } from "@/lib/progress/rules";
import { bibleHref } from "@/lib/bible/bible-href";
import { BOOKS } from "@/lib/bible/books";
import { cn } from "@/lib/cn";

const TONES = ["spine-tone-0", "spine-tone-1", "spine-tone-2"];

/**
 * Each spine's sketched binding (Rob, 2026-12-07): dark leather for a written
 * book, pale linen for the rest, three of each in /art/covers/sketch/spines/
 * (Gemini Flash, AI-assisted sketches). A book always gets the same one, and
 * neighbours differ; globals.css draws it, mirrored on every other book.
 */
const SKETCH_ORDER = [0, 2, 1, 2, 0, 1];
/** Each binding's plain stretch between its bands, as shares of its height. */
const PLAIN: Record<string, [number, number]> = {
  "dark-1": [0.35, 0.8],
  "dark-2": [0.29, 0.65],
  "dark-3": [0.24, 0.75],
  "pale-1": [0.35, 0.66],
  "pale-2": [0.29, 0.73],
  "pale-3": [0.19, 0.8],
};
/** About how long a title runs at the spine's type size, in rem per letter. */
const REM_PER_CHAR = 0.4;
function spineSketch(
  osis: string,
  name: string,
  height: number,
  written: boolean,
) {
  const i = BOOKS.findIndex((x) => x.osis === osis);
  const art = `${written ? "dark" : "pale"}-${SKETCH_ORDER[i % 6] + 1}`;
  const [from, to] = PLAIN[art];
  return {
    sketch: `${art}${i % 2 ? "-flip" : ""}`,
    /** A name longer than the plain stretch sits on a label over the bands. */
    plate: name.length * REM_PER_CHAR > (to - from) * height + 0.4,
    style: { "--plain-from": from, "--plain-to": to } as CSSProperties,
  };
}
/** How long the spine takes to slide up before the book opens (globals.css). */
const PULL_MS = 340;
/** How long the facts card waits after the pointer leaves the spine. */
const HIDE_AFTER = 150;

export function Bookshelf({ groups }: { groups: ShelfGroup[] }) {
  const router = useRouter();
  const [pulled, setPulled] = useState<string | null>(null);
  const shelf = useRef<HTMLDivElement>(null);
  const spines = useRef(new Map<string, HTMLAnchorElement>());
  const [edges, setEdges] = useState({ start: true, end: false });
  const [tip, setTip] = useState<{
    book: ShelfBook;
    anchor: HTMLElement;
  } | null>(null);
  const hideTimer = useRef<number | undefined>(undefined);
  const showTip =
    (book: ShelfBook) => (e: { currentTarget: Element; type: string }) => {
      const el = e.currentTarget as HTMLElement;
      // a pointer that can hover, or keyboard focus; never a tap
      if (e.type === "pointerenter" && !matchMedia("(hover: hover)").matches)
        return;
      if (e.type === "focus" && !el.matches(":focus-visible")) return;
      window.clearTimeout(hideTimer.current);
      setTip({ book, anchor: el });
    };
  const closeTip = useCallback(() => {
    window.clearTimeout(hideTimer.current);
    setTip(null);
  }, []);
  const keepTip = useCallback(() => window.clearTimeout(hideTimer.current), []);
  // After a pause, so the pointer can cross the gap onto the card and use
  // its links; unless it is back on the spine or on the card.
  const hideTip = useCallback(() => {
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => {
      if (document.querySelector(".spine:hover, #spine-facts:hover")) return;
      setTip(null);
    }, HIDE_AFTER);
  }, []);
  const tipProps = (book: ShelfBook) => ({
    onPointerEnter: showTip(book),
    onFocus: showTip(book),
    onPointerLeave: hideTip,
    onBlur: (e: React.FocusEvent) => {
      if (!document.getElementById("spine-facts")?.contains(e.relatedTarget))
        hideTip();
    },
    "aria-describedby":
      tip?.book.osis === book.osis ? "spine-facts" : undefined,
  });

  // Next keeps this page alive (hidden) while a book is open, so its state
  // survives the trip. Put the pulled spine back when the shelf is hidden,
  // or it stays raised and blocks taking another book.
  useEffect(() => () => setPulled(null), []);

  // Back from a book: bring its spine into view and give it focus.
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    const spine = spines.current.get(id);
    if (!spine) return;
    spine.scrollIntoView({ inline: "center", block: "nearest" });
    spine.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const el = shelf.current;
    if (!el) return;
    const update = () => {
      setTip(null);
      setEdges({
        start: el.scrollLeft <= 4,
        end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
      });
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  function take(e: React.MouseEvent, id: string, href: string) {
    // New tab, new window and the like: let the browser have it.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)
      return;
    e.preventDefault();
    if (pulled) return;
    history.replaceState(history.state, "", `#${id}`);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      router.push(href);
      return;
    }
    setPulled(id);
    setTip(null);
    window.setTimeout(() => router.push(href), PULL_MS);
  }

  const scrollBy = (dir: 1 | -1) =>
    shelf.current?.scrollBy({
      left: dir * shelf.current.clientWidth * 0.8,
      behavior: "smooth",
    });

  let tone = 0;

  return (
    <div>
      <div className="relative">
        <div
          ref={shelf}
          className="bookshelf -mx-6 overflow-x-auto px-6 pt-8 sm:mx-0 sm:px-0"
          role="group"
          aria-label="The books of the Bible"
        >
          <div className="flex w-max items-end gap-(--space-5)">
            {groups.map((g) => (
              <section
                key={g.genre}
                aria-labelledby={`shelf-${g.genre}`}
                className="flex flex-col"
              >
                <ul className="flex items-end gap-0.5 border-b-[6px] border-rule-strong px-1">
                  {g.books.map((b) => {
                    const art = spineSketch(
                      b.osis,
                      b.name,
                      b.size.height,
                      !!b.id,
                    );
                    const style = {
                      height: `${b.size.height}rem`,
                      width: `${b.size.width}rem`,
                      ...art.style,
                    };
                    const id = b.id;
                    if (!id)
                      return (
                        <li key={b.osis}>
                          <Link
                            href={bibleHref(b.osis, 1)}
                            style={style}
                            {...tipProps(b)}
                            data-sketch={art.sketch}
                            data-plate={art.plate || undefined}
                            className="spine spine-unwritten"
                          >
                            <span className="spine-title">
                              <span>{b.name}</span>
                            </span>
                            <span className="sr-only">
                              : no key ideas yet, read the Bible text
                            </span>
                          </Link>
                        </li>
                      );
                    const href = `/read/${id}/open`;
                    return (
                      <li key={b.osis}>
                        <Link
                          href={href}
                          ref={(el) => {
                            if (el) spines.current.set(id, el);
                            else spines.current.delete(id);
                          }}
                          style={style}
                          data-sketch={art.sketch}
                          data-plate={art.plate || undefined}
                          onClick={(e) => take(e, id, href)}
                          {...tipProps(b)}
                          className={cn(
                            "spine spine-written",
                            TONES[tone++ % TONES.length],
                            pulled === id && "is-out",
                          )}
                        >
                          <span className="spine-title">
                            <span>{b.name}</span>
                          </span>
                          <span aria-hidden className="spine-mark" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
                <h2
                  id={`shelf-${g.genre}`}
                  className="mt-2 px-1 type-ui-overline text-ink-muted"
                >
                  {g.label}
                </h2>
              </section>
            ))}
          </div>
        </div>
        <div className="pointer-events-none absolute inset-y-0 -right-2 hidden items-center sm:flex">
          {!edges.end && (
            <button
              type="button"
              onClick={() => scrollBy(1)}
              className="shelf-arrow pointer-events-auto"
            >
              <ChevronRight aria-hidden className="size-5" />
              <span className="sr-only">Scroll the shelf right</span>
            </button>
          )}
        </div>
        <div className="pointer-events-none absolute inset-y-0 -left-2 hidden items-center sm:flex">
          {!edges.start && (
            <button
              type="button"
              onClick={() => scrollBy(-1)}
              className="shelf-arrow pointer-events-auto"
            >
              <ChevronLeft aria-hidden className="size-5" />
              <span className="sr-only">Scroll the shelf left</span>
            </button>
          )}
        </div>
      </div>
      {tip && !pulled && (
        <SpineFacts
          {...tip}
          onClose={closeTip}
          onEnter={keepTip}
          onLeave={hideTip}
        />
      )}
      <p className="mt-(--space-5) type-ui-body text-ink-muted">
        The darker books have key ideas as well as the Bible text. The lighter
        ones open straight into the text.
      </p>
    </div>
  );
}

/** Gap between the spine and its card, and the least space kept from the screen's edge. */
const GAP = 10;
const EDGE = 8;

/**
 * The quick facts card over a spine. Portaled to <body>, so the shelf's
 * scroller cannot clip it, and placed before paint: centred above the spine,
 * below it when there is no room above, never past the screen's edges
 * (as chip-hover-card.tsx). Escape closes it; scrolling closes it too.
 */
function SpineFacts({
  book: b,
  anchor,
  onClose,
  onEnter,
  onLeave,
}: {
  book: ShelfBook;
  anchor: HTMLElement;
  onClose: () => void;
  onEnter: () => void;
  onLeave: () => void;
}) {
  const card = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<{ left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    const el = card.current;
    if (!el) return;
    const r = anchor.getBoundingClientRect();
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const above = r.top - GAP - h;
    let top = above >= EDGE ? above : r.bottom + GAP;
    top = Math.min(Math.max(top, EDGE), Math.max(EDGE, vh - EDGE - h));
    const left = Math.min(
      Math.max(r.left + r.width / 2 - w / 2, EDGE),
      Math.max(EDGE, vw - EDGE - w),
    );
    setAt({ left, top });
  }, [anchor, b]);
  // Native listeners: React works enter and leave out over its own tree,
  // which a portal does not match (chip-hover-card.tsx).
  useEffect(() => {
    const el = card.current;
    if (!el) return;
    el.addEventListener("pointerenter", onEnter);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [onEnter, onLeave]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", key);
    window.addEventListener("scroll", onClose, {
      capture: true,
      passive: true,
    });
    window.addEventListener("resize", onClose);
    return () => {
      document.removeEventListener("keydown", key);
      window.removeEventListener("scroll", onClose, { capture: true });
      window.removeEventListener("resize", onClose);
    };
  }, [onClose]);
  const progress = useProgress();
  const done = (progress && chaptersRead(progress).get(b.slug)) || new Set();
  const read = new Set(
    progress ? bookSide(progress).reads.map((r) => r.idea) : [],
  );
  const chapters = done.size;
  const cards = b.ideas.filter((i) => read.has(i.id)).length;
  // Where to pick up, straight past the book's opening page: the first
  // chapter (and card) not yet read after the furthest one read, else the
  // first not yet read anywhere.
  const chapterList = Array.from({ length: b.chapters }, (_, i) => i + 1);
  const nextChapter = pickUp(chapterList, (c) => done.has(c));
  const nextIdea = pickUp(b.ideas, (i) => read.has(i.id));
  return createPortal(
    <div
      ref={card}
      id="spine-facts"
      className="spine-facts fixed z-50 w-[min(18.75rem,calc(100vw-1rem))] rounded-lg border border-rule bg-surface-raised px-4 py-3 font-ui text-sm text-ink shadow-raised"
      style={
        at
          ? { left: at.left, top: at.top }
          : { left: 0, top: 0, visibility: "hidden" }
      }
    >
      <p className="flex items-baseline justify-between gap-3">
        <span className="font-reading text-lg">{b.name}</span>
        <span className="text-ink-muted tabular-nums">
          {b.chapters} {b.chapters === 1 ? "chapter" : "chapters"}
        </span>
      </p>
      {b.people.length > 0 && (
        <p className="mt-1.5">
          <span className="text-ink-muted">People: </span>
          {b.people.join(", ")}
        </p>
      )}
      {b.themes.length > 0 && (
        <p className="mt-1">
          <span className="text-ink-muted">Themes: </span>
          {b.themes.join(", ")}
        </p>
      )}
      {!b.id && (
        <p className="mt-1.5 text-ink-muted">
          No key ideas yet. Opens straight into the Bible text.
        </p>
      )}
      <div className="mt-2.5 space-y-1.5 border-t border-rule pt-2.5">
        <Meter label="Chapters read" n={chapters} of={b.chapters} />
        {b.ideas.length > 0 && (
          <Meter label="Cards read" n={cards} of={b.ideas.length} />
        )}
      </div>
      {(nextChapter || nextIdea) && (
        <div className="mt-2.5 space-y-1 border-t border-rule pt-2">
          {nextIdea && b.id && (
            <Jump href={`/read/${b.id}/open/${nextIdea.id}`}>
              {cards ? "Next card" : "First card"}: {nextIdea.title}
            </Jump>
          )}
          {nextChapter && (
            <Jump href={bibleHref(b.osis, nextChapter)}>
              {chapters ? "Next chapter" : "Start reading"}: {b.name}{" "}
              {nextChapter}
            </Jump>
          )}
        </div>
      )}
    </div>,
    document.body,
  );
}

function Meter({ label, n, of }: { label: string; n: number; of: number }) {
  return (
    <div>
      <p className="flex justify-between text-ink-muted">
        {label}
        <span className="text-ink tabular-nums">
          {n} of {of}
        </span>
      </p>
      <span
        aria-hidden
        className="mt-1 block h-1 rounded-full bg-surface-sunken"
      >
        <span
          className="block h-full rounded-full bg-ink"
          style={{ width: `${of ? Math.round((n / of) * 100) : 0}%` }}
        />
      </span>
    </div>
  );
}

function pickUp<T>(
  list: readonly T[],
  isRead: (x: T) => boolean,
): T | undefined {
  const last = list.findLastIndex(isRead);
  return (
    list.slice(last + 1).find((x) => !isRead(x)) ?? list.find((x) => !isRead(x))
  );
}

function Jump({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="-mx-2 flex min-h-9 items-center gap-2 rounded-md px-2 text-ink hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-focus"
    >
      <span className="min-w-0 flex-1 truncate">{children}</span>
      <ArrowRight aria-hidden className="size-4 shrink-0 text-ink-muted" />
    </Link>
  );
}
