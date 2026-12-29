"use client";
/**
 * The Read page's desk: the book the reader was last in, with how far along
 * they are and where to pick up, and the other books they have started. A
 * new reader gets two places to start instead. Drawn only once progress has
 * loaded (it lives in the browser), so the server sends nothing here.
 */
import { ideaHref } from "@/lib/idea-href";
import Link from "@/components/myrtle/link";
import { useMemo } from "react";
import type { ShelfBook } from "@/lib/content/shelf";
import { useProgress } from "@/lib/progress/hooks";
import { bookSide, type ProgressState } from "@/lib/progress/model";
import { chaptersRead } from "@/lib/progress/rules";
import { bibleHref } from "@/lib/bible/bible-href";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/cn";
import { BookCover } from "./book-cover";
import { Jump, Meter, pickUp } from "./book-progress";

const START_HERE: Array<{ slug: string; why: string }> = [
  {
    slug: "genesis",
    why: "Where it all begins: creation, the first families, and the promise to Abraham that the rest of the Bible follows.",
  },
  {
    slug: "mark",
    why: "The shortest Gospel and the quickest read: the life of Jesus told fast, in about an hour and a half.",
  },
];

const openHref = (b: ShelfBook) =>
  b.id ? `/read/${b.id}` : bibleHref(b.osis, 1);

/** When the reader last touched each book: a card read, a chapter marked or opened. */
function lastTouched(state: ProgressState, books: ShelfBook[]) {
  const ideaBook = new Map(
    books.flatMap((b) => b.ideas.map((i) => [i.id, b.slug] as const)),
  );
  const at = new Map<string, number>();
  const touch = (slug: string | undefined, t: number) => {
    if (slug && t > (at.get(slug) ?? 0)) at.set(slug, t);
  };
  for (const r of bookSide(state).reads) touch(ideaBook.get(r.idea), r.at);
  for (const c of state.chapters) touch(c.book, c.at);
  for (const [k, t] of Object.entries(state.seen)) {
    const m = /^opened:([a-z0-9-]+):\d+$/.exec(k);
    if (m) touch(m[1], t);
  }
  return at;
}

export function ReadingDesk({ books }: { books: ShelfBook[] }) {
  const progress = useProgress();
  const recent = useMemo(() => {
    if (!progress) return null;
    const at = lastTouched(progress, books);
    return books
      .filter((b) => at.has(b.slug))
      .sort((x, y) => at.get(y.slug)! - at.get(x.slug)!);
  }, [progress, books]);
  if (!progress || !recent) return null;

  if (recent.length === 0) {
    const start = START_HERE.flatMap((s) => {
      const b = books.find((x) => x.slug === s.slug);
      return b ? [{ b, why: s.why }] : [];
    });
    return (
      <section aria-labelledby="desk" className="space-y-(--space-4)">
        <h2 id="desk" className="type-headline-s">
          Not sure where to start?
        </h2>
        <ul className="grid grid-cols-1 gap-(--space-4) sm:grid-cols-2">
          {start.map(({ b, why }) => (
            <li key={b.slug}>
              <Link
                href={openHref(b)}
                className={cn(
                  CARD,
                  "group block h-full hover:border-rule-strong focus-visible:outline-2 focus-visible:outline-focus",
                )}
              >
                <span className="flex gap-(--space-4)">
                  <BookCover
                    cover={b.cover}
                    sizes="96px"
                    className="h-32 w-24"
                  />
                  <span>
                    <span className="font-reading text-2xl font-medium group-hover:underline">
                      {b.name}
                    </span>
                    <span className="mt-(--space-2) block type-ui-body text-ink-muted">
                      {why}
                    </span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  const [current, ...others] = recent;
  return (
    <section aria-labelledby="desk" className="space-y-(--space-4)">
      <h2 id="desk" className="type-headline-s">
        Your reading desk
      </h2>
      <div className="grid grid-cols-1 gap-(--space-4) md:grid-cols-[3fr_2fr]">
        <Current b={current} progress={progress} />
        {others.length > 0 && (
          <div className={cn(CARD, "font-ui text-sm")}>
            <p className="type-kicker text-ink">Also started</p>
            <ul className="mt-(--space-2) space-y-1">
              {others.slice(0, 5).map((b) => {
                const n = chaptersRead(progress).get(b.slug)?.size ?? 0;
                return (
                  <li key={b.slug}>
                    <Jump href={openHref(b)}>
                      <BookCover
                        cover={b.cover}
                        sizes="32px"
                        className="mr-(--space-3) inline-block h-10 w-7 align-middle"
                      />
                      {b.name}
                      <span className="ml-2 text-ink-muted tabular-nums">
                        {n} of {b.chapters}{" "}
                        {b.chapters === 1 ? "chapter" : "chapters"}
                      </span>
                    </Jump>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

function Current({ b, progress }: { b: ShelfBook; progress: ProgressState }) {
  const done = chaptersRead(progress).get(b.slug) ?? new Set<number>();
  const read = new Set(bookSide(progress).reads.map((r) => r.idea));
  const cards = b.ideas.filter((i) => read.has(i.id)).length;
  const chapterList = Array.from({ length: b.chapters }, (_, i) => i + 1);
  const nextChapter = pickUp(chapterList, (c) => done.has(c));
  const nextIdea = pickUp(b.ideas, (i) => read.has(i.id));
  return (
    <div className={cn(CARD, "flex gap-(--space-5) font-ui text-sm")}>
      <Link href={openHref(b)} tabIndex={-1} className="hidden sm:block">
        <BookCover cover={b.cover} sizes="144px" className="h-48 w-36" />
      </Link>
      <div className="min-w-0 flex-1">
        <p className="type-kicker text-ink">Where you left off</p>
        <Link
          href={openHref(b)}
          className="mt-(--space-1) inline-block font-reading text-3xl font-medium hover:underline"
        >
          {b.name}
        </Link>
        <div className="mt-(--space-3) grid grid-cols-1 gap-(--space-3) sm:grid-cols-2">
          <Meter label="Chapters read" n={done.size} of={b.chapters} />
          {b.ideas.length > 0 && (
            <Meter label="Cards read" n={cards} of={b.ideas.length} />
          )}
        </div>
        {(nextIdea || nextChapter) && (
          <div className="mt-(--space-3) space-y-1 border-t border-rule pt-(--space-2)">
            {nextIdea && b.id && (
              <Jump href={ideaHref(b.id, nextIdea.id)}>
                {cards ? "Next card" : "First card"}: {nextIdea.title}
              </Jump>
            )}
            {nextChapter && (
              <Jump href={bibleHref(b.osis, nextChapter)}>
                {done.size ? "Next chapter" : "Start reading"}: {b.name}{" "}
                {nextChapter}
              </Jump>
            )}
          </div>
        )}
        {!nextIdea && !nextChapter && (
          <p className="mt-(--space-3) text-ink-muted">
            Every chapter read. Well done.
          </p>
        )}
      </div>
    </div>
  );
}
