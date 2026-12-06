"use client";
import Link from "next/link";
import { Check } from "lucide-react";
import { Button } from "@/components/myrtle/button";
import { Reflection } from "@/components/path/session-parts";
import { useProgress } from "@/lib/progress/hooks";
import {
  bookProgress,
  bookReflectionKey,
  chaptersRead,
  type CatalogBook,
} from "@/lib/progress/rules";
import { markChapter } from "@/lib/progress/store";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/cn";

export type ChapterDoneProps = {
  /** The book's slug ("1-samuel"), as chapter marks and its award name it. */
  book: string;
  name: string;
  chapter: number;
  chapters: number;
  /** Myrtle's key ideas and quizzes for the book, where it has written it. */
  written?: CatalogBook;
  /** The book's award, where it shows: its title and closing question. */
  award?: { title: string; reflect: string };
};

const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;

/**
 * The foot of a chapter: mark it read (or undo), how far through the book
 * the reader is, and, once every chapter is read, what's left for the book's
 * award: its key ideas and quizzes where Myrtle has them, then one closing
 * reflection. Nothing shows until the browser's progress has loaded.
 */
export function ChapterDone(p: ChapterDoneProps) {
  const progress = useProgress();
  if (!progress) return <div className="min-h-11" />;
  const read = chaptersRead(progress).get(p.book) ?? new Set<number>();
  const here = read.has(p.chapter);
  const count = [...read].filter((c) => c >= 1 && c <= p.chapters).length;
  const all = count === p.chapters;
  const title = `${p.name} ${p.chapter}`;
  const w = p.written
    ? bookProgress(progress, { books: [p.written] })[0]
    : undefined;
  const ideasLeft = w ? w.ideasTotal - w.ideasRead : 0;
  const questionsLeft = w ? w.questionsTotal - w.mastered : 0;
  const note = progress.reflections.find(
    (r) => r.session === bookReflectionKey(p.book),
  );
  const earned =
    all && ideasLeft === 0 && questionsLeft === 0 && !!note?.text.trim();

  return (
    <section aria-label={`Reading ${p.name}`} className="mt-10">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button
          type="button"
          variant={here ? "secondary" : "primary"}
          aria-pressed={here}
          onClick={() => markChapter(p.book, p.chapter, !here)}
        >
          {here && <Check aria-hidden className="size-4" strokeWidth={2.5} />}
          {here ? `${title} read` : `Mark ${title} read`}
        </Button>
        <p className="type-ui-caption text-ink-muted tabular-nums">
          {all
            ? p.chapters === 1
              ? `You've read ${p.name}.`
              : `All ${p.chapters} chapters of ${p.name} read.`
            : `${count} of ${plural(p.chapters, "chapter")} of ${p.name} read.`}
          {here && " Tap again to unmark."}
        </p>
      </div>
      {all && p.award && (
        <div className={cn(CARD, "mt-6")}>
          <p className="type-ui-overline text-ink-muted">
            {earned ? "Award earned" : `Finishing ${p.name}`}
          </p>
          <h2 className="mt-1 font-reading text-xl leading-tight">
            {p.award.title}
          </h2>
          {earned ? (
            <p className="mt-2 font-ui text-sm">
              You&apos;ve finished {p.name}.{" "}
              <Link
                href="/journey#awards"
                className="underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
              >
                See it on your journey
              </Link>
              .
            </p>
          ) : (
            <ul className="mt-2 space-y-1 font-ui text-sm">
              <Step done>
                {p.chapters === 1
                  ? "Its chapter read"
                  : `All ${p.chapters} chapters read`}
              </Step>
              {w && w.ideasTotal > 0 && (
                <Step done={ideasLeft === 0}>
                  {ideasLeft === 0 ? (
                    "Every key idea read"
                  ) : (
                    <>
                      {plural(ideasLeft, "key idea")} still to read in{" "}
                      <Link
                        href={`/read/${p.book}`}
                        className="underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
                      >
                        {p.name}
                      </Link>
                    </>
                  )}
                </Step>
              )}
              {w && w.questionsTotal > 0 && (
                <Step done={questionsLeft === 0}>
                  {questionsLeft === 0
                    ? "Every quiz question answered right"
                    : `${plural(questionsLeft, "quiz question")} still to answer right`}
                </Step>
              )}
              <Step done={!!note?.text.trim()}>A closing reflection</Step>
            </ul>
          )}
          <div className="mt-6 border-t border-rule pt-6">
            <Reflection
              session={bookReflectionKey(p.book)}
              prompt={p.award.reflect}
            />
          </div>
        </div>
      )}
    </section>
  );
}

function Step({
  done = false,
  children,
}: {
  done?: boolean;
  children: React.ReactNode;
}) {
  return (
    <li className={cn("flex items-start gap-2", done && "text-ink-muted")}>
      <span
        aria-hidden
        className={cn(
          "mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full border",
          done ? "border-ink bg-ink text-on-ink" : "border-rule-strong",
        )}
      >
        {done && <Check className="size-3" strokeWidth={3} />}
      </span>
      <span>
        <span className="sr-only">{done ? "Done: " : "To do: "}</span>
        {children}
      </span>
    </li>
  );
}
