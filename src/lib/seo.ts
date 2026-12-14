import type { Metadata } from "next";

/**
 * Search fields shared by the pages (2026-12-14). Every indexable page names
 * its one true address, so a link with a query string or a second route to
 * the same text still counts for the right page. Resolved against
 * metadataBase in the root layout. Not set in a layout: a layout's
 * alternates would pass down to every page below it.
 */
export const canonical = (path: string): Pick<Metadata, "alternates"> => ({
  alternates: { canonical: path },
});

/**
 * A description short enough for a search result (at most 160 characters),
 * cut at a word with an ellipsis rather than mid-word.
 */
export function describe(text: string, max = 160): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const at = cut.lastIndexOf(" ");
  return `${(at > max / 2 ? cut.slice(0, at) : cut).replace(/[\s,;:.]+$/, "")}…`;
}
