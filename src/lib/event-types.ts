/**
 * What kind of thing a world event is (content/world-events.json `type`), so
 * its pin and every row that names it carry one icon, the same everywhere
 * (Rob, 2026-12-16: "iconography must be used universally for consistency
 * and user affordance"). The icons are in components/myrtle/event-type-icon.
 * "culture" (art, burials, games, ways of life) is proposed to Rob: the 26
 * events that fit none of his eight.
 */
export const EVENT_TYPES = [
  "war",
  "law",
  "building",
  "ruler",
  "disaster",
  "writing",
  "trade",
  "faith",
  "culture",
] as const;

export type EventType = (typeof EVENT_TYPES)[number];

/** Its name, for a screen reader and a legend: "Battle or war". */
export const EVENT_TYPE_LABEL: Record<EventType, string> = {
  war: "Battle or war",
  law: "Treaty or law",
  building: "Founding or building",
  ruler: "Ruler or dynasty",
  disaster: "Disaster",
  writing: "Writing or discovery",
  trade: "Migration or trade",
  faith: "Faith or temple",
  culture: "People and culture",
};
