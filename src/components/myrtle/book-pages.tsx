"use client";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import {
  flowSpreads,
  unflowedPages,
  useFlowLayout,
  type Flow,
} from "./book-flow";
import { FOCUS_PRIMARY, FOCUS_QUIET } from "@/lib/ui";

/**
 * The opened book's spreads, one at a time, with the bottom bar that moves
 * through them. Its main button turns the page until the last spread, which
 * holds its own ways in; past the first spread a quiet button turns
 * back. Turning forward, the new left page swings over from the fold;
 * turning back, the right page does. The page is kept in the hash (#people)
 * so a reload lands on it, and the arrow keys turn too.
 */
export function BookPages({
  pages: given,
  shelf,
  after,
  jump,
}: {
  pages: Array<{
    id: string;
    label: string;
    /** A fixed spread, or `flow`: blocks packed into as many spreads as the
     * screen needs (book-flow.tsx); the later ones are "#id-2" and on. */
    spread?: ReactNode;
    flow?: Flow;
    /** The cover: pressing anywhere on it opens the book, and the bar's
     * button says "Open the book". Not in the hash, so a reload lands on it. */
    cover?: boolean;
  }>;
  /** Previous and next book along the shelf, at the start of the bar. */
  shelf: ReactNode;
  /** Under the spread, beside the marks, on the jump's own page. */
  after?: ReactNode;
  /** The page any other can jump straight to, from the middle of the bar,
   * with its short name: "How to dive in" (Rob, 2026-12-06). */
  jump?: { id: string; label: string };
}) {
  const [at, setAt] = useState(0);
  const [turn, setTurn] = useState<"forward" | "back" | null>(null);
  // The spread being turned away from, kept on screen while its leaf turns.
  const [leaving, setLeaving] = useState<number | null>(null);
  const done = useRef<ReturnType<typeof setTimeout>>(undefined);
  const top = useRef<HTMLDivElement>(null);
  const stack = useRef<HTMLDivElement>(null);
  const flows = useMemo(
    () =>
      Object.fromEntries(
        given.flatMap((p) => (p.flow ? [[p.id, p.flow] as const] : [])),
      ),
    [given],
  );
  const { layout, measurer } = useFlowLayout(flows, stack);
  const pages = useMemo(
    () =>
      given.flatMap((p) =>
        p.flow
          ? flowSpreads(p.flow, layout?.[p.id] ?? unflowedPages(p.flow)).map(
              (f, k) => ({
                id: k ? `${p.id}-${k + 1}` : p.id,
                label: k ? f.label : p.label,
                spread: f.spread,
                cover: false,
              }),
            )
          : [p],
      ),
    [given, layout],
  );

  // Open on the spread named in the hash, and follow later hash changes.
  useEffect(() => {
    const fromHash = () => {
      const find = (h: string) => pages.findIndex((p) => `#${p.id}` === h);
      // A later page of a flow that the new size no longer has: its first.
      let i = find(location.hash);
      if (i < 0) i = find(location.hash.replace(/-\d+$/, ""));
      setAt(Math.max(0, i));
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [pages]);

  function go(i: number) {
    if (i < 0 || i >= pages.length || i === at) return;
    setTurn(i > at ? "forward" : "back");
    setLeaving(at);
    clearTimeout(done.current);
    done.current = setTimeout(() => setLeaving(null), 760);
    setAt(i);
    history.replaceState(
      history.state,
      "",
      i === 0 ? location.pathname : `#${pages[i].id}`,
    );
    window.scrollTo({ top: 0 });
    top.current?.focus({ preventScroll: true });
  }

  useEffect(() => () => clearTimeout(done.current), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
      const t = e.target as HTMLElement;
      if (
        t.closest("input, textarea, select, [contenteditable], [role=dialog]")
      )
        return;
      if (e.key === "ArrowRight") go(at + 1);
      if (e.key === "ArrowLeft") go(at - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const prev = pages[at - 1];
  const next = pages[at + 1];

  return (
    <>
      <div
        ref={top}
        tabIndex={-1}
        aria-label={`${pages[at].label}, page ${at + 1} of ${pages.length}`}
        className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col py-(--space-5) outline-none"
      >
        {/* The turn (globals.css, book-leaving): the old spread twice, under
            the new one (the page that stays) and over it (the leaf that
            turns); the new page lands from the fold. Wide screens only. */}
        <div
          ref={stack}
          className="book-stack relative isolate flex min-h-0 flex-1 flex-col"
        >
          {measurer}
          {leaving !== null &&
            turn &&
            !pages[leaving].cover &&
            !pages[at].cover && (
              <div
                key={`under-${leaving}-${at}`}
                aria-hidden
                inert
                className={`book-leaving book-leaving-under book-leaving-${turn}`}
              >
                {pages[leaving].spread}
              </div>
            )}
          {leaving !== null && pages[at].cover && (
            // Closing: the open spread slides back under the cover as it
            // swings shut (globals.css, book-closing).
            <div
              key={`closing-${leaving}`}
              aria-hidden
              inert
              className="book-leaving book-closing"
            >
              {pages[leaving].spread}
            </div>
          )}
          <div
            key={at}
            className={cn(
              "relative z-1 flex min-h-0 flex-1 flex-col",
              turn && `book-turn-${turn}`,
              leaving !== null && pages[leaving].cover && "book-opening",
            )}
          >
            {pages[at].cover ? (
              // The bar's button is the keyboard way in; this is for the pointer.
              <div
                className="flex min-h-0 flex-1 flex-col"
                onClick={() => go(at + 1)}
              >
                {pages[at].spread}
              </div>
            ) : (
              pages[at].spread
            )}
          </div>
          {leaving !== null && turn && !pages[at].cover && (
            <div
              key={`over-${leaving}-${at}`}
              aria-hidden
              inert
              className={`book-leaving book-leaving-over book-leaving-${turn}`}
            >
              {pages[leaving].spread}
            </div>
          )}
        </div>
        <Marks pages={pages} at={at} go={go} jump={jump} after={after} />
      </div>

      <div className="sticky bottom-0 z-20 -mx-6 border-t border-rule bg-page/95 px-6 py-(--space-3) backdrop-blur-sm md:-mx-12 md:px-12">
        <nav
          aria-label="Along the shelf, and through the book"
          className="mx-auto flex max-w-6xl items-center gap-(--space-2)"
        >
          {shelf}
          <span className="ml-auto flex items-center gap-(--space-2)">
            {prev && (
              <button
                type="button"
                onClick={() => go(at - 1)}
                aria-label={
                  prev.cover ? "Close the book" : `Turn back: ${prev.label}`
                }
                className={FOCUS_QUIET}
              >
                <ArrowLeft aria-hidden className="size-4" />
                <span className="max-sm:hidden">
                  {prev.cover ? "Close the book" : prev.label}
                </span>
              </button>
            )}
            {next && (
              <button
                type="button"
                onClick={() => go(at + 1)}
                className={`${FOCUS_PRIMARY} whitespace-nowrap`}
              >
                {pages[at].cover ? (
                  "Open the book"
                ) : (
                  <>
                    <span className="max-sm:hidden">Turn the page:</span>{" "}
                    {next.label}
                  </>
                )}
                <ArrowRight aria-hidden className="size-4" />
              </button>
            )}
          </span>
        </nav>
      </div>
    </>
  );
}

/**
 * Under the spread: a mark for each spread past the cover, the one open
 * filled, each a way straight there; beside them the jump to the ways in,
 * or on that page itself, `after`. Phones keep only the words.
 */
function Marks({
  pages,
  at,
  go,
  jump,
  after,
}: {
  pages: { id: string; label: string; cover?: boolean }[];
  at: number;
  go: (i: number) => void;
  jump?: { id: string; label: string };
  after?: ReactNode;
}) {
  const target = jump ? pages.findIndex((p) => p.id === jump.id) : -1;
  const open = !pages[at].cover;
  // On the ways in themselves the dots step aside for the whole-book link;
  // they're back as soon as the reader turns back (Rob, 2026-12-06).
  const there = target === at;
  return (
    // A soft glow of paper behind them, no edge, so the book's shadow doesn't swallow them.
    <div className="mt-(--space-6) flex justify-center">
      <div className="inline-flex flex-wrap items-center justify-center gap-x-(--space-3) gap-y-1 bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--page)_75%,transparent)_45%,transparent)] px-(--space-6) py-(--space-2)">
        {open && !there && (
          <span className="flex items-center max-md:hidden">
            {pages.map((p, i) =>
              p.cover ? null : (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={p.label}
                  aria-current={i === at ? "page" : undefined}
                  title={p.label}
                  className="group grid size-6 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-focus"
                >
                  <span
                    className={cn(
                      "size-1.5 rounded-full transition-colors",
                      i === at ? "bg-ink" : "bg-ink/20 group-hover:bg-ink/60",
                    )}
                  />
                </button>
              ),
            )}
          </span>
        )}
        {open && target > 0 && target !== at ? (
          <button
            type="button"
            onClick={() => go(target)}
            className="inline-flex items-center gap-1 type-ui-caption text-ink-muted underline decoration-rule-strong underline-offset-4 hover:text-ink hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            {jump!.label}
            <ArrowRight aria-hidden className="size-3.5" />
          </button>
        ) : (
          after
        )}
      </div>
    </div>
  );
}
