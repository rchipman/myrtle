"use client";
import { ArrowLeft, X } from "lucide-react";
import { useEffect, type MouseEvent, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import Link from "@/components/myrtle/link";
import { ButtonLink } from "@/components/myrtle/button";
import { PANEL_FLOATING } from "@/lib/ui";
import {
  arriveAtPage,
  claimReturnChapter,
  clearReturn,
  returnCardDue,
  returnHref,
  returnLabel,
  setPageReturn,
  useReturn,
} from "@/lib/path-return";

/**
 * Wraps a key idea's page: a link followed from it into the Bible remembers
 * the page, so the reader offers the way back to it (the bar, the end of the
 * chapter). Back on the page, that is done with. A Path stop does the same
 * for its steps (SessionFrame).
 */
export function ReturnFrame({
  page,
  title,
  children,
}: {
  page: string;
  title: string;
  children: ReactNode;
}) {
  useEffect(() => arriveAtPage(page), [page]);

  function onClickCapture(e: MouseEvent<HTMLDivElement>) {
    const a = (e.target as Element).closest?.<HTMLAnchorElement>("a[href]");
    // opened in a new tab, this one never leaves the page
    if (!a || a.target === "_blank" || e.metaKey || e.ctrlKey || e.shiftKey)
      return;
    const url = new URL(a.href, location.href);
    if (url.origin === location.origin && url.pathname.startsWith("/bible/"))
      setPageReturn(page, title);
  }

  return <div onClickCapture={onClickCapture}>{children}</div>;
}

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
      aria-label={returnLabel(back)}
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

/**
 * The end of a chapter read from a Path (Rob, 2026-12-18): scrolling, a
 * Return to the path button sits in the End of the chapter card; narrating,
 * the same way back pops up as a card when the reading ends. Both go to the
 * step the reader left.
 */
export function ReturnButton({
  className,
  variant = "secondary",
  passageOnly = false,
}: {
  className?: string;
  variant?: "primary" | "secondary";
  /** Only at the end of the passage the step sent the reader to (the first
   * chapter opened after it), as the narrated card does
   * (end-card-return-due): a reader who reads on gets the plain end card. */
  passageOnly?: boolean;
}) {
  const back = useReturn();
  const page = usePathname();
  // the first chapter opened after the step is the passage, narrated or not
  useEffect(() => {
    if (passageOnly) claimReturnChapter(page);
  }, [passageOnly, page]);
  if (!back || (passageOnly && !returnCardDue(back, page))) return null;
  return (
    <ButtonLink href={returnHref(back)} variant={variant} className={className}>
      <ArrowLeft aria-hidden className="size-4" />
      Return to {back.title}
    </ButtonLink>
  );
}

export function ReturnCard({ onClose }: { onClose: () => void }) {
  const back = useReturn();
  if (!back) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-40 flex justify-center px-3 print:hidden">
      <div
        role="region"
        aria-label={returnLabel(back)}
        className={`${PANEL_FLOATING} pointer-events-auto flex max-w-full items-center gap-3 p-3 pl-4 font-ui`}
      >
        <p className="type-ui-caption text-ink-muted max-sm:hidden">
          That’s the chapter.
        </p>
        <ReturnButton variant="primary" className="min-w-0" />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <X aria-hidden className="size-4" />
        </button>
      </div>
    </div>
  );
}
