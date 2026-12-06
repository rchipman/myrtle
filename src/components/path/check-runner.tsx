"use client";
/**
 * The Check step of a Path session, one question at a time. A right answer
 * says so and moves on. A miss shows the right answer, why, and the verse to
 * hold on to, and the question comes back once more at the end of the step
 * ("Let's go over this once more"), so the reader leaves on a right answer.
 * Back and Continue (session-steps) move through the questions via the flow
 * protocol in lib/flow.ts; a question can be skipped, nothing is gated.
 *
 * Feedback tone (docs/STYLE_GUIDE.md): "Not quite.", never "Wrong"; count
 * what is done; nothing earned is taken away.
 */
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { RotateCcw } from "lucide-react";
import {
  QuestionCard,
  type QuestionView,
  type QuizView,
} from "@/components/progress/quiz";
import { useFlowTarget } from "@/lib/flow";
import { cn } from "@/lib/cn";

export type CheckItem = {
  /** questionKey(quiz, question) */
  key: string;
  quiz: Pick<QuizView, "id" | "book" | "idea">;
  question: QuestionView;
  /** Where the question comes from: the idea's title. */
  from: string;
  /** For questions from earlier sessions: the idea to look back at. */
  where?: { title: string; href: string };
  /** The idea card's verse: shown after a miss as the thing to remember. */
  verse?: { text: string; refLabel: string };
};

type Turn = CheckItem & { again: boolean };

export function CheckRunner({
  items,
  earlier,
  done,
}: {
  /** This session's questions, then any due from earlier sessions. */
  items: CheckItem[];
  /** How many of `items` (at the end) are from earlier sessions. */
  earlier: number;
  /** Shown when the last question is answered: the score and the cards. */
  done: (score: { right: number; total: number }) => ReactNode;
}) {
  const [round, setRound] = useState(0);
  return (
    <Round
      key={round}
      items={items}
      earlier={earlier}
      done={done}
      restart={() => setRound((r) => r + 1)}
    />
  );
}

function Round({
  items,
  earlier,
  done,
  restart,
}: {
  items: CheckItem[];
  earlier: number;
  done: (score: { right: number; total: number }) => ReactNode;
  restart: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const slots = useRef<Array<HTMLElement | null>>([]);
  const [turns, setTurns] = useState<Turn[]>(() =>
    items.map((it) => ({ ...it, again: false })),
  );
  // Per turn: undefined = not answered, true / false = right / not quite.
  const [results, setResults] = useState<Array<boolean | undefined>>([]);
  const [pos, setPos] = useState(0);
  const moved = useRef(false);
  const atEnd = pos >= turns.length;
  const answered = results[pos] !== undefined;

  // First answers only: the score counts each question once.
  const firsts = turns
    .map((t, i) => (t.again ? undefined : results[i]))
    .filter((r) => r !== undefined);
  const right = firsts.filter(Boolean).length;

  function answer(i: number, ok: boolean) {
    setResults((r) => {
      const next = [...r];
      next[i] = ok;
      return next;
    });
    const t = turns[i];
    if (!ok && !t.again) setTurns((ts) => [...ts, { ...t, again: true }]);
  }

  function go(dir: 1 | -1) {
    moved.current = true;
    setPos((p) => Math.max(0, Math.min(turns.length, p + dir)));
  }

  useEffect(() => {
    if (!moved.current) return;
    (atEnd ? root.current : slots.current[pos])?.focus({ preventScroll: true });
  }, [pos, atEnd]);

  useFlowTarget(root, {
    more: !atEnd,
    back: pos > 0,
    label: answered
      ? pos === turns.length - 1
        ? "See how you did"
        : "Next question"
      : "Skip for now",
    sub: atEnd ? undefined : `${pos + 1} of ${turns.length}`,
    go,
  });

  const firstEarlier = items.length - earlier;

  return (
    <div ref={root} tabIndex={-1} className="outline-none">
      {!atEnd && (
        <ol
          aria-label="Questions"
          className="mb-(--space-4) flex flex-wrap gap-1.5"
        >
          {turns.map((t, i) => (
            <li
              key={i}
              aria-current={i === pos ? "step" : undefined}
              className={cn(
                "size-2.5 rounded-full border transition-colors duration-300",
                results[i] === undefined
                  ? i === pos
                    ? "border-ink bg-ink/25"
                    : "border-rule-strong"
                  : results[i]
                    ? "border-ink bg-ink"
                    : "border-ink-muted bg-transparent",
              )}
            >
              <span className="sr-only">
                Question {i + 1}
                {results[i] === undefined
                  ? ""
                  : results[i]
                    ? ": right"
                    : ": not quite"}
              </span>
            </li>
          ))}
        </ol>
      )}

      {turns.map((t, i) => (
        <section
          key={i}
          ref={(el) => {
            slots.current[i] = el;
          }}
          hidden={i !== pos}
          tabIndex={-1}
          aria-label={`Question ${i + 1} of ${turns.length}`}
          className="step-in outline-none"
        >
          <p className="mb-(--space-2) type-ui-overline text-ink-muted">
            {t.again
              ? "Once more"
              : i >= firstEarlier
                ? "From an earlier session"
                : t.from}
          </p>
          {t.again && (
            <p className="mb-(--space-3) font-reading text-lg leading-relaxed">
              Let&rsquo;s go over this once more.
            </p>
          )}
          <QuestionCard
            quiz={t.quiz}
            question={t.question}
            onAnswer={(ok) => answer(i, ok)}
            refPanel={
              results[i] === false ? (
                <Reinforce turn={t} />
              ) : results[i] && t.again ? (
                <p className="text-sm text-ink-muted">
                  That one&rsquo;s yours now.
                </p>
              ) : undefined
            }
          />
          {t.where && (
            <p className="mt-2 type-ui-caption text-ink-muted">
              From{" "}
              <Link
                href={t.where.href}
                className="text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
              >
                {t.where.title}
              </Link>
            </p>
          )}
        </section>
      ))}

      {atEnd && (
        <div className="step-in space-y-(--space-6)">
          {firsts.length > 0 && (
            <div className="flex flex-wrap items-center gap-(--space-4)">
              <p className="font-reading text-lg leading-relaxed" role="status">
                {right === firsts.length
                  ? `Every one right first time: ${right} of ${firsts.length}.`
                  : `${right} of ${firsts.length} right first time, and you went over the rest.`}
              </p>
              <button
                type="button"
                onClick={restart}
                className="inline-flex min-h-11 items-center gap-2 rounded-pill px-4 type-ui-label text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <RotateCcw aria-hidden className="size-4" />
                Go through them again
              </button>
            </div>
          )}
          {done({ right, total: firsts.length })}
        </div>
      )}
    </div>
  );
}

/** After a miss: the verse to hold on to, and a word that it's coming back. */
function Reinforce({ turn }: { turn: Turn }) {
  return (
    <div className="space-y-3">
      {turn.verse && (
        <blockquote className="border-l-2 border-rule-strong pl-4">
          <p className="font-scripture text-[1.0625rem] leading-relaxed">
            {turn.verse.text}
          </p>
          {turn.verse.refLabel !== turn.question.refLabel && (
            <footer className="mt-1 text-sm text-ink-muted">
              {turn.verse.refLabel}
            </footer>
          )}
        </blockquote>
      )}
      <p className="text-sm text-ink-muted">
        {turn.again
          ? "Hold on to that one. It'll come round again in a later review."
          : "Hold on to that. It comes back once more before this step ends."}
      </p>
    </div>
  );
}
