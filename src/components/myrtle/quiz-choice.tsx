import { Check, Circle, CircleDot, X } from "lucide-react";
import { cn } from "@/lib/cn";

export type ChoiceState =
  "idle" | "selected" | "correct" | "incorrect" | "revealed";

/**
 * Quiz answer states without color: icon, fill and weight carry the meaning.
 *  correct  → filled ink with a check; incorrect → struck through with a cross;
 *  revealed → the right answer shown (outlined check) after a miss.
 */
export function QuizChoice({
  label,
  state,
  letter,
}: {
  label: string;
  state: ChoiceState;
  letter: string;
}) {
  const icon = {
    idle: <Circle aria-hidden className="size-4 text-fg-subtle" />,
    selected: <CircleDot aria-hidden className="size-4" />,
    correct: <Check aria-hidden className="size-4" strokeWidth={3} />,
    incorrect: <X aria-hidden className="size-4" strokeWidth={3} />,
    revealed: <Check aria-hidden className="size-4" strokeWidth={2.5} />,
  }[state];
  const srState = {
    idle: "",
    selected: " (selected)",
    correct: " — correct",
    incorrect: " — incorrect",
    revealed: " — the correct answer",
  }[state];
  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-lg border px-4 py-3 font-sans text-[0.9375rem]",
        state === "idle" && "border-rule bg-surface",
        state === "selected" && "border-fg bg-surface-raised font-medium",
        state === "correct" &&
          "border-fill-strong bg-fill-strong font-semibold text-fg-inverse",
        state === "incorrect" &&
          "border-dashed border-fg-muted bg-surface text-fg-muted line-through decoration-1",
        state === "revealed" && "border-2 border-fg bg-surface font-semibold",
      )}
    >
      <span className="w-4 text-xs font-semibold opacity-70 no-underline">
        {letter}
      </span>
      <span className="flex-1">
        {label}
        <span className="sr-only">{srState}</span>
      </span>
      {icon}
    </div>
  );
}
