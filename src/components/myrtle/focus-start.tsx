"use client";
import { ideaHref } from "@/lib/idea-href";
import Link from "@/components/myrtle/link";
import { ArrowRight } from "lucide-react";
import { useProgress } from "@/lib/progress/hooks";
import { buttonClass } from "@/components/myrtle/button";

/**
 * The way back into focus mode from a book's overview: the first idea, or
 * the next idea not yet read once the reader has begun. Every idea read:
 * start again from the top.
 */
export function FocusStart({
  book,
  ideas,
}: {
  book: string;
  ideas: { id: string; title: string }[];
}) {
  const progress = useProgress();
  if (ideas.length === 0) return null;
  const read = new Set(
    progress?.reads.filter((r) => !r.session).map((r) => r.idea),
  );
  const begun = ideas.some((i) => read.has(i.id));
  const next = ideas.find((i) => !read.has(i.id));
  const target = next ?? ideas[0];
  // Named for the idea it opens, so it reads as distinct from the Bible
  // text beside it (Rob, 2026-12-09).
  const label = !begun
    ? `First idea: ${target.title}`
    : next
      ? `Next idea: ${next.title}`
      : `From the start: ${target.title}`;

  return (
    <Link
      href={ideaHref(book, target.id)}
      // min-w-0: a flex item will not shrink below its text without it, so a
      // long first idea pushed the button past a phone's edge.
      className={`${buttonClass()} max-w-full min-w-0`}
    >
      <span className="min-w-0 truncate">{label}</span>
      <ArrowRight aria-hidden className="size-4 shrink-0" />
    </Link>
  );
}
