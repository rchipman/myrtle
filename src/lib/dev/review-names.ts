/**
 * Review presets in words, for the list on /tfl/state and the bar on every
 * page (which loads nothing else of the presets).
 */

const PROPER: Record<string, string> = {
  genesis: "Genesis",
  exodus: "Exodus",
  torah: "Torah",
  testament: "Testament",
  kjv: "KJV",
  ai: "AI",
};

/** A preset as a reader sees it: its title, or its name in sentence case (torah-seals → Torah seals). */
export function presetTitle(p: { name: string; title?: string }) {
  if (p.title) return p.title;
  const text = p.name
    .split("-")
    .map((w) => PROPER[w] ?? w)
    .join(" ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const bookName = (slug: string) =>
  slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

/** The page a path opens, in words: /journey → My Journey, /bible/genesis/50 → Genesis 50. */
export function pageName(path = "/") {
  const p = path.split(/[?#]/)[0].replace(/\/$/, "") || "/";
  if (p === "/") return "Home";
  if (p === "/journey") return "My Journey";
  if (p === "/journey/review") return "the review";
  if (p === "/journey/awards") return "Awards";
  if (p === "/journey/cards") return "Cards";
  if (p === "/path") return "the path you're on";
  if (p === "/read") return "Read";
  if (p === "/atlas") return "the Atlas";
  let m = p.match(/^\/bible\/([a-z0-9-]+)\/(\d+)$/);
  if (m) return `${bookName(m[1])} ${m[2]}`;
  m = p.match(/^\/(?:read|bible)\/([a-z0-9-]+)$/);
  if (m) return bookName(m[1]);
  m = p.match(/^\/read\/([a-z0-9-]+)\/open\/[a-z0-9-]+$/);
  if (m) return `a ${bookName(m[1])} key idea`;
  // a Path stop by its id: /path/ruth-chooses → the Ruth chooses stop
  m = p.match(/^\/path\/([a-z0-9-]+)$/);
  if (m) {
    const words = m[1].replace(/-/g, " ");
    return `the ${words.charAt(0).toUpperCase()}${words.slice(1)} stop`;
  }
  // a deep dive, or one sitting of it: /deep-dives/abraham → the Abraham deep dive
  m = p.match(/^\/deep-dives\/([a-z0-9-]+)(?:\/[a-z0-9-]+)?$/);
  if (m) {
    const words = m[1].replace(/-/g, " ");
    return `the ${words.charAt(0).toUpperCase()}${words.slice(1)} deep dive`;
  }
  return p;
}
