"use client";

import { Check, FileText } from "lucide-react";
import { createContext, useContext, useMemo, type ReactNode } from "react";
import Link from "@/components/myrtle/link";
import { ReadMark } from "@/components/progress/reading";
import { useProgress } from "@/lib/progress/hooks";
import {
  collectedCards,
  quizScore,
  type CatalogBook,
} from "@/lib/progress/rules";

/**
 * The key ideas a reader has finished, on their book's page
 * (idea-links-open-deck, mock B). Finished means its card is held, the end of
 * the deck; opening an idea for a while is only read.
 */
const Finished = createContext<ReadonlySet<string>>(new Set());

export function FinishedIdeas({
  book,
  children,
}: {
  book?: CatalogBook;
  children: ReactNode;
}) {
  const progress = useProgress();
  const done = useMemo(
    () =>
      new Set(
        progress && book
          ? collectedCards(progress, { books: [book] }).map((c) => c.idea)
          : [],
      ),
    [progress, book],
  );
  return <Finished value={done}>{children}</Finished>;
}

const useFinished = (idea: string) => useContext(Finished).has(idea);

/** The ink tick on a finished idea's round picture. The words beside it say
 * Finished, so it is not read out twice. */
export function FinishedTick({ idea }: { idea: string }) {
  if (!useFinished(idea)) return null;
  return (
    <span
      aria-hidden
      className="absolute -right-1.5 -bottom-1 grid size-5 place-items-center rounded-full border-2 border-page bg-ink text-on-ink"
    >
      <Check className="size-3" strokeWidth={3} />
    </span>
  );
}

/** " · Finished", after a finished idea's passage. */
export function FinishedWord({ idea }: { idea: string }) {
  return useFinished(idea) ? " · Finished" : null;
}

/** A finished idea's way back to the whole of it on one page. */
export function OnePageLink({
  idea,
  href,
  title,
}: {
  idea: string;
  href: string;
  title: string;
}) {
  if (!useFinished(idea)) return null;
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 shrink-0 items-center gap-1.5 self-start type-ui-label whitespace-nowrap text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
    >
      <FileText aria-hidden className="size-4" />
      <span className="link-underline">Read on one page</span>
      <span className="sr-only">: {title}</span>
    </Link>
  );
}

/** Under an idea the reader has started: read, and the quiz score if taken.
 * A finished one says so in its caption instead. */
export function IdeaStatus({
  idea,
  quiz,
}: {
  idea: string;
  quiz?: { id: string; questions: string[] };
}) {
  const progress = useProgress();
  const finished = useFinished(idea);
  if (!progress || finished) return null;
  const read = progress.reads.some((r) => r.idea === idea && !r.session);
  const score = quiz ? quizScore(progress, quiz.id, quiz.questions) : null;
  const scored = score && score.answered > 0;
  if (!read && !scored) return null;
  return (
    <span className="mt-3 flex flex-wrap items-center gap-2 font-ui text-xs text-ink-muted">
      {read && <ReadMark idea={idea} />}
      {scored && (
        <span>
          Quiz {score.correct} of {score.total}
        </span>
      )}
    </span>
  );
}
