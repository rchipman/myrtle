"use client";

import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { useProgress } from "@/lib/progress/hooks";
import { collectedCards, type CatalogBook } from "@/lib/progress/rules";
import { cn } from "@/lib/cn";

/**
 * The idea page's call to begin (Rob, 2026-12-08: the page shows highlights
 * and what to expect, "with a big CTA to start the idea in focus mode"):
 * where the reader stands with this idea (read, questions answered, card
 * collected) and one large button into the focus reading. Before progress
 * loads, or for a newcomer, it is simply the button. Reads and answers count
 * from anywhere, the book's pages or a path, as the card itself does.
 */
export function IdeaStart({
  idea,
  href,
  catalog,
  quiz,
  full,
}: {
  idea: string;
  /** Full width at every size, as in the idea page's start card. */
  full?: boolean;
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
      <Link
        href={href}
        className={cn(
          "group inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-full bg-ink px-8 text-lg font-medium text-on-ink shadow-raised transition-colors hover:bg-ink/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
          !full && "sm:w-auto",
        )}
      >
        {label}
        <ArrowRight
          aria-hidden
          className="size-5 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
        />
      </Link>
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
