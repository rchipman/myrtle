"use client";
import { cn } from "@/lib/cn";
import { Check } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { useProgress, useReadCredit } from "@/lib/progress/hooks";
import {
  bookProgress,
  quizScore,
  type CatalogBook,
} from "@/lib/progress/rules";
import { recordView } from "@/lib/progress/store";
import type { ViewRecord } from "@/lib/progress/model";

/** Remembers this page as the last one viewed (for "Pick up where you left off"). */
export function ViewRecorder(view: Omit<ViewRecord, "at">) {
  const { kind, id, title, href } = view;
  useEffect(() => {
    recordView({ kind, id, title, href });
  }, [kind, id, title, href]);
  return null;
}

/**
 * Wraps a key idea's text. Credits the read once the idea has been on screen,
 * in a visible and focused tab, for the credit time (see useReadCredit).
 */
export function ReadTracker({
  idea,
  book,
  session,
  children,
}: {
  idea: string;
  book: string;
  /** Inside a Path session: the read counts for the session, not the book. */
  session?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useReadCredit(ref, idea, book, session);
  return <div ref={ref}>{children}</div>;
}

/** A quiet "Read" mark for an idea the reader has been credited for (in this
 * session, if one is named; otherwise on the book's own pages). Nothing otherwise. */
export function ReadMark({
  idea,
  session,
}: {
  idea: string;
  session?: string;
}) {
  const progress = useProgress();
  if (!progress?.reads.some((r) => r.idea === idea && r.session === session))
    return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-rule-strong px-2 py-0.5 font-ui text-[0.6875rem] font-semibold tracking-[0.08em] text-ink uppercase">
      <Check aria-hidden className="size-3" strokeWidth={3} />
      Read
    </span>
  );
}

/** Under an idea card on the book page: read, and the idea quiz score if taken. */
export function IdeaStatus({
  idea,
  quiz,
}: {
  idea: string;
  quiz?: { id: string; questions: string[] };
}) {
  const progress = useProgress();
  if (!progress) return null;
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

/** The reader's progress through one book, for the top of its page. */
export function BookProgressLine({
  book,
  className = "mt-5 max-w-md",
}: {
  book: CatalogBook;
  className?: string;
}) {
  const progress = useProgress();
  if (!progress) return null;
  const [p] = bookProgress(progress, { books: [book] });
  if (p.ideasRead === 0 && p.mastered === 0) return null;
  return (
    <div className={cn("font-ui", className)}>
      <p className="flex justify-between text-sm">
        <span>
          {p.ideasRead} of {p.ideasTotal} ideas read
        </span>
        {p.questionsTotal > 0 && (
          <span className="text-ink-muted">Quiz mastery {p.mastery}%</span>
        )}
      </p>
      <div
        role="progressbar"
        aria-label={`${book.title}: ideas read`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={p.percent}
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-rule"
      >
        <div className="h-full bg-ink" style={{ width: `${p.percent}%` }} />
      </div>
    </div>
  );
}
