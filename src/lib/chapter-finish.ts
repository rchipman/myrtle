/**
 * Finishing a chapter (Rob, 2026-12-07): hearing its reading to the end, or
 * reading it through, earns the chapter's award and offers what comes next.
 * The player says when the reading ended (read-along.tsx); the page watches
 * for reading through itself (chapter-finish.tsx).
 */

export const CHAPTER_FINISHED = "myrtle:chapter-finished";
/** Asks the chapter's questions to open, one at a time. */
export const OPEN_CHECK = "myrtle:open-check";

/** `counted` false: the reading ran out but too little of it was heard (it
 * was started partway, or skipped through) to earn the award; autoplay still
 * carries on (Rob, 2026-12-07: "autoplay doesn't appear to be working"). */
export type ChapterFinished = {
  how: "listened" | "read";
  counted?: boolean;
  /** The player is counting down to the next chapter (autoplay). */
  carrying?: boolean;
};

export function sendChapterFinished(
  how: ChapterFinished["how"],
  counted = true,
  carrying = false,
) {
  window.dispatchEvent(
    new CustomEvent<ChapterFinished>(CHAPTER_FINISHED, {
      detail: { how, counted, carrying },
    }),
  );
}

/** "Play the next chapter when this one ends", a toggle on the player (on
 * unless turned off; kept per device). */
export const AUTOPLAY_KEY = "myrtle:autoplay-next";
export const autoplayOn = () => {
  try {
    return localStorage.getItem(AUTOPLAY_KEY) !== "off";
  } catch {
    return false;
  }
};

/** "Offer idea cards as I read": when a finished chapter completes a key
 * idea's passage, the chapter's end offers its card (on unless turned off;
 * kept per device; docs/plans/card-collection.md). */
export const OFFER_CARDS_KEY = "myrtle:offer-cards";
export const OFFER_CARDS_EVENT = "myrtle:offer-cards-change";
export const offerCardsOn = () => {
  try {
    return localStorage.getItem(OFFER_CARDS_KEY) !== "off";
  } catch {
    return false;
  }
};
export const setOfferCards = (on: boolean) => {
  try {
    if (on) localStorage.removeItem(OFFER_CARDS_KEY);
    else localStorage.setItem(OFFER_CARDS_KEY, "off");
  } catch {}
  window.dispatchEvent(new Event(OFFER_CARDS_EVENT));
};

/** Set just before moving on to the next chapter's path, so its player starts itself. */
export const AUTOSTART_KEY = "myrtle:autostart";

/** Seconds before the next chapter starts, unless the reader acts. */
export const COUNTDOWN = 5;

/** Of the reading's length, how much must be heard (not skipped) to count. */
export const HEARD_SHARE = 0.8;

/**
 * How long reading a chapter through takes: its words at about 200 a
 * minute, capped at 10 minutes (the Explorer rule in
 * docs/plans/modes-and-journal.md).
 */
export const readingTime = (words: number) =>
  Math.min(10 * 60_000, (words / 200) * 60_000);

/** Time stops counting after this long with no scroll, key or touch. */
export const IDLE_MS = 60_000;
