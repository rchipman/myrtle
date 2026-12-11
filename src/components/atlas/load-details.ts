import type {
  AtlasDetails,
  AtlasPlace,
  AtlasPlaceLite,
  AtlasWorldEvent,
  AtlasWorldEventLite,
} from "./types";

let details: Promise<AtlasDetails> | null = null;

/** The cards' extra data (/atlas/details), fetched once per page. */
export function loadDetails(): Promise<AtlasDetails> {
  if (!details) {
    details = fetch("/atlas/details").then((r) => {
      if (!r.ok) throw new Error(`atlas details: ${r.status}`);
      return r.json() as Promise<AtlasDetails>;
    });
    details.catch(() => (details = null));
  }
  return details;
}

/** A place with its card's data, or with none yet (an empty list of ideas). */
export function fullPlace(
  p: AtlasPlaceLite,
  d: AtlasDetails | null,
): AtlasPlace {
  return { appears: [], ...p, ...d?.places[p.id] };
}

/** A world event with its card's data, or with none yet (no sources). */
export function fullEvent(
  e: AtlasWorldEventLite,
  d: AtlasDetails | null,
): AtlasWorldEvent {
  return { sources: [], ...e, ...d?.events[e.id] };
}
