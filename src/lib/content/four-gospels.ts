import "server-only";
import { isVisible } from "./load";
import { getContent } from "./site-content";

/** The page's address. */
export const FOUR_GOSPELS_HREF = "/four-gospels";

/** "Four Gospels, one life" (content/four-gospels.json), when visible. */
export function visibleFourGospels() {
  const page = getContent().fourGospels;
  return page && isVisible(page) ? page : undefined;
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
