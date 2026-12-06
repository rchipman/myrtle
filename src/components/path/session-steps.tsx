"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { FocusBar } from "@/components/shell/focus-bar";
import { cn } from "@/lib/cn";
import { FLOW_CHANGE, readFlow, sendFlow, type FlowSnapshot } from "@/lib/flow";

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
  title,
  overline,
  status,
}: {
  steps: SessionStep[];
  backHref: string;
  backLabel: string;
  /** The session's title: the page's h1, large on the first step. */
  title: string;
  /** Above the title on the first step ("The Whole Story · Session 1 of 16"). */
  overline: ReactNode;
  status?: ReactNode;
}) {
  const [index, setIndex] = useState(0);
  const headings = useRef<Array<HTMLHeadingElement | null>>([]);
  const moved = useRef(false);
  const total = steps.length;
  // A sequence inside the step showing (cards, questions): Continue moves
  // through it first (lib/flow.ts).
  const [flow, setFlow] = useState<FlowSnapshot | null>(null);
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
    window.scrollTo({ top: 0 });
    headings.current[index]?.focus({ preventScroll: true });
  }, [index]);

  useEffect(() => {
    const sec = sections.current[index];
    const read = () => setFlow(readFlow(sec));
    read();
    sec?.addEventListener(FLOW_CHANGE, read);
    return () => sec?.removeEventListener(FLOW_CHANGE, read);
  }, [index]);

  const turn = (dir: 1 | -1) => sendFlow(sections.current[index], dir);
  const moreInside = !!flow?.more;
  const backInside = !!flow?.back;

  function go(i: number) {
    const next = Math.max(0, Math.min(total - 1, i));
    moved.current = true;
    setIndex(next);
    history.replaceState(history.state, "", `#${steps[next].id}`);
  }

  const here = steps[index];
  const after = steps[index + 1];

  return (
    <div className="session-focus flex min-h-dvh flex-col">
      <FocusBar
        leaveHref={backHref}
        leaveLabel={`Leave the session: back to ${backLabel}`}
      >
        <nav
          aria-label="Steps in this session"
          className="flex items-center gap-(--space-3)"
        >
          <ol className="flex flex-1 gap-1">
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
          <p className="shrink-0 type-ui-caption text-ink-muted tabular-nums">
            {index + 1} / {total}
          </p>
        </nav>
      </FocusBar>

      <header className="mx-auto max-w-2xl pt-(--space-5)">
        {index === 0 && (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 type-ui-overline text-ink-muted">
            {overline}
          </p>
        )}
        <h1
          className={cn(
            "text-balance",
            index === 0
              ? "mt-(--space-1) type-headline-m md:type-headline-l"
              : "type-ui-caption text-ink-muted",
          )}
        >
          {title}
        </h1>
        {index === 0 && status && (
          <p className="mt-(--space-1) min-h-6">{status}</p>
        )}
      </header>

      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col">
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
            className="step-in pt-(--space-4)"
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

        <div aria-hidden className="h-(--space-8) shrink-0" />
        <div className="sticky bottom-0 z-20 -mx-6 mt-auto flex items-center justify-between gap-(--space-3) border-t border-rule bg-page/95 px-6 py-(--space-3) backdrop-blur-sm sm:mx-0 sm:px-0">
          {index > 0 || backInside ? (
            <button
              type="button"
              onClick={() => (backInside ? turn(-1) : go(index - 1))}
              className={QUIET}
            >
              <ArrowLeft aria-hidden className="size-4" />
              Back
            </button>
          ) : (
            <span />
          )}
          {moreInside ? (
            <button type="button" onClick={() => turn(1)} className={PRIMARY}>
              <span>
                {flow!.label}
                {flow!.sub && (
                  <span className="text-on-ink/70 tabular-nums">
                    {" "}
                    · {flow!.sub}
                  </span>
                )}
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
