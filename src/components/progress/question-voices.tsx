"use client";
/**
 * The voices of a page's questions, handed down from the server page to
 * whatever card asks them (questions-read-aloud; the reading itself is
 * lib/question-reader).
 */
import type { ReactNode } from "react";
import { QuestionVoicesContext } from "@/lib/question-reader";
import type { QuestionVoices } from "@/lib/question-voices";

export function QuestionVoicesProvider({
  voices,
  children,
}: {
  voices?: QuestionVoices;
  children: ReactNode;
}) {
  return (
    <QuestionVoicesContext value={voices ?? null}>
      {children}
    </QuestionVoicesContext>
  );
}
