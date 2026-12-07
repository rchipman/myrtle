"use client";
import Link from "next/link";
import { BookOpenCheck, Check, Headphones } from "lucide-react";
import { Bookmark } from "@/components/myrtle/bookmark";
import { Button } from "@/components/myrtle/button";
import { Reflection } from "@/components/path/session-parts";
import { useProgress } from "@/lib/progress/hooks";
import {
  arcReflectionKey,
  bookReflectionKey,
  chapterWays,
  chaptersRead,
  reflectedSessions,
} from "@/lib/progress/rules";
import {
  bookTestStanding,
  TIER_LABEL,
  type ChapterQuizRef,
} from "@/lib/progress/chapters";
import { markChapter, markOpened } from "@/lib/progress/store";
import { useEffect, type ReactNode } from "react";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/cn";

/** One arc of a long book: its chapters, its bookmark's title and question. */
type Art = { src: string; focus: number };

export type ArcMark = {
  art?: Art;
  from: number;
  to: number;
  title: string;
  reflect: string;
};

export type ChapterDoneProps = {
  /** The book's slug ("1-samuel"), as chapter marks and bookmarks name it. */
  book: string;
  name: string;
  chapter: number;
  chapters: number;
  /** The book's bookmark: its title and closing question. */
  mark?: { title: string; reflect: string; art?: Art };
  /** Bookmarks for the book's arcs, in order, where it is long enough to have them. */
  arcs?: ArcMark[];
  /**
   * The book's chapter quizzes, when every chapter has one: its bookmark is
   * then earned by the chapter questions and the book test (chapters.ts).
   */
  test?: ChapterQuizRef[];
};

const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;

const LINK =
  "underline decoration-rule-strong underline-offset-4 hover:decoration-ink";

/**
 * The foot of a chapter: mark it read (or undo) and see how far through the
 * book, and through the arc this chapter belongs to, the reader is. When an
 * arc's chapters are all read, its bookmark asks for a short reflection;
 * when the whole book is read, the book's bookmark asks for a closing one.
 * Nothing shows until the browser's progress has loaded.
 */
