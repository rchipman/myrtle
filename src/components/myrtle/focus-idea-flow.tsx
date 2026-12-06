"use client";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CheckRunner, type CheckItem } from "@/components/path/check-runner";
import { FLOW_CHANGE, readFlow, sendFlow, type FlowSnapshot } from "@/lib/flow";
import { FOCUS_PRIMARY, FOCUS_QUIET } from "@/lib/ui";

type Step = { href: string; title: string };
type Stage = "read" | "check";

/**
 * Focus reading of one idea, a step at a time like a Path session: its cards
 * one at a time (the deck layout of `.session-focus`), then, if it has a quiz,
 * "Check your understanding" one question at a time (CheckRunner). The bottom
 * bar carries the reader through: the main button turns the cards, starts
 * the check, moves through the questions, then goes on to the next idea; the
 * quiet one walks back the same way. The inner parts publish their place
 * through lib/flow.ts.
 */
export function FocusIdeaFlow({
  children,
  check,
  bookTitle,
  contents,
  prev,
  next,
  finish,
}: {
  /** The idea's cards (IdeaReading without its quiz). */
  children: ReactNode;
  /** The idea's questions; none means no check step. */
  check: CheckItem[];
  bookTitle: string;
  /** The opened book. */
  contents: string;
  prev?: Step;
  next?: Step;
  /** After the last idea: the book overview. */
  finish: Step;
}) {
  const stages = useRef<Record<Stage, HTMLDivElement | null>>({
    read: null,
    check: null,
  });
  const heading = useRef<HTMLHeadingElement>(null);
  const [stage, setStage] = useState<Stage>("read");
  const [flow, setFlow] = useState<FlowSnapshot | null>(null);
  const moved = useRef(false);

  useEffect(() => {
    const el = stages.current[stage];
    const read = () => setFlow(readFlow(el));
    read();
    el?.addEventListener(FLOW_CHANGE, read);
    return () => el?.removeEventListener(FLOW_CHANGE, read);
  }, [stage]);

  useEffect(() => {
    if (!moved.current) return;
    window.scrollTo({ top: 0 });
    if (stage === "check") heading.current?.focus({ preventScroll: true });
  }, [stage]);

  const turn = (dir: 1 | -1) => sendFlow(stages.current[stage], dir);
  const to = (s: Stage) => {
    moved.current = true;
    setStage(s);
  };
  const hasCheck = check.length > 0;
  const after = next ?? finish;

  let back: ReactNode = null;
  if (flow?.back)
    back = (
      <button type="button" onClick={() => turn(-1)} className={FOCUS_QUIET}>
        <ArrowLeft aria-hidden className="size-4" />
        <span className="max-sm:sr-only">
          {stage === "read" ? "Previous card" : "Previous question"}
        </span>
      </button>
    );
  else if (stage === "check")
    back = (
      <button type="button" onClick={() => to("read")} className={FOCUS_QUIET}>
        <ArrowLeft aria-hidden className="size-4" />
        <span className="max-sm:sr-only">Back to the cards</span>
      </button>
    );
  else if (prev)
    back = (
      <Link
        href={prev.href}
        rel="prev"
        aria-label={`Previous idea: ${prev.title}`}
        className={FOCUS_QUIET}
      >
        <ArrowLeft aria-hidden className="size-4" />
        <span className="max-sm:hidden">Previous idea</span>
      </Link>
    );

  let forward: ReactNode;
  if (flow?.more)
    forward = (
      <button
        type="button"
        onClick={() => turn(1)}
        className={`${FOCUS_PRIMARY} ml-auto whitespace-nowrap`}
      >
        {flow.label}
        {flow.sub && (
          <span className="text-on-ink/70 tabular-nums">· {flow.sub}</span>
        )}
        <ArrowRight aria-hidden className="size-4" />
      </button>
    );
  else if (stage === "read" && hasCheck)
    forward = (
      <button
        type="button"
        onClick={() => to("check")}
        className={`${FOCUS_PRIMARY} ml-auto whitespace-nowrap`}
      >
        Check your understanding
        <ArrowRight aria-hidden className="size-4" />
      </button>
    );
  else
    forward = (
      <Link
        href={after.href}
        rel={next ? "next" : undefined}
        className={`${FOCUS_PRIMARY} ml-auto min-w-0`}
      >
        <span className="truncate">
          {next ? (
            <>
              <span className="max-sm:hidden">Next: </span>
              {next.title}
            </>
          ) : (
            finish.title
          )}
        </span>
        <ArrowRight aria-hidden className="size-4 shrink-0" />
      </Link>
    );

  return (
    <>
      <div className="session-focus mx-auto w-full max-w-3xl flex-1 pb-(--space-6)">
        <div
          ref={(el) => {
            stages.current.read = el;
          }}
          hidden={stage !== "read"}
        >
          {children}
        </div>
        {hasCheck && (
          <div
            ref={(el) => {
              stages.current.check = el;
            }}
            hidden={stage !== "check"}
            className="step-in mt-6"
          >
            <h2
              ref={heading}
              tabIndex={-1}
              className="type-headline-m text-balance outline-none"
            >
              Check your understanding
            </h2>
            <p className="mt-(--space-1) mb-(--space-5) type-ui-caption text-ink-muted">
              {check.length === 1
                ? "One question"
                : `${check.length} questions`}
              , one at a time. A miss comes round once more.
            </p>
            {stage === "check" && (
              <CheckRunner items={check} earlier={0} done={() => null} />
            )}
          </div>
        )}
      </div>

      <div className="sticky bottom-0 z-20 -mx-6 border-t border-rule bg-page/95 px-6 py-(--space-3) backdrop-blur-sm md:-mx-12 md:px-12">
        <nav
          aria-label={`Through ${bookTitle}`}
          className="mx-auto flex max-w-3xl items-center gap-(--space-2)"
        >
          {back}
          <Link
            href={contents}
            aria-label={`Contents: ${bookTitle} opened at its first spread`}
            className={FOCUS_QUIET}
          >
            <BookOpen aria-hidden className="size-4" />
            <span className="max-sm:hidden">Contents</span>
          </Link>
          {forward}
        </nav>
      </div>
    </>
  );
}
