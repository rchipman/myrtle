"use client";
/**
 * My journal (Rob, 2026-12-12): besides the verses kept (all-marks.tsx), the
 * reader's reflections and every question they have answered, sitting by
 * sitting, right or wrong. All of it lives in the browser.
 */
import Link from "next/link";
import { useMemo, useState } from "react";
import { bibleHref } from "@/lib/bible/bible-href";
import { BOOKS, bookSlug } from "@/lib/bible/books";
import type { ProgressState } from "@/lib/progress/model";
import type { PathInfo } from "@/lib/progress/path";
import type { JourneyData } from "@/lib/progress/hooks";

const BOOK_BY_SLUG = new Map(BOOKS.map((b) => [bookSlug(b), b]));

const dateLabel = (at: number) =>
  new Date(at).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const humanize = (id: string) =>
  id.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());

/** Where a reflection was written: a path step, a book, or a stretch of one. */
function reflectionPlace(session: string, sessions: Map<string, string>) {
  const step = sessions.get(session);
  if (step) return { label: step, href: `/path/${session}` };
  const m = /^book-(.+?)(?:-(\d+))?$/.exec(session);
  const book = m && BOOK_BY_SLUG.get(m[1]);
  if (m && book) {
    const from = m[2] ? Number(m[2]) : undefined;
    return {
      label: from ? `${book.name}, from chapter ${from}` : book.name,
      href: bibleHref(book.osis, from ?? 1),
    };
  }
  return { label: humanize(session), href: undefined };
}

export function JournalReflections({
  progress,
  paths,
}: {
  progress: ProgressState;
  paths: PathInfo[];
}) {
  const sessions = useMemo(
    () => new Map(paths.flatMap((p) => p.sessions.map((s) => [s.id, s.title]))),
    [paths],
  );
  const list = progress.reflections
    .filter((r) => r.text.trim())
    .sort((a, b) => b.at - a.at);
  if (!list.length)
    return (
      <p className="max-w-prose font-ui text-ink-muted">
        No reflections yet. At the end of a path step, or of a book, there is a
        place to write what stayed with you.
      </p>
    );
  return (
    <ul className="space-y-4">
      {list.map((r) => {
        const place = reflectionPlace(r.session, sessions);
        return (
          <li
            key={r.session}
            className="rounded-lg border border-rule bg-surface-raised px-5 py-4"
          >
            <p className="flex flex-wrap items-baseline justify-between gap-x-3 font-ui text-sm">
              {place.href ? (
                <Link
                  href={place.href}
                  className="font-medium underline-offset-4 hover:underline"
                >
                  {place.label}
                </Link>
              ) : (
                <span className="font-medium">{place.label}</span>
              )}
              <span className="text-ink-muted">{dateLabel(r.at)}</span>
            </p>
            <p className="mt-2 font-reading whitespace-pre-line">{r.text}</p>
          </li>
        );
      })}
    </ul>
  );
}

type Sitting = {
  key: string;
  label: string;
  right: number;
  total: number;
  at: number;
};

/** A name for each quiz the catalog knows: a chapter's, a card's, a dive's. */
function quizNames(data: JourneyData | null) {
  const names = new Map<string, string>();
  for (const b of data?.catalog.books ?? []) {
    for (const c of b.chapters ?? [])
      names.set(c.quiz, `${b.title} ${c.chapter}`);
    for (const c of b.cards ?? [])
      names.set(c.quiz, data?.cardTitles?.[c.idea] ?? humanize(c.idea));
  }
  for (const d of data?.catalog.dives ?? [])
    names.set(d.quiz, `Deep dive: ${humanize(d.id)}`);
  return names;
}

const PAGE = 20;

export function JournalQuestions({
  progress,
  data,
  paths,
}: {
  progress: ProgressState;
  data: JourneyData | null;
  paths: PathInfo[];
}) {
  const [shown, setShown] = useState(PAGE);
  const sittings = useMemo(() => {
    const names = quizNames(data);
    const steps = new Map(
      paths.flatMap((p) => p.sessions.map((s) => [s.id, s.title])),
    );
    const pathTitles = new Map(paths.map((p) => [p.id, p.title]));
    const byKey = new Map<string, Sitting>();
    for (const a of progress.answers) {
      const key = `${a.session ?? ""}|${a.quiz}|${a.day}`;
      const s = byKey.get(key);
      if (s) {
        s.total++;
        s.right += a.correct ? 1 : 0;
        s.at = Math.max(s.at, a.at);
        continue;
      }
      const name = names.get(a.quiz) ?? humanize(a.quiz);
      const step = a.session && steps.get(a.session);
      byKey.set(key, {
        key,
        label: step ? `${name} · ${step}` : name,
        right: a.correct ? 1 : 0,
        total: 1,
        at: a.at,
      });
    }
    for (const m of progress.milestones) {
      const [kind, id] = m.milestone.split(":");
      const book = BOOK_BY_SLUG.get(id);
      byKey.set(`${m.milestone}|${m.at}`, {
        key: `${m.milestone}|${m.at}`,
        label:
          kind === "book" && book
            ? `${book.name} review`
            : kind === "cards"
              ? "Cards review"
              : kind === "test" && book
                ? `${book.name} test`
                : kind === "pathtest" && pathTitles.get(id)
                  ? `${pathTitles.get(id)} test`
                  : "Review",
        right: m.right,
        total: m.total,
        at: m.at,
      });
    }
    return [...byKey.values()].sort((a, b) => b.at - a.at);
  }, [progress, data, paths]);

  if (!sittings.length)
    return (
      <p className="max-w-prose font-ui text-ink-muted">
        No questions answered yet. Each chapter and card has a few, and every
        answer you give shows up here, right or wrong.
      </p>
    );
  const answered = progress.answers.length;
  const right = progress.answers.filter((a) => a.correct).length;
  return (
    <div>
      <p className="font-ui text-sm text-ink-muted">
        {answered.toLocaleString()} {answered === 1 ? "question" : "questions"}{" "}
        answered, {right.toLocaleString()} right.
      </p>
      <ul className="mt-4 divide-y divide-rule rounded-lg border border-rule bg-surface-raised">
        {sittings.slice(0, shown).map((s) => (
          <li
            key={s.key}
            className="flex items-baseline justify-between gap-4 px-5 py-3 font-ui text-sm"
          >
            <span className="min-w-0">
              <span className="block truncate">{s.label}</span>
              <span className="text-xs text-ink-muted">{dateLabel(s.at)}</span>
            </span>
            <span className="shrink-0 tabular-nums">
              {s.right} of {s.total} right
            </span>
          </li>
        ))}
      </ul>
      {sittings.length > shown && (
        <button
          type="button"
          onClick={() => setShown((n) => n + PAGE)}
          className="mt-3 font-ui text-sm text-ink-muted underline underline-offset-4 hover:text-ink"
        >
          Show more
        </button>
      )}
    </div>
  );
}
