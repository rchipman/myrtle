"use client";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { FLOW_CHANGE, readFlow, sendFlow, type FlowSnapshot } from "@/lib/flow";
import { FOCUS_PRIMARY, FOCUS_QUIET } from "@/lib/ui";

type Step = { href: string; title: string };

/**
 * Focus reading of one idea: its cards one at a time (the deck layout of a
 * Path session, `.session-focus`), with the bottom bar carrying the reader
 * through them. The main button turns the cards ("Next card · 3 of 7"), then
 * goes on to the next idea; the quiet one turns back, then to the previous
 * idea. The deck publishes its place through lib/flow.ts.
 */
export function FocusIdeaFlow({
  children,
  bookTitle,
  contents,
  prev,
  next,
  finish,
}: {
  children: ReactNode;
  bookTitle: string;
  /** The opened book. */
  contents: string;
  prev?: Step;
  next?: Step;
  /** After the last idea: the book overview. */
  finish: Step;
}) {
  const scope = useRef<HTMLDivElement>(null);
  const [flow, setFlow] = useState<FlowSnapshot | null>(null);

  useEffect(() => {
    const el = scope.current;
    const read = () => setFlow(readFlow(el));
    read();
    el?.addEventListener(FLOW_CHANGE, read);
    return () => el?.removeEventListener(FLOW_CHANGE, read);
  }, []);

  const turn = (dir: 1 | -1) => sendFlow(scope.current, dir);
  const after = next ?? finish;

  return (
    <>
      <div
        ref={scope}
        className="session-focus mx-auto w-full max-w-3xl flex-1 pb-(--space-6)"
      >
        {children}
      </div>

      <div className="sticky bottom-0 z-20 -mx-6 border-t border-rule bg-page/95 px-6 py-(--space-3) backdrop-blur-sm md:-mx-12 md:px-12">
        <nav
          aria-label={`Through ${bookTitle}`}
          className="mx-auto flex max-w-3xl items-center gap-(--space-2)"
        >
          {flow?.back ? (
            <button
              type="button"
              onClick={() => turn(-1)}
              className={FOCUS_QUIET}
            >
              <ArrowLeft aria-hidden className="size-4" />
              <span className="max-sm:sr-only">Previous card</span>
            </button>
          ) : (
            prev && (
              <Link
                href={prev.href}
                rel="prev"
                aria-label={`Previous idea: ${prev.title}`}
                className={FOCUS_QUIET}
              >
                <ArrowLeft aria-hidden className="size-4" />
                <span className="max-sm:hidden">Previous idea</span>
              </Link>
            )
          )}
          <Link
            href={contents}
            aria-label={`Contents: ${bookTitle} opened at its first spread`}
            className={FOCUS_QUIET}
          >
            <BookOpen aria-hidden className="size-4" />
            <span className="max-sm:hidden">Contents</span>
          </Link>
          {flow?.more ? (
            <button
              type="button"
              onClick={() => turn(1)}
              className={`${FOCUS_PRIMARY} ml-auto whitespace-nowrap`}
            >
              {flow.label}
              {flow.sub && (
                <span className="text-on-ink/70 tabular-nums">
                  · {flow.sub}
                </span>
              )}
              <ArrowRight aria-hidden className="size-4" />
            </button>
          ) : (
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
          )}
        </nav>
      </div>
    </>
  );
}
