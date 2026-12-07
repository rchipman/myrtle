/**
 * The verse the story is on, for the follow-along panel: the read-along
 * sends it as each verse is read, the verse menu when a verse is tapped.
 * v = -1 lets it go.
 */
export const NOW_VERSE = "myrtle:now-verse";
export type NowVerse = { v: number; source: "audio" | "tap" };

export function sendNowVerse(v: number, source: NowVerse["source"]) {
  window.dispatchEvent(
    new CustomEvent<NowVerse>(NOW_VERSE, { detail: { v, source } }),
  );
}
