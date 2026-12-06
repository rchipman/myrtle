import Link from "next/link";
import { BOOK_BY_OSIS } from "@/lib/bible/books";
import { bibleHref } from "@/lib/bible/bible-href";
import { cn } from "@/lib/cn";

/** A book's chapters as a grid of numbers, each opening it in the reader. */
export function ChapterGrid({
  osis,
  size = "sm",
  className,
}: {
  osis: string;
  /** "sm" for the long list on /bible, "lg" inside a book. */
  size?: "sm" | "lg";
  className?: string;
}) {
  const book = BOOK_BY_OSIS.get(osis);
  if (!book) return null;
  return (
    <ol
      aria-label={`${book.name} chapters`}
      className={cn("flex flex-wrap gap-1", className)}
    >
      {Array.from({ length: book.chapters }, (_, i) => (
        <li key={i}>
          <Link
            href={bibleHref(book.osis, i + 1)}
            aria-label={`${book.name} ${i + 1}`}
            className={cn(
              "inline-flex items-center justify-center rounded-sm font-sans text-ink-muted tabular-nums hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus",
              size === "lg"
                ? "size-10 border border-rule text-sm hover:border-ink"
                : "size-7 text-xs",
            )}
          >
            {i + 1}
          </Link>
        </li>
      ))}
    </ol>
  );
}
