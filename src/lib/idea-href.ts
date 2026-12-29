/**
 * Where a key idea opens (idea-links-open-deck; Rob, 2026-12-28). A link to an
 * idea opens its deck, where it is read and its card is earned. The same idea
 * on one page, to look over or print, has an address of its own, linked only
 * from the few places that mean it (idea-href.test.ts names them). No other
 * file spells either address out.
 */

/** The idea's deck: what a link to an idea opens. */
export const ideaHref = (book: string, idea: string) =>
  `/read/${book}/open/${idea}`;

/** The idea on one page: its canonical address, and the one kept with a
 * reader's place (ViewRecorder). */
export const ideaPageHref = (book: string, idea: string) =>
  `/read/${book}/${idea}`;

const ONE_PAGE = /^\/read\/([^/#?]+)\/([^/#?]+)$/;
/** Pages of a book that sit where an idea would (/read/ruth/test). */
const NOT_IDEAS = new Set(["test", "open", "echoes"]);

/** A one-page address as its deck's; any other address as it is. */
export function toDeck(href: string): string {
  const m = ONE_PAGE.exec(href);
  return m && !NOT_IDEAS.has(m[2]) ? ideaHref(m[1], m[2]) : href;
}
