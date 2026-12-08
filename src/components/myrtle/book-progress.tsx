import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";

/**
 * The small pieces a book's progress is shown with: on the spine card, and
 * on the Read page's desk.
 */

export function Meter({
  label,
  n,
  of,
}: {
  label: string;
  n: number;
  of: number;
}) {
  return (
    <div>
      <p className="flex justify-between text-ink-muted">
        {label}
        <span className="text-ink tabular-nums">
          {n} of {of}
        </span>
      </p>
      <span
        aria-hidden
        className="mt-1 block h-1 rounded-full bg-surface-sunken"
      >
        <span
          className="block h-full rounded-full bg-ink"
          style={{ width: `${of ? Math.round((n / of) * 100) : 0}%` }}
        />
      </span>
    </div>
  );
}

/**
 * Where to pick up: the first not yet done after the furthest one done,
 * else the first not yet done anywhere.
 */
export function pickUp<T>(
  list: readonly T[],
  isRead: (x: T) => boolean,
): T | undefined {
  const last = list.findLastIndex(isRead);
  return (
    list.slice(last + 1).find((x) => !isRead(x)) ?? list.find((x) => !isRead(x))
  );
}

export function Jump({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="-mx-2 flex min-h-9 items-center gap-2 rounded-md px-2 text-ink hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-focus"
    >
      <span className="min-w-0 flex-1 truncate">{children}</span>
      <ArrowRight aria-hidden className="size-4 shrink-0 text-ink-muted" />
    </Link>
  );
}
