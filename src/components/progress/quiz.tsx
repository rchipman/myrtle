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
 * Each answer is recorded; the choices then lock for this attempt.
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
  className?: string;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const promptId = useId();
  const answered = picked !== null;
  const correct = picked === question.answer;
  const group = useRef<HTMLDivElement>(null);
  useChoiceKeys(group, question.choices.length, choose, keys && !answered);

  function choose(i: number) {
    if (answered) return;
    setPicked(i);
    const ok = i === question.answer;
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
    if (!answered) return "idle";
    if (i === picked) return correct ? "correct" : "incorrect";
    if (i === question.answer) return "revealed";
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
        {question.prompt}
      </p>
      <ul className={cn("space-y-2", bare ? "mt-5" : "mt-4")}>
        {question.choices.map((c, i) => (
          <li key={i}>
            <button
              type="button"
              disabled={answered}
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
        {answered && (
          <div className="mt-4 border-t border-rule pt-4 font-ui">
            <p className="text-sm font-semibold">
              {correct ? "That's right." : "Not quite."}
            </p>
            <p className="mt-1 text-[0.9375rem] leading-relaxed">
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

/**
 * A whole quiz: every question on the page, a score when all are answered and
 * a "Try again" that starts a fresh attempt. The stored score is the latest
 * answer to each question, so it follows the reader across visits.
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
  const [results, setResults] = useState<Record<string, boolean>>({});
  const total = quiz.questions.length;
  const done = Object.keys(results).length;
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
        {stored && stored.answered > 0 && done === 0 && (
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
              onAnswer={(ok) => setResults((r) => ({ ...r, [q.id]: ok }))}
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
              You got {right} of {total}.
            </span>{" "}
            {right === total
              ? "Every one right."
              : "The ones you missed come back tomorrow, so they stick."}
          </p>
          <Button
            className="ml-auto"
            onClick={() => {
              setResults({});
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
