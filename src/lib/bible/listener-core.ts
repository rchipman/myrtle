/**
 * Who God speaks to, read from the narration around His words (Rob,
 * 2026-12-13). The speech tags say who speaks, not who listens, so this reads
 * the words just before a quote: "the LORD said to Moses", "the word of the
 * LORD came to Jeremiah". "Said to him" goes to whoever God spoke with last,
 * or answered last; a reply goes to whoever just spoke. A prophet's "This is
 * what the LORD says" is counted on its own, and the rest name no listener.
 * A heuristic, shown as one.
 */

export type Quote = {
  from: [number, number];
  to: [number, number];
  text: string;
  who?: string;
  label?: string;
};

export type ListenerChapter = {
  /** Verse number → BSB text. */
  verses: ReadonlyMap<number, string>;
  /** Verse number → name-index ids it mentions. */
  names: Readonly<Record<string, string[]>>;
  quotes: Quote[];
};

export type Listeners = {
  /** God's words passage by passage: to someone named, by name-index id. */
  to: Map<string, number>;
  /** "This is what the LORD says": spoken through a prophet. */
  prophetic: number;
  /** No listener named near the words (Genesis 1, many psalms). */
  unnamed: number;
  total: number;
};

export type ListenerLookups = {
  isGod: (q: Quote) => boolean;
  isPerson: (id: string) => boolean;
  /** The first words of every name a person goes by: "Abram", "Abraham". */
  forms: (id: string) => readonly string[];
};

const VERB =
  /\b(?:said|says|spoke|speaks|answered|commanded|told|replied|appeared|asked|instructed|came|called(?= to)|covenant|blessed)\s+(?:to|with|unto)?\s*([A-Z][a-z’']+|him|her)\b[^“]*$/;
const PROPHET =
  /this is what the lord|thus says|declares the lord|says the lord|the word of the lord|the lord of hosts/i;
const REPLY = /\b(?:replied|answered|said)\b/;

export const emptyListeners = (): Listeners => ({
  to: new Map(),
  prophetic: 0,
  unnamed: 0,
  total: 0,
});

export function addListeners(
  into: Listeners,
  chapters: Iterable<ListenerChapter>,
  look: ListenerLookups,
): Listeners {
  for (const ch of chapters) {
    const everyone = [...new Set(Object.values(ch.names).flat())];
    let last: string | undefined;
    let lastV = -99;
    let prev: string | undefined;
    let prevV = -99;
    for (const q of ch.quotes) {
      if (!look.isGod(q)) {
        if (q.who && look.isPerson(q.who)) {
          prev = q.who;
          prevV = q.to[0];
        }
        continue;
      }
      into.total++;
      const [v, off] = q.from;
      let before = (ch.verses.get(v) ?? "").slice(0, off);
      let near = ch.names[String(v)] ?? [];
      if (before.trim().length < 3) {
        before = ch.verses.get(v - 1) ?? "";
        near = [...near, ...(ch.names[String(v - 1)] ?? [])];
      }
      const m = before.match(VERB);
      let hit: string | undefined;
      if (m && /^(him|her)$/.test(m[1])) {
        if (v - lastV <= 12) hit = last;
        if (!hit && v - prevV <= 3) hit = prev;
        if (!hit) {
          const people = near.filter(look.isPerson);
          if (people.length === 1) hit = people[0];
        }
      } else if (m) {
        const name = m[1];
        hit = [...near, ...everyone].find(
          (id) =>
            look.isPerson(id) &&
            look.forms(id).some((f) => f.split(/\s+/)[0] === name),
        );
      }
      if (!hit && !m && v - prevV <= 2 && REPLY.test(before.slice(-40)))
        hit = prev;
      if (hit) {
        into.to.set(hit, (into.to.get(hit) ?? 0) + 1);
        last = hit;
        lastV = v;
      } else if (PROPHET.test(before) || PROPHET.test(q.text.slice(0, 60)))
        into.prophetic++;
      else into.unnamed++;
    }
  }
  return into;
}
