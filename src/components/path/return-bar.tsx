"use client";
import { ArrowLeft, X } from "lucide-react";
import Link from "@/components/myrtle/link";
import { clearReturn, returnHref, useReturn } from "@/lib/path-return";

/**
 * In the Bible reader, after a Path or idea sent the reader here: a slim bar
 * that says "Back to <the step>" and returns to that exact step. It uses the
 * same remembered way back as the Return pill on the site's pages
 * (path-return), and is gone when there is none.
 */
export function ReturnBar() {
  const back = useReturn();
  if (!back) return null;
  return (
    <nav
      aria-label="Back to your step on the path"
      className="sticky top-14 z-20 flex h-0 justify-center overflow-visible print:hidden"
    >
      <div className="mt-(--space-2) flex h-fit w-fit max-w-full items-center rounded-pill border border-rule-strong bg-surface-raised shadow-lift">
        <Link
          href={returnHref(back)}
          className="flex min-h-11 min-w-0 items-center gap-2 rounded-pill py-2 pr-2 pl-4 type-ui-label text-ink hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <ArrowLeft aria-hidden className="size-4 shrink-0" />
          <span className="truncate">Back to {back.title}</span>
        </Link>
        <button
          type="button"
          onClick={clearReturn}
          aria-label="Close"
          className="mr-1 grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <X aria-hidden className="size-4" />
        </button>
      </div>
    </nav>
  );
}
