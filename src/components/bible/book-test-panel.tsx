"use client";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Lock } from "lucide-react";
import { useProgress } from "@/lib/progress/hooks";
import {
  bookTestStanding,
  TIER_LABEL,
  type ChapterQuizRef,
} from "@/lib/progress/chapters";
import { ChapterStart } from "./chapter-grid";
import { cn } from "@/lib/cn";

/**
 * The book test as the overview page's close (Rob, 2026-12-08: "the test
 * button is weak", then "add a sketch background ... its very heavy"): a
 * paper band over the book's sketch with the test named large, how far the
 * reader is toward it (the chapter questions answered, as a bar), and one
 * strong button, into the test once it opens, else on to the next chapter.
 * The award stays a word until its art is designed.
 */
export function BookTestPanel({
  book,
  osis,
  title,
  chapters,
  sketch,
  id,
  className,
}: {
  id?: string;
  /** The book's sketch, faint behind; gone with AI art off. */
  sketch?: string;
  book: string;
  osis: string;
  title: string;
  chapters: ChapterQuizRef[];
  className?: string;
}) {
  const progress = useProgress();
  const s = progress ? bookTestStanding(progress, book, chapters) : null;
  const q = s?.questions ?? { answered: 0, total: 0 };
  const share = q.total ? q.answered / q.total : 0;
  const BUTTON =
    "inline-flex min-h-12 items-center gap-2 rounded-full bg-ink px-6 font-ui font-medium text-on-ink shadow-raised transition-colors hover:bg-ink/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

  return (
    <section
      id={id}
      aria-labelledby="book-test-title"
      className={cn(
        "relative isolate scroll-mt-28 overflow-hidden rounded-lg border border-rule bg-surface-raised px-(--space-5) py-(--space-6) text-ink shadow-raised md:px-(--space-7)",
        className,
      )}
    >
      {sketch && (
        <div
          aria-hidden
          className="absolute inset-0 -z-10 opacity-45 mask-l-from-20% mask-l-to-75% max-md:mask-t-from-10% max-md:mask-l-from-0% dark:opacity-15 [html[data-ai-art=off]_&]:hidden"
        >
          {/* the panel spans the page's 1200px container; on a phone it is tall, so the crop is wider than the screen */}
          <Image
            src={sketch}
            alt=""
            fill
            sizes="(min-width: 75rem) 75rem, max(100vw, 45rem)"
            className="object-cover object-[center_40%]"
          />
        </div>
      )}
      <div className="grid grid-cols-1 items-center gap-(--space-5) md:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <p className="type-kicker text-ink">
            {s?.open ? "Ready when you are" : "The last step"}
          </p>
          <h2
            id="book-test-title"
            className="mt-(--space-1) font-read text-4xl text-balance md:text-5xl"
          >
            The {title} test
          </h2>
          <p className="mt-(--space-2) max-w-[52ch] font-read text-read-0 leading-read text-pretty text-ink">
            {chapters.length} chapters, one test: questions drawn from the whole
            book. It opens once every chapter&rsquo;s questions are answered.
          </p>
          {s && (
            <div className="mt-(--space-4) max-w-md font-ui text-sm">
              <div className="flex justify-between gap-4 text-ink-muted tabular-nums">
                <span>
                  {q.answered} of {q.total} chapter questions answered
                </span>
                {s.best && (
                  <span className="inline-flex items-center gap-1">
                    <Check aria-hidden className="size-3.5" strokeWidth={3} />
                    Best {s.best.right} of {s.best.total}
                    {s.tier && ` · ${TIER_LABEL[s.tier]}`}
                  </span>
                )}
              </div>
              <div
                role="progressbar"
                aria-label="Chapter questions answered"
                aria-valuemin={0}
                aria-valuemax={q.total}
                aria-valuenow={q.answered}
                className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink/10"
              >
                <div
                  className="h-full rounded-full bg-gilt"
                  style={{ width: `${Math.max(share * 100, 2)}%` }}
                />
              </div>
            </div>
          )}
        </div>
        <div className="flex flex-col items-start gap-2 md:items-end">
          {s?.open ? (
            <Link href={`/read/${book}/test`} className={BUTTON}>
              {s.best ? "Take a fresh test" : "Take the test"}
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5 font-ui text-sm text-ink-muted">
                <Lock aria-hidden className="size-3.5" />
                Not open yet
              </span>
              <ChapterStart osis={osis} className={BUTTON} />
            </>
          )}
        </div>
      </div>
    </section>
  );
}
