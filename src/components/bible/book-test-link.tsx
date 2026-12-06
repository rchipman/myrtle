"use client";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useProgress } from "@/lib/progress/hooks";
import {
  bookTestStanding,
  TIER_LABEL,
  type ChapterQuizRef,
} from "@/lib/progress/chapters";
import { cn } from "@/lib/cn";

/**
 * The way to a book's test, under its chapter grid: how many chapter
 * questions are answered until it opens, then the best score and the
 * bookmark tier it has earned (a label until the tier art is designed).
 */
export function BookTestLink({
  book,
  title,
  chapters,
  className,
}: {
  book: string;
  title: string;
  chapters: ChapterQuizRef[];
  className?: string;
}) {
  const progress = useProgress();
  if (!progress) return <div className={cn("min-h-10", className)} />;
  const s = bookTestStanding(progress, book, chapters);
  const q = s.questions;
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg border border-rule px-4 py-3 font-ui text-sm",
        className,
      )}
    >
      <span>
        <span className="font-medium text-ink">The {title} test</span>
        <span className="block text-xs text-ink-muted tabular-nums">
          {!s.open
            ? `Opens when every chapter's questions are answered: ${q.answered} of ${q.total}`
            : s.best
              ? `Best ${s.best.right} of ${s.best.total}${s.tier ? ` · ${TIER_LABEL[s.tier]} bookmark` : ""}`
              : "Ready when you are"}
        </span>
      </span>
      {s.open && (
        <Link
          href={`/read/${book}/test`}
          className="inline-flex items-center gap-1 text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
        >
          {s.best ? "Take a fresh test" : "Take the test"}
          <ArrowRight aria-hidden className="size-4" />
        </Link>
      )}
    </div>
  );
}
