"use client";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useProgress } from "@/lib/progress/hooks";
import { FOCUS_PRIMARY } from "@/lib/ui";

/**
 * The way back into focus mode from a book's overview: "Start reading" at the
 * first idea, or "Continue" at the first idea not yet read once the reader
 * has begun. Every idea read: start again from the top.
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
  const label = !begun
    ? "Start reading"
    : next
      ? `Continue: ${next.title}`
      : "Read it again";

  return (
    <Link
      href={`/read/${book}/open/${target.id}`}
      className={`${FOCUS_PRIMARY} max-w-full`}
    >
      <span className="truncate">{label}</span>
      <ArrowRight aria-hidden className="size-4 shrink-0" />
    </Link>
  );
}
