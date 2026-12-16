"use client";
import { createContext, useContext } from "react";

/**
 * Inside the card reader (IdeaCardFlow), a way to turn to another of its
 * pages (idea-inline-sources): the Sources page's "On page 4" pills go back
 * to the page, and a footnote's number turns to the Sources page and its
 * row, since the pages are not all on screen at once for a link to reach.
 */
export type CardPages = {
  /** `anchor`: the Sources rows to show, one or a run of them. */
  go: (page: number, anchor?: string | string[]) => void;
  /** The Sources page, when the idea has one. */
  sources?: number;
};

export const CardPagesContext = createContext<CardPages | null>(null);

export const useCardPages = () => useContext(CardPagesContext);

/** A small pill that turns back to a page of the card. */
export function PagePill({ page }: { page: number }) {
  const pages = useCardPages();
  if (!pages) return <span>page {page}</span>;
  return (
    <button
      type="button"
      onClick={() => pages.go(page)}
      className="inline-flex min-h-8 cursor-pointer items-center rounded-sm border border-rule px-2 text-ink hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      page {page}
    </button>
  );
}
