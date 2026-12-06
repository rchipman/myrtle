import type { EntityKind } from "@/lib/content/schema";

/** What each kind of entity is called on chips, cards and mentions. */
export const KIND_LABEL: Record<EntityKind, string> = {
  person: "Person",
  place: "Place",
  object: "Object",
  theme: "Concept",
};
