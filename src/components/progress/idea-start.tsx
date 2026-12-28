"use client";

import Link from "@/components/myrtle/link";
import { ArrowRight, Check } from "lucide-react";
import type { ReactNode } from "react";
import { useProgress } from "@/lib/progress/hooks";
import { collectedCards, type CatalogBook } from "@/lib/progress/rules";
import { cn } from "@/lib/cn";
import { buttonClass } from "@/components/myrtle/button";

/**
 * The idea page's call to begin: where the reader stands with this idea
 * (read, questions answered, card collected) and the page's one filled button
 * into the deck, where the card is earned. Before progress
 * loads, or for a newcomer, it is simply the button. Reads and answers count
 * from anywhere, the book's pages or a path, as the card itself does.
 */
export function IdeaStart({
  idea,
  href,
  catalog,
  quiz,
  children,
}: {
  idea: string;
  /** What sits beside the button (Print). */
  children?: ReactNode;
  href: string;
  catalog?: CatalogBook;
  quiz?: { id: string; questions: string[] };
}) {
  const progress = useProgress();
  const read = !!progress?.reads.some((r) => r.idea === idea);
  // the latest answer to each question, wherever it was given
  const latest = new Map<string, boolean>();
  for (const a of [...(progress?.answers ?? [])].sort((x, y) => x.at - y.at))
    if (a.quiz === quiz?.id) latest.set(a.q, a.correct);
  const answered = quiz
    ? quiz.questions.filter((q) => latest.has(q)).length
    : 0;
  const right = quiz ? quiz.questions.filter((q) => latest.get(q)).length : 0;
  const collected =
    !!progress &&
    !!catalog &&
    collectedCards(progress, { books: [catalog] }).some((c) => c.idea === idea);
  const begun = read || answered > 0;

  const label = collected
    ? "Read it again"
    : begun
      ? "Pick up where you left off"
      : "Start this idea";

  return (
    <div className="font-ui">
      {begun && (
        <ul
          aria-label="Your progress"
          className="mb-(--space-4) flex flex-wrap gap-2 text-sm"
        >
          <Mark done={read}>{read ? "Read" : "Not read yet"}</Mark>
          {quiz && (
            <Mark done={answered === quiz.questions.length}>
              {answered === 0
                ? `${quiz.questions.length} questions to answer`
                : `${right} of ${quiz.questions.length} questions right`}
            </Mark>
          )}
          {catalog?.cards?.some((c) => c.idea === idea) && (
            <Mark done={collected}>
              {collected ? "Card collected" : "Card not collected yet"}
            </Mark>
          )}
        </ul>
      )}
      <div className="flex flex-wrap gap-(--space-3)">
        <Link href={href} className={cn(buttonClass("primary"), "group")}>
          {label}
          <ArrowRight
            aria-hidden
            className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
          />
        </Link>
        {children}
      </div>
    </div>
  );
}

function Mark({ done, children }: { done: boolean; children: string }) {
  return (
    <li
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1",
        done ? "border-ink text-ink" : "border-rule text-ink-muted",
      )}
    >
      {done && <Check aria-hidden className="size-3.5" strokeWidth={3} />}
      {children}
    </li>
  );
}
