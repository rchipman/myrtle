import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { verseHref } from "@/lib/bible/bible-href";
import { cn } from "@/lib/cn";

/**
 * The rule over a verse cut out of the Bible, broken in the middle by an open
 * book, so the Bible's own words read as such at a glance. The rule for every
 * quoted verse (not whole passages or chapters). Place it in a `relative`
 * box: it sits on that box's top edge.
 */
export function VerseRule({ small = false }: { small?: boolean }) {
  return (
    <span
      aria-hidden
      className="absolute inset-x-0 top-0 flex -translate-y-1/2 items-center gap-3"
    >
      <span className="h-px flex-1 bg-rule" />
      <BookOpen
        className={cn("text-ink-muted", small ? "size-4" : "size-5")}
        strokeWidth={1.5}
      />
      <span className="h-px flex-1 bg-rule" />
    </span>
  );
}

/**
 * Beside a verse's reference: "Go to Genesis →", opening the reader on that
 * chapter at the verse, so the words can be read in their context.
 */
export function VerseLink({
  reference,
  className,
}: {
  /** The reference as shown ("Genesis 1:31") or as stored ("Gen 1:31"). */
  reference: string;
  className?: string;
}) {
  const to = verseHref(reference);
  if (!to) return null;
  return (
    <Link
      href={to.href}
      className={cn(
        "inline-flex items-center gap-1 font-ui text-xs text-ink-muted underline decoration-rule-strong underline-offset-4 not-italic hover:text-ink hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
        className,
      )}
    >
      Go to {to.book}
      <ArrowRight aria-hidden className="size-3" />
    </Link>
  );
}
