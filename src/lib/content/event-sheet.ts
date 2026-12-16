/**
 * World event sheets (elsewhere-sheets, mock A, 2026-12-16): the "Read more"
 * behind an event on an era's "Elsewhere in the world", at
 * /glossary/event-<id> beside the power sheets. Server only.
 */
import { getContent } from "@/lib/content/site-content";
import { isVisible } from "@/lib/content/load";

/** Its address under the glossary, beside the kingdoms and empires. */
export const EVENT_PREFIX = "event-";
export const eventSheetHref = (id: string) => `/glossary/${EVENT_PREFIX}${id}`;

/** The events whose sheet is written and shown. */
function shownSheets() {
  const events = new Map(
    (getContent().worldEvents?.list ?? []).map((e) => [e.id, e]),
  );
  return getContent().eventSheets.flatMap((sheet) => {
    const event = events.get(sheet.id);
    return event && isVisible(sheet) && isVisible(event)
      ? [{ sheet, event }]
      : [];
  });
}

/** The ids of every event with a sheet to open. */
export function eventSheetIds(): Set<string> {
  return new Set(shownSheets().map((x) => x.sheet.id));
}

/** One event and its sheet, by the glossary key ("event-battle-of-marathon"). */
export function eventSheetByKey(key: string) {
  if (!key.startsWith(EVENT_PREFIX)) return undefined;
  const id = key.slice(EVENT_PREFIX.length);
  return shownSheets().find((x) => x.sheet.id === id);
}

/** Every event sheet's glossary key, for prerendering. */
export const eventSheetKeys = () =>
  shownSheets().map((x) => `${EVENT_PREFIX}${x.sheet.id}`);
