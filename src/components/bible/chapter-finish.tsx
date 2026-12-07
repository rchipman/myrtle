"use client";
/**
 * The end of a chapter (Rob, 2026-12-07): hearing its reading to the end, or
 * reading it through, earns the chapter's award ("Listened", "Read
 * through"). Then what is left: the questions, if not all right yet (one at
 * a time, never required in Explorer), and the next chapter. With autoplay
 * on (a toggle on the player), the player itself counts down to the next
 * chapter (read-along.tsx), and this card sits above it. An award already
 * earned is not celebrated twice; the card just offers what's next.
 */
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpenCheck, Headphones, X } from "lucide-react";
import { Button } from "@/components/myrtle/button";
import { cn } from "@/lib/cn";
import {
  CHAPTER_FINISHED,
  IDLE_MS,
  OPEN_CHECK,
  readingTime,
  type ChapterFinished,
} from "@/lib/chapter-finish";
import { getProgress, markChapter } from "@/lib/progress/store";
import { XP, chapterWays, quizScore } from "@/lib/progress/rules";
import type { ChapterWay } from "@/lib/progress/model";

type Finish = {
  how: ChapterWay;
  /** First time this way: the award is new. */
  fresh: boolean;
  /** First time finished at all: the chapter's XP. */
  xp: boolean;
  /** Questions not all right yet. */
  ask: boolean;
  /** The player is counting down to the next chapter: the card sits above
   * it, and the next chapter needs no button. */
  carrying: boolean;
};

export function ChapterFinish({
  book,
  chapter,
  title,
  words,
  next,
  quiz,
}: {
  book: string;
  chapter: number;
  title: string;
  /** The chapter's words, for how long reading it through takes. */
  words: number;
  next?: { href: string; label: string };
  quiz?: { id: string; questions: string[] };
}) {
  const router = useRouter();
  const [finish, setFinish] = useState<Finish | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const done = useRef(false);

  const complete = useEffectEvent((how: ChapterWay, carrying = false) => {
    if (done.current) return;
    done.current = true;
    const fresh = !chapterWays(getProgress(), book, chapter).has(how);
    // XP once per chapter, even if it was unmarked since (xpBreakdown)
    const xp = !getProgress().chapters.some(
      (c) => c.book === book && c.chapter === chapter && c.how?.length,
    );
    markChapter(book, chapter, true, Date.now(), how);
    const score = quiz && quizScore(getProgress(), quiz.id, quiz.questions);
    setFinish({
      how,
      fresh,
      xp,
      ask: !!score && score.correct < score.total,
      carrying,
    });
  });

  // heard to the end (the player says so)
  useEffect(() => {
    const on = (e: Event) => {
      const { how, counted, carrying } = (e as CustomEvent<ChapterFinished>)
        .detail;
      if (counted !== false && !done.current) complete(how, carrying);
    };
    window.addEventListener(CHAPTER_FINISHED, on);
    return () => window.removeEventListener(CHAPTER_FINISHED, on);
  }, []);

  // read through: the end reached, and time enough spent reading
  useEffect(() => {
    const need = readingTime(words);
    let spent = 0;
    let seenEnd = false;
    let active = Date.now();
    const stir = () => (active = Date.now());
    const kinds = ["scroll", "keydown", "pointerdown", "pointermove", "wheel"];
    for (const k of kinds) window.addEventListener(k, stir, { passive: true });
    const watch = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) seenEnd = true;
    });
    if (end.current) watch.observe(end.current);
    const id = setInterval(() => {
      // listening is its own way to finish: don't count it twice
      const playing = [...document.querySelectorAll("audio")].some(
        (a) => !a.paused,
      );
      if (
        playing ||
        document.visibilityState !== "visible" ||
        !document.hasFocus() ||
        Date.now() - active > IDLE_MS
      )
        return;
      spent += 1000;
      if (seenEnd && spent >= need) complete("read");
    }, 1000);
    return () => {
      clearInterval(id);
      watch.disconnect();
      for (const k of kinds) window.removeEventListener(k, stir);
    };
  }, [words]);

  function goNext() {
    if (!next) return;
    // the page left stays mounted, hidden, for going back: leave it closed
    setFinish(null);
    router.push(next.href);
  }

  useEffect(() => {
    if (!finish) return;
    const key = (e: KeyboardEvent) => {
      // while the player counts down, Escape is its to stop
      if (e.key === "Escape" && !finish.carrying) setFinish(null);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [finish]);

  const Icon = finish?.how === "listened" ? Headphones : BookOpenCheck;
  const award = finish?.how === "listened" ? "Listened" : "Read through";
  return (
    <>
      <div ref={end} aria-hidden className="h-px" />
      {finish && (
        <div
          role="region"
          aria-label={`${title} finished`}
          className={cn(
            "fixed inset-x-0 z-40 mx-auto w-[min(100%-2rem,32rem)] rounded-xl border border-rule-strong bg-surface-raised p-4 font-ui text-ink shadow-raised",
            finish.carrying ? "bottom-36" : "bottom-20",
          )}
        >
          <div className="flex items-start gap-3">
            <span
              aria-hidden
              className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-sunken"
            >
              <Icon className="size-5" />
            </span>
            <div className="flex-1" role="status">
              {finish.fresh ? (
                <>
                  <p className="type-ui-label text-ink-muted">
                    Chapter award: {award}
                    {finish.xp && (
                      <span className="ml-2 text-ink tabular-nums">
                        +{XP.chapter} XP
                      </span>
                    )}
                  </p>
                  <p className="text-base font-semibold">
                    {finish.how === "listened"
                      ? `You listened to ${title}.`
                      : `You read ${title} through.`}
                  </p>
                </>
              ) : (
                <p className="text-base">
                  {finish.how === "listened"
                    ? `You've heard ${title} before.`
                    : `You've read ${title} before.`}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setFinish(null)}
              className="-m-1 grid size-9 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
            >
              <X aria-hidden className="size-4" />
              <span className="sr-only">Close</span>
            </button>
          </div>
          <div className="mt-3 flex flex-wrap justify-end gap-2">
            {finish.ask && (
              <Button
                variant="secondary"
                onClick={() => {
                  setFinish(null);
                  window.dispatchEvent(new Event(OPEN_CHECK));
                }}
              >
                Try a question
              </Button>
            )}
            {next && !finish.carrying && (
              <Button onClick={goNext}>Go to {next.label}</Button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
