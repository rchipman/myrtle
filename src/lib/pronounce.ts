import table from "../../content/pronounce.json";

/**
 * A clip's text carries the respelling the narrator was given for a name it
 * said two ways (content/pronounce.json: Shinar → SHY-nar), as one word. The
 * page shows the name as written, so a clip's words are put back before they
 * are matched to the page's (word light, the clips-read-the-page tests).
 */
const BACK = new Map(
  Object.entries(table.say).map(([name, v]) => [
    v.say.toLowerCase(),
    // an initialism is keyed as the page writes it (YHWH, BSB)
    /^[A-Z]+$/.test(name) ? name : name.charAt(0).toUpperCase() + name.slice(1),
  ]),
);
const RESPELT = new RegExp(
  `(?<![\\p{L}-])(${[...BACK.keys()].join("|")})(?![\\p{L}-])`,
  "giu",
);

export const unrespell = (text: string): string =>
  text.replace(RESPELT, (m) => BACK.get(m.toLowerCase()) ?? m);

type Timed = [number, number, number, number];

/**
 * A clip's text with the names put back as the page spells them, and its word
 * timings moved to match (a timing's from and to are offsets into the text).
 */
export function unrespellClip(text: string, words?: Timed[]) {
  const hits = [...text.matchAll(RESPELT)].map((m) => ({
    end: (m.index ?? 0) + m[0].length,
    delta: (BACK.get(m[0].toLowerCase()) ?? m[0]).length - m[0].length,
  }));
  if (!hits.length) return { text, words };
  const shift = (at: number) =>
    at + hits.reduce((s, h) => (h.end <= at ? s + h.delta : s), 0);
  return {
    text: unrespell(text),
    words: words?.map(([from, to, a, b]): Timed => [
      shift(from),
      shift(to),
      a,
      b,
    ]),
  };
}
