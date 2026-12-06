"use client";

import { ArrowLeft, ArrowRight, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export type SessionStep = {
  /** The step's anchor ("where", "read-1", "check"…), kept in the URL hash. */
  id: string;
  /** Short name for the progress bar and the Continue button. */
  label: string;
  /** The step's heading. */
  title: string;
  /** Overline above the heading, e.g. "Idea 1 of 2 · Genesis". */
  kicker?: ReactNode;
  content: ReactNode;
};

const PRIMARY =
  "inline-flex min-h-11 items-center gap-2 rounded-pill border border-ink bg-ink px-5 type-ui-label text-on-ink shadow-raised transition duration-200 hover:bg-ink/85 hover:shadow-lift focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none";
const QUIET =
  "inline-flex min-h-11 items-center gap-2 rounded-pill px-4 type-ui-label text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/**
 * A Path session, one step at a time: a progress bar, the step on its own,
 * then Back and Continue. Every step is rendered (so quizzes and notes keep
 * their state and a step reached by a link opens straight away); only the
 * current one shows. The step is kept in the URL hash, so "Return to Session
 * N" and reloads land on it. Moving focuses the new step's heading, so a
 * screen reader starts there. Reading is never gated: Continue is always on.
 */
export function SessionSteps({
  steps,
  backHref,
  backLabel,
}: {
  steps: SessionStep[];
  backHref: string;
  backLabel: string;
}) {
  const [index, setIndex] = useState(0);
  const top = useRef<HTMLDivElement>(null);
  const headings = useRef<Array<HTMLHeadingElement | null>>([]);
  const moved = useRef(false);
  const total = steps.length;
  // The idea cards in the step showing, if any: Continue turns them first.
  const [deck, setDeck] = useState<{ index: number; total: number } | null>(
    null,
  );
  const sections = useRef<Array<HTMLElement | null>>([]);

  // Open on the step named in the hash, and follow later hash changes.
  useEffect(() => {
    const fromHash = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      const i = steps.findIndex((s) => s.id === id);
      if (i >= 0) setIndex(i);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [steps]);

  useEffect(() => {
    if (!moved.current) return;
    const el = top.current;
    if (el && el.getBoundingClientRect().top < 0)
      el.scrollIntoView({ block: "start" });
    headings.current[index]?.focus({ preventScroll: true });
  }, [index]);

  useEffect(() => {
    const sec = sections.current[index];
    const read = () => {
      const d = sec?.querySelector<HTMLElement>("[data-deck-total]");
      setDeck(
        d
          ? {
              index: Number(d.dataset.deckIndex),
              total: Number(d.dataset.deckTotal),
            }
          : null,
      );
    };
    read();
    sec?.addEventListener("deck-change", read);
    return () => sec?.removeEventListener("deck-change", read);
  }, [index]);

  const turn = (dir: 1 | -1) =>
    sections.current[index]
      ?.querySelector("[data-deck-total]")
      ?.dispatchEvent(new CustomEvent("deck-go", { detail: dir }));
  const moreCards = !!deck && deck.index < deck.total - 1;
  const earlierCards = !!deck && deck.index > 0;

  function go(i: number) {
    const next = Math.max(0, Math.min(total - 1, i));
    moved.current = true;
    setIndex(next);
    history.replaceState(history.state, "", `#${steps[next].id}`);
  }

  const here = steps[index];
  const after = steps[index + 1];

  return (
    <div ref={top} className="session-focus scroll-mt-4">
      <div className="sticky top-0 z-30 -mx-6 border-b border-rule bg-page/95 px-6 py-2 backdrop-blur-sm md:-mx-12 md:px-12">
        <div className="mx-auto flex max-w-2xl items-center gap-(--space-3)">
          <Link
            href={backHref}
            aria-label={`Leave the session: back to ${backLabel}`}
            className="grid size-11 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <X aria-hidden className="size-5" />
          </Link>
          <nav aria-label="Steps in this session" className="flex-1">
            <ol className="flex gap-1">
              {steps.map((s, i) => (
                <li key={s.id} className="flex-1">
                  <button
                    type="button"
                    onClick={() => go(i)}
                    aria-current={i === index ? "step" : undefined}
                    aria-label={`Step ${i + 1} of ${total}: ${s.label}`}
                    className="group flex h-11 w-full items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  >
                    <span
                      className={cn(
                        "block h-1.5 w-full rounded-pill transition-colors duration-300",
                        i <= index
                          ? "bg-ink"
                          : "bg-rule-strong/60 group-hover:bg-rule-strong",
                      )}
                    />
                  </button>
                </li>
              ))}
            </ol>
          </nav>
          <p className="shrink-0 type-ui-caption text-ink-muted tabular-nums">
            {index + 1} / {total}
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-2xl">
        {steps.map((s, i) => (
          <section
            key={s.id}
            ref={(el) => {
              sections.current[i] = el;
            }}
            id={s.id}
            data-step
            hidden={i !== index}
            aria-labelledby={`${s.id}-h`}
            className="step-in pt-(--space-6)"
          >
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 type-ui-overline text-ink-muted">
              {s.kicker ?? s.label}
            </p>
            <h2
              id={`${s.id}-h`}
              ref={(el) => {
                headings.current[i] = el;
              }}
              tabIndex={-1}
              className="mt-(--space-1) type-headline-m text-balance outline-none"
            >
              {s.title}
            </h2>
            <div className="mt-(--space-5)">{s.content}</div>
          </section>
        ))}

        <div className="sticky bottom-0 z-20 -mx-6 mt-(--space-8) flex items-center justify-between gap-(--space-3) border-t border-rule bg-page/95 px-6 py-(--space-3) backdrop-blur-sm sm:mx-0 sm:px-0">
          {index > 0 || earlierCards ? (
            <button
              type="button"
              onClick={() => (earlierCards ? turn(-1) : go(index - 1))}
              className={QUIET}
            >
              <ArrowLeft aria-hidden className="size-4" />
              Back
            </button>
          ) : (
            <span />
          )}
          {moreCards ? (
            <button type="button" onClick={() => turn(1)} className={PRIMARY}>
              <span>
                Next card
                <span className="text-on-ink/70 tabular-nums">
                  {" "}
                  · {deck.index + 2} of {deck.total}
                </span>
              </span>
              <ArrowRight aria-hidden className="size-4" />
            </button>
          ) : (
            after && (
              <button
                type="button"
                onClick={() => go(index + 1)}
                className={PRIMARY}
              >
                <span>
                  Continue
                  <span className="max-sm:sr-only">: {after.label}</span>
                </span>
                <ArrowRight aria-hidden className="size-4" />
              </button>
            )
          )}
        </div>
        <p aria-live="polite" className="sr-only">
          Step {index + 1} of {total}: {here.label}
        </p>
      </div>
    </div>
  );
}
