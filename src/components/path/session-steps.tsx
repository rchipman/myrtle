"use client";

import { ArrowLeft, ArrowRight, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { FocusCard } from "@/components/myrtle/focus-card";
import { cn } from "@/lib/cn";
import { FLOW_CHANGE, readFlow, sendFlow, type FlowSnapshot } from "@/lib/flow";

export type SessionStep = {
  /** The step's anchor ("where", "read-1", "check"…), kept in the URL hash. */
  id: string;
  /** Short name for the progress bar and the Continue button. */
  label: string;
  /** The step's heading. */
  title: string;
  /** Where the step sits, after the session's name at the top of the card,
   * like a breadcrumb: "Idea 1 of 2 · Genesis". Defaults to the label. */
  crumb?: string;
  /** Beside the crumb: a mark such as "Read". */
  mark?: ReactNode;
  /** A quiet link in the middle of the footer, e.g. to the full idea. */
  foot?: ReactNode;
  /** On the first step: a picture above the session's title. */
  lead?: ReactNode;
  /** The heading is for screen readers only (the session's title says it). */
  quietTitle?: boolean;
  content: ReactNode;
  /** A picture to show faint behind the card on a wider screen; a step
   * without one keeps the picture before it. */
  backdrop?: string;
  /** The step asks questions: its segment of the bar ends in a diamond. */
  quiz?: boolean;
};

const PRIMARY =
  "inline-flex min-h-11 items-center gap-2 rounded-pill border border-ink bg-ink px-5 whitespace-nowrap type-ui-label text-on-ink shadow-raised transition duration-200 hover:bg-ink/85 hover:shadow-lift focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none";
const QUIET =
  "inline-flex min-h-11 items-center gap-2 rounded-pill px-4 type-ui-label text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/**
 * A Path session, one step at a time, on a card like an idea's
 * (IdeaCardFlow): full screen on a phone; on a wider screen a framed card
 * over the step's picture, faint across the screen. A progress bar that
 * fills as the reader moves on, the step on its own, then Back and Continue;
 * the arrow keys do the same. A question waits for its answer before
 * Continue shows. Every step is rendered (so quizzes and notes keep
 * their state and a step reached by a link opens straight away); only the
 * current one shows. The step is kept in the URL hash, so "Return to Session
 * N" and reloads land on it. Moving focuses the new step's heading, so a
 * screen reader starts there. Reading is never gated.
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
  const scroller = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const total = steps.length;
  // A sequence inside the step showing (cards, questions): Continue moves
  // through it first (lib/flow.ts).
  const [flow, setFlow] = useState<FlowSnapshot | null>(null);
  const sections = useRef<Array<HTMLElement | null>>([]);

  // Behind the card: this step's picture, or the last one before it.
  const backdrop = steps
    .slice(0, index + 1)
    .findLast((st) => st.backdrop)?.backdrop;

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
    scroller.current?.scrollTo({ top: 0 });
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
  // A question not yet answered: no Continue, as on an idea's questions.
  const waiting = !!flow?.wait;
  const backInside = !!flow?.back;

  function go(i: number) {
    const next = Math.max(0, Math.min(total - 1, i));
    moved.current = true;
    setIndex(next);
    history.replaceState(history.state, "", `#${steps[next].id}`);
  }

  const here = steps[index];
  const after = steps[index + 1];
  // What the arrow keys do: the same as the buttons showing.
  const onForward = waiting
    ? null
    : moreInside
      ? () => turn(1)
      : after
        ? () => go(index + 1)
        : null;
  const onBack = backInside
    ? () => turn(-1)
    : index > 0
      ? () => go(index - 1)
      : null;

  return (
    <FocusCard
      className="session-focus"
      label={title}
      caption={
        <span className="flex min-w-0 items-center gap-1.5">
          {/* On a phone the step alone: the session's name is a step away. */}
          <span className="min-w-0 shrink-[3] truncate max-sm:hidden">
            {index === 0 ? backLabel : title}
          </span>
          <ChevronRight aria-hidden className="size-3 shrink-0 max-sm:hidden" />
          <span className="min-w-0 truncate text-ink">
            {here.crumb ?? here.label}
          </span>
          {here.mark}
        </span>
      }
      status={`${here.label} · ${index + 1} of ${total}`}
      leave={{
        href: backHref,
        label: `Leave the session: back to ${backLabel}`,
      }}
      progress={{
        count: total,
        at: index,
        label: "Steps in this session",
        part:
          flow?.count && flow.count > 1 && flow.at !== undefined
            ? { at: flow.at, count: flow.count }
            : undefined,
        select: {
          go,
          name: (i) =>
            `Step ${i + 1} of ${total}: ${steps[i].label}${steps[i].quiz ? " (questions)" : ""}`,
        },
        marked: (i) => !!steps[i].quiz,
      }}
      backdrop={backdrop}
      onForward={onForward}
      onBack={onBack}
      scroller={scroller}
      footer={
        <div className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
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
          <span className="justify-self-center type-ui-caption">
            {here.foot}
          </span>
          {waiting ? null : moreInside ? (
            <button
              type="button"
              onClick={() => turn(1)}
              className={`${PRIMARY} justify-self-end`}
            >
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
                className={`${PRIMARY} justify-self-end`}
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
      }
    >
      <div className="mx-auto max-w-2xl px-5 pb-10 sm:px-7 md:px-0">
        {index === 0 && steps[0].lead && (
          <div className="pt-(--space-3)">{steps[0].lead}</div>
        )}
        <header className="pt-(--space-3)">
          {index === 0 && (
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 type-ui-overline text-ink-muted">
              {overline}
            </p>
          )}
          <h1
            className={cn(
              "text-balance",
              index === 0 ? "mt-(--space-1) type-headline-m" : "sr-only",
            )}
          >
            {title}
          </h1>
          {index === 0 && status && (
            <p className="mt-(--space-1) min-h-6">{status}</p>
          )}
        </header>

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
            className={cn(
              "step-in",
              index === 0 &&
                (s.quietTitle ? "pt-(--space-2)" : "pt-(--space-4)"),
            )}
          >
            <h2
              id={`${s.id}-h`}
              ref={(el) => {
                headings.current[i] = el;
              }}
              tabIndex={-1}
              className={cn(
                "type-headline-m text-balance outline-none",
                s.quietTitle && "sr-only",
              )}
            >
              {s.title}
            </h2>
            <div className={s.quietTitle ? undefined : "mt-(--space-5)"}>
              {s.content}
            </div>
          </section>
        ))}
        <p aria-live="polite" className="sr-only">
          Step {index + 1} of {total}: {here.label}
        </p>
      </div>
    </FocusCard>
  );
}
