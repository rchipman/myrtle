"use client";
/**
 * The journal's saved echoes (Rob, 2026-12-13): each link the reader kept on
 * an echoes page, newest first, with the reader's own note. Each one goes
 * back to its pair's page at the chapter it starts in.
 */
import Link from "@/components/myrtle/link";
import { ArrowRight, Bookmark } from "lucide-react";
import { liveEchoes, type ProgressState } from "@/lib/progress/model";
import { PANEL_RAISED } from "@/lib/ui";

export function SavedEchoes({ progress }: { progress: ProgressState }) {
  const echoes = liveEchoes(progress);
  if (!echoes.length)
    return (
      <p className="max-w-prose font-ui text-ink-muted">
        No echoes saved yet. On a book&apos;s echoes pages, tap the bookmark
        beside a passage to keep it here, with a note of your own.
      </p>
    );
  return (
    <ul className="space-y-(--space-3)">
      {echoes.map((e) => {
        const [from, to] = e.link.split(" > ");
        return (
          <li
            key={`${e.book}|${e.other}|${e.link}`}
            className={`${PANEL_RAISED} p-(--space-3) md:p-(--space-4)`}
          >
            <Link
              href={`/read/${e.book}/echoes/${e.other}#ch-${e.chapter}`}
              className="group inline-flex flex-wrap items-center gap-x-2 font-read text-read-0 font-medium text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <Bookmark
                aria-hidden
                size={14}
                fill="currentColor"
                className="text-gilt"
              />
              <span className="group-hover:underline group-hover:decoration-rule group-hover:underline-offset-4">
                {from}
              </span>
              <ArrowRight aria-hidden size={14} className="text-ink-faint" />
              <span className="group-hover:underline group-hover:decoration-rule group-hover:underline-offset-4">
                {to}
              </span>
            </Link>
            {e.note ? (
              <p className="mt-(--space-2) font-read text-read--1 leading-read whitespace-pre-line text-pretty text-ink">
                {e.note}
              </p>
            ) : (
              <p className="mt-(--space-1) font-ui text-sm text-ink-faint italic">
                No note yet. Add one on the echoes page.
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
