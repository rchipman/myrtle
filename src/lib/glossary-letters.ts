/**
 * The glossary's pages, one per letter (seo-glossary-split, Rob's pick A,
 * 2026-12-28): A is /glossary, B is /glossary/b. The whole list on one page
 * was over the 2 MB a search engine reads. Pure, so the browser, the server
 * and the Proxy's key list agree on where an entry sits.
 */

/** Lower case, accents off, for matching and filing. */
export const fold = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** The letter an entry is filed under. One that opens with no letter
 * ("144,000") sorts first, so it goes under A, not off every page. */
export function letterOf(name: string): string {
  const l = fold(name).charAt(0).toUpperCase();
  return /[A-Z]/.test(l) ? l : "A";
}

export const letterHref = (letter: string) =>
  letter === "A" ? "/glossary" : `/glossary/${letter.toLowerCase()}`;

/** The letter a /glossary/[key] URL names, if it is one: "b" → "B". A has
 * no page of its own here (/glossary/a redirects to /glossary). */
export const letterFromKey = (key: string): string | undefined =>
  /^[b-z]$/.test(key) ? key.toUpperCase() : undefined;

/** An entry's place in the list: `/glossary/n#person-noah`. */
export const glossaryListHref = (name: string, key: string) =>
  `${letterHref(letterOf(name))}#${key}`;