export function ChapterDone({ arcs = [], test, ...p }: ChapterDoneProps) {
  const progress = useProgress();
  const { book, chapter } = p;
  useEffect(() => markOpened(book, chapter), [book, chapter]);
  if (!progress) return <div className="min-h-11" />;
  const read = chaptersRead(progress).get(p.book) ?? new Set<number>();
  const notes = reflectedSessions(progress);
  const readIn = (from: number, to: number) =>
    [...read].filter((c) => c >= from && c <= to).length;
  const here = read.has(p.chapter);
  const ways = chapterWays(progress, p.book, p.chapter);
  const count = readIn(1, p.chapters);
  const all = count === p.chapters;
  const title = `${p.name} ${p.chapter}`;
  const standing = test ? bookTestStanding(progress, p.book, test) : null;
  const bookKey = bookReflectionKey(p.book);
  const showBook = standing ? standing.open || all : all;

  const arc = arcs.find((a) => a.from <= p.chapter && p.chapter <= a.to);
  const arcLen = arc ? arc.to - arc.from + 1 : 0;
  const arcCount = arc ? readIn(arc.from, arc.to) : 0;
  const arcKey = arc ? arcReflectionKey(p.book, arc.from) : "";
  const arcDone = arc && arcCount === arcLen;
  // An arc's card waits at its last chapter, and anywhere in the arc until its
  // reflection is written, so finishing out of order still finds it.
  const showArc =
    arc && arcDone && (p.chapter === arc.to || !notes.has(arcKey));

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
            : `${count} of ${plural(p.chapters, "chapter")} of ${p.name} read`}
          {!all && arc && !arcDone
            ? `, ${arcCount} of ${arcLen} in ${arc.title}.`
            : !all && "."}
          {here && " Tap again to unmark."}
        </p>
      </div>
      {ways.size > 0 && (
        <ul aria-label={`Awards for ${title}`} className="mt-3 flex gap-2">
          {ways.has("listened") && (
            <Award icon={<Headphones aria-hidden className="size-3.5" />}>
              Listened
            </Award>
          )}
          {ways.has("read") && (
            <Award icon={<BookOpenCheck aria-hidden className="size-3.5" />}>
              Read through
            </Award>
          )}
        </ul>
      )}
      {showArc && (
        <MarkCard
          overline={
            notes.has(arcKey)
              ? "Bookmark earned"
              : `${p.name} ${arc.from}–${arc.to} read`
          }
          title={arc.title}
          art={arc.art}
          label={`${arc.from}–${arc.to}`}
          earned={notes.has(arcKey)}
          session={arcKey}
          reflect={arc.reflect}
          done={`You've read ${p.name} ${arc.from}–${arc.to}.`}
          todo="Write a short reflection to keep this bookmark."
        />
      )}
      {showBook && p.mark && standing && (
        <MarkCard
          overline={
            standing.tier && notes.has(bookKey)
              ? `${TIER_LABEL[standing.tier]} bookmark earned`
              : `Finishing ${p.name}`
          }
          title={p.mark.title}
          art={p.mark.art}
          label={p.name}
          earned={!!standing.tier && notes.has(bookKey)}
          session={bookKey}
          reflect={p.mark.reflect}
          done={
            <>
              You&apos;ve finished {p.name}.{" "}
              <TestLink book={p.book} name={p.name} retake />
            </>
          }
          todo={
            standing.tier ? (
              <>
                {TIER_LABEL[standing.tier]} earned. A closing reflection
                finishes the bookmark.
              </>
            ) : (
              <>
                Get four in five of the chapter questions right and score 80% or
                more on the {p.name} test to earn the bookmark: bronze at 80%,
                silver at 90%, gold at 100%.{" "}
                <TestLink book={p.book} name={p.name} />
              </>
            )
          }
        />
      )}
      {all && p.mark && !standing && (
        <MarkCard
          overline={
            notes.has(bookKey) ? "Bookmark earned" : `Finishing ${p.name}`
          }
          title={p.mark.title}
          art={p.mark.art}
          label={p.name}
          earned={notes.has(bookKey)}
          session={bookKey}
          reflect={p.mark.reflect}
          done={`You've finished ${p.name}.`}
          todo={`${
            p.chapters === 1
              ? "Its chapter is read."
              : `All ${p.chapters} chapters are read.`
          } A closing reflection finishes the bookmark.`}
        />
      )}
    </section>
  );
}

function MarkCard(c: {
  art?: Art;
  overline: string;
  title: string;
  label: string;
  earned: boolean;
  session: string;
  reflect: string;
  done: ReactNode;
  todo: ReactNode;
}) {
  return (
    <div className={cn(CARD, "mt-6 flex gap-4 sm:gap-5")}>
      <Bookmark
        size="md"
        label={c.label}
        fill={1}
        earned={c.earned}
        art={c.art}
      />
      <div className="min-w-0 flex-1">
        <p className="type-ui-overline text-ink-muted">{c.overline}</p>
        <h2 className="mt-1 font-reading text-xl leading-tight">{c.title}</h2>
        <p className="mt-2 font-ui text-sm">
          {c.earned ? (
            <>
              {c.done}{" "}
              <Link href="/journey#bookmarks" className={LINK}>
                See your bookmarks
              </Link>
              .
            </>
          ) : (
            c.todo
          )}
        </p>
        <div className="mt-5 border-t border-rule pt-5">
          <Reflection session={c.session} prompt={c.reflect} />
        </div>
      </div>
    </div>
  );
}

function TestLink({
  book,
  name,
  retake,
}: {
  book: string;
  name: string;
  retake?: boolean;
}) {
  return (
    <Link href={`/read/${book}/test`} className={LINK}>
      {retake ? `Retake the ${name} test` : `Take the ${name} test`}
    </Link>
  );
}

/** A chapter award: plain chips until Rob's award design lands. */
function Award({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="inline-flex h-7 items-center gap-1.5 rounded-pill border border-rule bg-surface-raised px-2.5 font-ui text-xs text-ink">
      {icon}
      {children}
    </li>
  );
}
