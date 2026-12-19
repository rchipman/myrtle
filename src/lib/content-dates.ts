import lastmod from "../../data/lastmod.json";
import published from "../../data/published.json";

/**
 * When a page's content was first written and last changed, as commit days of
 * the content files it is made from (scripts/content/lastmod.mjs, refreshed
 * by build:main). The sitemap's lastmod and the structured data's
 * datePublished and dateModified both read these (seo-titles-round-2), so
 * they never disagree.
 */
const LAST = lastmod as Record<string, string>;
const FIRST = published as Record<string, string>;

/** The newest of the files' last commit days, if any is dated. */
export function modifiedOn(files: string[]): string | undefined {
  let best: string | undefined;
  for (const f of files) {
    const d = LAST[f];
    if (d && (!best || d > best)) best = d;
  }
  return best;
}

/** The oldest of the files' first commit days, if any is dated. */
export function publishedOn(files: string[]): string | undefined {
  let best: string | undefined;
  for (const f of files) {
    const d = FIRST[f];
    if (d && (!best || d < best)) best = d;
  }
  return best;
}

/** Both, for article(): `dates: contentDates([file])`. */
export const contentDates = (files: string[]) => ({
  published: publishedOn(files),
  modified: modifiedOn(files),
});
