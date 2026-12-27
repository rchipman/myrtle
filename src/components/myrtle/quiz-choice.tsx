import { Check, Circle, CircleDot, X } from "lucide-react";
import { cn } from "@/lib/cn";

export type ChoiceState =
  "idle" | "selected" | "correct" | "incorrect" | "revealed";

/**
 * Quiz answer states without color: icon, fill and weight carry the meaning.
 *  correct  → filled ink with a check; incorrect → dashed and quiet with a cross (no strike-through: mistakes are part of learning);
 *  revealed → the right answer shown (outlined check) after a miss.
 * While the narrator reads it the row is lit (.lit-row, data-reading set by
 * lib/question-reader), which says nothing about the answer.
 */
export function QuizChoice({
  label,
  state,
  letter,
  lively = true,
}: {
  label: string;
  state: ChoiceState;
  letter: string;
  /** A small, quick motion as the answer is marked: on for every multiple-choice
   * question (Rob, 2026-12-13); off only for static specimens. */
  lively?: boolean;
}) {
  const icon = {
    idle: <Circle aria-hidden className="size-4 text-ink-faint" />,
    selected: <CircleDot aria-hidden className="size-4" />,
    correct: <Check aria-hidden className="size-4" strokeWidth={3} />,
    incorrect: <X aria-hidden className="size-4" strokeWidth={3} />,
    revealed: <Check aria-hidden className="size-4" strokeWidth={2.5} />,
  }[state];
  const srState = {
    idle: "",
    selected: " (selected)",
    correct: " — correct",
    incorrect: " — not the answer",
    revealed: " — the correct answer",
  }[state];
  return (
    <div
      data-state={state}
      className={cn(
        lively && "choice-lively",
        "lit-row flex items-center gap-3 rounded-lg border px-4 py-3 font-ui text-[0.9375rem]",
        state === "idle" && "border-rule bg-surface-raised",
        state === "selected" && "border-ink bg-surface-raised font-medium",
        state === "correct" && "border-ink bg-ink font-semibold text-on-ink",
        state === "incorrect" &&
          "border-dashed border-ink-muted bg-surface-raised text-ink-muted",
        state === "revealed" &&
          "border-2 border-ink bg-surface-raised font-semibold",
      )}
    >
      <span className="w-4 text-xs font-semibold opacity-70 no-underline">
        {letter}
      </span>
      <span className="flex-1" data-choice>
        {label}
        <span className="sr-only">{srState}</span>
      </span>
      {icon}
    </div>
  );
}
