import type { DeepDive } from "@/lib/content/schema";
import { getScene, sceneSrc } from "@/lib/scenes";
import {
  diveQuizId,
  getContent,
  journeyAwards,
  visibleDives,
} from "@/lib/content/site-content";

/**
 * What a deep dive's folio needs (dive-folio-award, mock C): the dive's own
 * picture, its subject's name, the award's title and each sitting's
 * questions. The reader's progress fills in the rest in the browser.
 */
export type FolioView = {
  id: string;
  name: string;
  /** The dive's award, written under the name ("Friend of God"). */
  award: string;
  /** `ai` when it is Myrtle's own picture, hidden with AI art off. */
  cover?: { src: string; focus: [number, number]; ai?: true };
  quiz: string;
  sittings: Array<{ id: string; title: string; questions: string[] }>;
};

/** A dive's folio, or none for a dive without sittings or an award. */
export function diveFolio(dive: DeepDive): FolioView | undefined {
  if (!dive.sittings?.length) return undefined;
  const award = journeyAwards().find(
    (a) => a.rule.type === "deep-dive-complete" && a.rule.dive === dive.id,
  );
  if (!award) return undefined;
  const [kind, entityId] = dive.entity.split(":");
  const subject = getContent().entities.find(
    (e) => e.kind === kind && e.id === entityId,
  );
  const scene = dive.hero.scene ? getScene(dive.hero.scene) : undefined;
  // the painting first, as the mock draws it; the scene or the sketch where
  // there is none
  const cover = dive.hero.image
    ? {
        src: dive.hero.image.src,
        focus: dive.hero.image.focus ?? ([0.5, 0.5] as [number, number]),
      }
    : scene
      ? {
          src: sceneSrc(scene.id),
          focus: scene.focus ?? [0.5, 0.5],
          ai: true,
        }
      : dive.hero.sketch
        ? {
            src: dive.hero.sketch.src,
            focus: dive.hero.sketch.focus ?? [0.5, 0.5],
            ai: true,
          }
        : undefined;
  return {
    id: dive.id,
    name: subject?.name ?? dive.id,
    award: award.title,
    ...(cover ? { cover: cover as FolioView["cover"] } : {}),
    quiz: diveQuizId(dive.id),
    sittings: dive.sittings.map((s) => ({
      id: s.id,
      title: s.title,
      questions: dive.sections
        .filter((x) => s.sections.includes(x.id))
        .flatMap((x) => x.questions.map((q) => q.id)),
    })),
  };
}

/** Every visible dive's folio, for the Folios shelf on My Journey. */
export function diveFolios(): FolioView[] {
  return visibleDives().flatMap((d) => diveFolio(d) ?? []);
}
