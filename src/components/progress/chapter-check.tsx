"use client";
/**
 * A chapter's questions (Rob, 2026-12-07: "hide the questions and have them
 * be given one at a time optionally (unless its in scholar mode)"). In
 * Scholar they gate the chapter, so the whole quiz stands at the end as
 * before. In Explorer they wait behind a small card and come one at a time,
 * the ones not yet right first, for as long as the reader wants.
 */
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Button } from "@/components/myrtle/button";
import { useProgress } from "@/lib/progress/hooks";
import {
  chaptersRead,
  latestRight,
  quizScore,
  readerMode,
} from "@/lib/progress/rules";
import { OPEN_CHECK } from "@/lib/chapter-finish";
import { useReaderName } from "@/lib/prefs";
import { QuestionCard, Quiz, type QuizView } from "./quiz";

export function ChapterCheck({
  quiz,
  title,
  book,
  chapter,
}: {
  quiz: QuizView;
  /** The chapter: "Genesis 12". */
  title: string;
  /** The book's slug and the chapter, as its read mark names them. */
  book: string;
  chapter: number;
}) {
  const progress = useProgress();
  const name = useReaderName();
  // "OK, Rob, let's see what you learned." Only before the questions, never on an answer.
  const hello = name ? `OK, ${name}, let’s see what you learned. ` : "";
  const box = useRef<HTMLElement>(null);
  /** The questions in the order asked, fixed when the reader starts. */
  const [order, setOrder] = useState<string[] | null>(null);
  const [at, setAt] = useState(0);
  const [results, setResults] = useState<Record<string, boolean>>({});

  const ids = quiz.questions.map((q) => q.id);
  const stored = progress ? quizScore(progress, quiz.id, ids) : null;

  function start() {
    const right = progress ? latestRight(progress, quiz.id) : new Set();
    setOrder([
      ...ids.filter((id) => !right.has(id)),
      ...ids.filter((id) => right.has(id)),
    ]);
    setAt(0);
    setResults({});
  }
  const begin = useEffectEvent(start);

  useEffect(() => {
    const open = () => {
      begin();
      requestAnimationFrame(() =>
        box.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
    };
    window.addEventListener(OPEN_CHECK, open);
    return () => window.removeEventListener(OPEN_CHECK, open);
  }, []);

  if (progress && readerMode(progress) === "scholar")
    return (
      <div className="mt-6 border-t border-rule pt-6">
        <Quiz
          quiz={quiz}
          title={`Check ${title}`}
          intro={`${hello}A few questions on what you’ve just read. Get them all right to pass the chapter.`}
          headingId="chapter-check"
        />
      </div>
    );

  const total = ids.length;
  const id = order?.[at];
  const question = quiz.questions.find((q) => q.id === id);
  const answered = id !== undefined && id in results;
  const asked = Object.keys(results).length;
  const right = Object.values(results).filter(Boolean).length;
  // the card's one filled pill is Mark read until the chapter is read, then this
  const marked = progress && chaptersRead(progress).get(book)?.has(chapter);
  const allRight = stored && stored.correct === stored.total;

  return (
    <section
      ref={box}
      aria-labelledby="chapter-check"
      // inside the chapter's end card (chapter-done.tsx), below a rule
      className="mt-6 scroll-mt-20 border-t border-rule pt-6 font-ui"
    >
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="chapter-check" className="type-headline-s">
          Check yourself
        </h2>
        {order && (
          <p className="text-sm text-ink-muted tabular-nums">
            {Math.min(at + 1, total)} of {total}
          </p>
        )}
      </header>
      {!order ? (
        <>
          <p className="mt-1 text-[0.9375rem] text-ink-muted">
            {allRight
              ? `You’ve answered all ${total} questions on ${title} right. Try them again any time.`
              : `${hello}${total} questions on ${title}, one at a time. Stop whenever you like.`}
          </p>
          <Button
            variant={marked ? "primary" : "secondary"}
            className="mt-4"
            onClick={start}
          >
            {allRight ? "Ask me again" : "Try a question"}
          </Button>
        </>
      ) : question ? (
        <>
          <QuestionCard
            key={question.id}
            quiz={quiz}
            question={question}
            keys
            className="mt-4"
            onAnswer={(ok) => setResults((r) => ({ ...r, [question.id]: ok }))}
          />
          {answered && (
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <Button variant="secondary" onClick={() => setAt(total)}>
                Stop here
              </Button>
              {at + 1 < total && (
                <Button onClick={() => setAt(at + 1)}>Next question</Button>
              )}
              {at + 1 === total && (
                <Button onClick={() => setAt(total)}>See how you did</Button>
              )}
            </div>
          )}
        </>
      ) : (
        <div className="mt-2 flex flex-wrap items-center gap-4" role="status">
          <p className="text-base">
            You got {right} of {asked}.{" "}
            {asked > right
              ? "The ones you missed come back tomorrow, so they stick."
              : ""}
          </p>
          <Button className="ml-auto" onClick={() => setOrder(null)}>
            Done
          </Button>
        </div>
      )}
    </section>
  );
}
