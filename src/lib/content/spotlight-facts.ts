/**
 * The quick version of an entity's one sheet, for a Path's Spotlight: when it
 * was, where, who was around, and where else the Path meets it. Drawn from the
 * sheet and the entity's tags, never written separately; a fact the entity has
 * no data for is left out, so a sheet still to be filled shows less, not a gap.
 */
import "server-only";
import type { EntityView } from "@/components/myrtle/entity-chip";
import type { Entity } from "./schema";
import { hoverFacts } from "./one-sheet-view";
import { taggedEntities } from "./site-content";
import { visiblePaths } from "./paths";
import { pathHref } from "@/lib/path-href";

export type SpotlightFacts = {
  when?: string;
  where: EntityView[];
  people: EntityView[];
  alsoIn: { id: string; title: string; href: string }[];
};

const MAX_PEOPLE = 4;
const MAX_ALSO = 3;

export function spotlightFacts(e: Entity, fromPath: string): SpotlightFacts {
  const when = hoverFacts(e).find((f) => f.label === "When")?.text;
  const tagged = (k: "people" | "places") =>
    taggedEntities({
      people: k === "people" ? e.tags.people : [],
      places: k === "places" ? e.tags.places : [],
      objects: [],
      themes: [],
    }).filter((v) => !(v.kind === e.kind && v.id === e.id));
  const field = (
    {
      person: "people",
      place: "places",
      object: "objects",
      theme: "themes",
    } as const
  )[e.kind];
  const alsoIn = visiblePaths()
    .filter((p) => p.id !== fromPath)
    .filter((p) =>
      [...p.sessions, ...p.sideStops].some(
        (s) =>
          (s.spotlight?.kind === e.kind && s.spotlight.id === e.id) ||
          s.ideaViews.some((k) => k.tags[field].includes(e.id)),
      ),
    )
    .slice(0, MAX_ALSO)
    .map((p) => ({ id: p.id, title: p.title, href: pathHref(p.id) }));
  return {
    when,
    where: e.kind === "place" ? [] : tagged("places").slice(0, MAX_PEOPLE),
    people: tagged("people").slice(0, MAX_PEOPLE),
    alsoIn,
  };
}
