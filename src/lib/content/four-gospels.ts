import "server-only";
import { parseRef } from "@/lib/bible/reference";
import { isVisible } from "./load";
import { GOSPELS, type GospelDifference } from "./schema";
import { getContent } from "./site-content";

/** The page's address. */
export const FOUR_GOSPELS_HREF = "/four-gospels";

/** "Four Gospels, one life" (content/four-gospels.json), when visible. */
export function visibleFourGospels() {
  const page = getContent().fourGospels;
  return page && isVisible(page) ? page : undefined;
}

/** One difference's own page. */
export const gospelQuestionHref = (id: string) => `${FOUR_GOSPELS_HREF}/${id}`;

/** The differences with a page, in order; none while the page is hidden. */
export const gospelQuestions = () => visibleFourGospels()?.differences ?? [];

/** Where a difference is told, "Matthew 1 · Luke 3": only the Gospels that tell it. */
export function toldIn(d: GospelDifference): string {
  return GOSPELS.flatMap((g) => {
    const quote = d.accounts[g].quote;
    const at = quote && parseRef(quote.ref)?.ranges[0]?.start.chapter;
    return at ? [`${g.charAt(0).toUpperCase()}${g.slice(1)} ${at}`] : [];
  }).join(" · ");
}

/** What the link cards to the page show: its title, dek and what it sets side by side. */
export function fourGospelsTeaser() {
  const page = visibleFourGospels();
  return (
    page && {
      title: page.title,
      dek: page.dek,
      topics: page.differences.map((d) => d.title),
    }
  );
}
