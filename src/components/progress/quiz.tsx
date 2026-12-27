"use client";
import { useId, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/myrtle/button";
import { QuizChoice, type ChoiceState } from "@/components/myrtle/quiz-choice";
import { useProgress } from "@/lib/progress/hooks";
import { quizScore } from "@/lib/progress/rules";
import { recordQuizAnswer } from "@/lib/progress/store";
import { cn } from "@/lib/cn";
import { useChoiceKeys } from "@/lib/choice-keys";
import { PANEL_RAISED } from "@/lib/ui";
import { useAskable } from "@/lib/question-reader";
import {
  nextNudge,
  nextRight,
  NOT_QUITE,
  NUDGES,
  RIGHT,
} from "@/lib/quiz-lines";
import { RotateCcw } from "lucide-react";

export type QuestionView = {
  id: string;
  prompt: string;
  choices: string[];
  answer: number;
  explanation: string;
  /** The reference, formatted for reading ("Ruth 1:20"). */
  refLabel: string;
  /** A key idea's question: the page of the idea that explains it (from 1). */
  page?: number;
};

export type QuizView = {
  id: string;
  /** A book's quiz carries its book; a deep dive's check carries its dive. */
  book?: string;
  idea?: string;
  dive?: string;
  /** Asked inside a Path session: the answer counts for the session. */
  session?: string;
  questions: QuestionView[];
};

const LETTERS = "ABCDE";

/**
 * One question: pick an answer and get feedback straight away, with the
 * explanation, the reference and (if given) the passage to read in full.
 * Each answer is recorded; the choices then lock for this attempt. With
 * `retry` (a Path stop, a dive: questions-read-aloud) a miss gives a nudge,
 * never the answer, and the reader tries again until it is right; the
 * explanation waits for the right answer.
 */
export function QuestionCard({
  quiz,
  question,
  number,
  refPanel,
  onAnswer,
  keys = false,
  bare = false,
  lively = true,
  retry = false,
  missActions,
  showing,
  count,
  className,
}: {
  quiz: Pick<QuizView, "id" | "book" | "idea" | "dive" | "session">;
  question: QuestionView;
  number?: number;
  refPanel?: ReactNode;
  onAnswer?: (correct: boolean) => void;
  /** Number and letter keys pick a choice while this card shows (one question
   * at a time, not a page of them). */
  keys?: boolean;
  /** No frame of its own, the question in the reading face: for a question
   * that already sits on a card (a Path session). */
  bare?: boolean;
  /** A small, quick motion as the answer is marked (on by default, Rob,
   * 2026-12-13: every multiple-choice question). */
  lively?: boolean;
  /** A miss is a nudge and another try, not the answer. */
  retry?: boolean;
  /** Beside Try again after a miss: another way to put it right. */
  missActions?: ReactNode;
  /** Whether this is the one question showing (one at a time). */
  showing?: boolean;
  /** "1-of-3": its place in a page of questions, said before it. */
  count?: string;
  className?: string;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  // with retry: the choices tried and missed, and the line said to the last
  const [tried, setTried] = useState<number[]>([]);
  const [line, setLine] = useState(0);
  const feedback = useRef<HTMLDivElement>(null);
  const promptId = useId();
  const answered = picked !== null;
  const correct = picked === question.answer;
  const group = useRef<HTMLDivElement>(null);
  useChoiceKeys(group, question.choices.length, choose, keys && !answered);
  const pickedAloud = useAskable(group, {
    id: `${quiz.id}/${question.id}`,
    solved: answered && correct,
    current: showing,
    count,
  });

  function choose(i: number) {
    if (answered || tried.includes(i)) return;
    setPicked(i);
    const ok = i === question.answer;
    if (retry) {
      const said = ok ? nextRight() : nextNudge();
      setLine(said);
      if (!ok) setTried((t) => [...t, i]);
      pickedAloud(ok, said);
    }
    recordQuizAnswer({
      quiz: quiz.id,
      q: question.id,
      ...(quiz.book ? { book: quiz.book } : {}),
      ...(quiz.idea ? { idea: quiz.idea } : {}),
      ...(quiz.dive ? { dive: quiz.dive } : {}),
      ...(quiz.session ? { session: quiz.session } : {}),
      choice: i,
      correct: ok,
    });
    onAnswer?.(ok);
    // The pressed button is disabled now; keep keyboard users in place.
    requestAnimationFrame(() => feedback.current?.focus());
  }

  const stateOf = (i: number): ChoiceState => {
    if (tried.includes(i)) return "incorrect";
    if (!answered) return "idle";
    if (i === picked) return correct ? "correct" : "incorrect";
    if (i === question.answer && !retry) return "revealed";
    return "idle";
  };

  return (
    <div
      ref={group}
      role="group"
      aria-labelledby={promptId}
      className={cn(!bare && cn(PANEL_RAISED, "p-5"), className)}
    >
      <p
        id={promptId}
        className={
          bare
            ? "font-reading text-[1.3125rem] leading-snug text-pretty"
            : "font-ui text-base leading-snug font-medium"
        }
      >
        {number !== undefined && (
          <span className="mr-2 text-ink-muted tabular-nums">{number}.</span>
        )}
        <span data-prompt>{question.prompt}</span>
      </p>
      <ul className={cn("space-y-2", bare ? "mt-5" : "mt-4")}>
        {question.choices.map((c, i) => (
          <li key={i}>
            <button
              type="button"
              disabled={answered || tried.includes(i)}
              onClick={() => choose(i)}
              className="block w-full cursor-pointer rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-default"
            >
              <QuizChoice
                label={c}
                letter={LETTERS[i]}
                state={stateOf(i)}
                lively={lively}
              />
            </button>
          </li>
        ))}
      </ul>
      <div
        ref={feedback}
        tabIndex={-1}
        aria-live="polite"
        className="outline-none"
      >
        {answered && !correct && retry && (
          <div className="mt-4 border-t border-rule pt-4 font-ui">
            <Nudge line={line} />
            <div className="mt-3 flex flex-wrap gap-2">
              {missActions}
              <Button
                variant={missActions ? "secondary" : "primary"}
                onClick={() => {
                  setPicked(null);
                  // the pressed button goes: keyboard users go to the choices
                  requestAnimationFrame(() =>
                    group.current
                      ?.querySelector<HTMLElement>("button:not(:disabled)")
                      ?.focus(),
                  );
                }}
              >
                <RotateCcw aria-hidden className="size-4" />
                Try again
              </Button>
            </div>
          </div>
        )}
        {answered && (correct || !retry) && (
          <div className="mt-4 border-t border-rule pt-4 font-ui">
            <p data-said-line className="text-sm font-semibold">
              {!correct ? NOT_QUITE : retry ? RIGHT[line] : "That's right."}
            </p>
            <p data-why className="mt-1 text-base leading-relaxed">
              {question.explanation}
            </p>
            {question.refLabel && (
              <p className="mt-2 text-sm text-ink-muted">
                See {question.refLabel}
              </p>
            )}
            {refPanel && <div className="mt-3">{refPanel}</div>}
          </div>
        )}
      </div>
    </div>
  );
}

/** After a miss: a nudge from the shared pool, said as it is shown
 * (questions-read-aloud, mock A). It never gives the answer. */
export function Nudge({ line }: { line: number }) {
  return (
    <>
      <p data-said-line className="text-sm font-semibold">
        {NOT_QUITE}
      </p>
      <p data-said-line className="mt-1 text-base leading-relaxed">
        {NUDGES[line]}
      </p>
    </>
  );
}

/**
 * A whole quiz: every question on the page, a score when all are answered and
 * a "Try again" that starts a fresh attempt. The stored score is the latest
 * answer to each question, so it follows the reader across visits. A dive's
 * questions are tried until right, and its score counts the first tries.
 */
export function Quiz({
  quiz,
  title,
  intro,
  refPanels = {},
  headingId,
  headingLevel: H = "h2",
}: {
  quiz: QuizView;
  title: string;
  intro?: string;
  refPanels?: Record<string, ReactNode>;
  headingId: string;
  /** h3 when the quiz sits in a section with its own h2 (a Path session step). */
  headingLevel?: "h2" | "h3";
}) {
  const progress = useProgress();
  const [attempt, setAttempt] = useState(0);
  // the first try at each question, and the ones finished with
  const [results, setResults] = useState<Record<string, boolean>>({});
  const [over, setOver] = useState<string[]>([]);
  const retry = !!quiz.dive;
  const total = quiz.questions.length;
  const done = over.length;
  const right = Object.values(results).filter(Boolean).length;
  const stored = progress
    ? quizScore(
        progress,
        quiz.id,
        quiz.questions.map((q) => q.id),
      )
    : null;

  return (
    <section aria-labelledby={headingId} className="max-w-3xl">
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <H id={headingId} className="type-headline-s">
          {title}
        </H>
        {stored && stored.answered > 0 && !Object.keys(results).length && (
          <p className="font-ui text-sm text-ink-muted">
            Your score: {stored.correct} of {stored.total}
          </p>
        )}
      </header>
      {intro && (
        <p className="mt-1 font-ui text-[0.9375rem] text-ink-muted">{intro}</p>
      )}
      <ol className="mt-5 space-y-4" key={attempt}>
        {quiz.questions.map((q, i) => (
          <li key={q.id}>
            <QuestionCard
              quiz={quiz}
              question={q}
              number={i + 1}
              refPanel={refPanels[q.id]}
              retry={retry}
              count={`${i + 1}-of-${total}`}
              onAnswer={(ok) => {
                setResults((r) => ({ [q.id]: ok, ...r }));
                if (ok || !retry) setOver((o) => [...o, q.id]);
              }}
            />
          </li>
        ))}
      </ol>
      {done === total && (
        <div
          className={cn(
            PANEL_RAISED,
            "mt-5 flex flex-wrap items-center gap-4 p-5",
          )}
        >
          <p className="font-ui text-base" role="status">
            <span className="font-semibold">
              You got {right} of {total}
              {retry && right < total ? " first time" : ""}.
            </span>{" "}
            {right === total
              ? "Every one right."
              : "The ones you missed come back tomorrow, so they stick."}
          </p>
          <Button
            className="ml-auto"
            onClick={() => {
              setResults({});
              setOver([]);
              setAttempt((a) => a + 1);
            }}
          >
            Try again
          </Button>
        </div>
      )}
    </section>
  );
}
