import type { DeepDive } from "@/lib/content/schema";
import type { WeavingDye, WeavingSign } from "@/lib/weaving";
import {
  diveQuizId,
  getContent,
  journeyAwards,
  visibleDives,
} from "@/lib/content/site-content";

/**
 * What a deep dive's weaving needs (dive-folio-look, mock C): its subject's
 * name, the award's title, its dye, and each sitting's sign and questions.
 * The reader's progress fills in the rest in the browser.
 */
export type WeavingView = {
  id: string;
  name: string;
  /** The dive's award, earned with every question right ("Friend of God"). */
  award: string;
  dye: WeavingDye;
  quiz: string;
  sittings: Array<{
    id: string;
    title: string;
    sign: WeavingSign;
    questions: string[];
  }>;
};

/** A dive's weaving, or none for a dive without sittings or an award. */
export function diveWeaving(dive: DeepDive): WeavingView | undefined {
  // validate holds every dive in sittings to a dye
  if (!dive.sittings?.length || !dive.dye) return undefined;
  const award = journeyAwards().find(
    (a) => a.rule.type === "deep-dive-complete" && a.rule.dive === dive.id,
  );
  if (!award) return undefined;
  const [kind, entityId] = dive.entity.split(":");
  const subject = getContent().entities.find(
    (e) => e.kind === kind && e.id === entityId,
  );
  return {
    id: dive.id,
    name: subject?.name ?? dive.id,
    award: award.title,
    dye: dive.dye,
    quiz: diveQuizId(dive.id),
    sittings: dive.sittings.map((s) => ({
      id: s.id,
      title: s.title,
      sign: s.sign,
      questions: dive.sections
        .filter((x) => s.sections.includes(x.id))
        .flatMap((x) => x.questions.map((q) => q.id)),
    })),
  };
}

/** Every visible dive's weaving, for the Weavings shelf on My Journey. */
export function diveWeavings(): WeavingView[] {
  return visibleDives().flatMap((d) => diveWeaving(d) ?? []);
}
