/**
 * What the Awards page's Bible panel holds, and its one count, which My
 * Journey shows too (awards-arc-row; Rob, 2026-12-28): The Whole Story's
 * seven arcs, then the testaments and the whole Bible.
 */
import { arcDone } from "@/components/passport/arcs";
import { readerArcs, passportArcs } from "@/components/passport/path-arcs";
import {
  BIBLE_AWARDS_TOTAL,
  bibleAwardsEarned,
  journeyBibleAwards,
  type BibleAward,
} from "@/lib/progress/bible-awards";
import { pathProgress, type PathInfo } from "@/lib/progress/path";
import type { ProgressState } from "@/lib/progress/model";

/** An arc of The Whole Story as an award: one stamp, no tiers. */
export type ArcAward = {
  title: string;
  /** Its steps on the road, and how many are stamped. */
  steps: number;
  stamped: number;
  /** Its visa is stamped in the passport. */
  earned: boolean;
};

const WHOLE_STORY = "whole-story";

/** The arcs as the passport has them, so the two can't disagree. */
export function arcAwards(
  progress: ProgressState,
  paths: readonly PathInfo[],
): ArcAward[] {
  const path = paths.find((p) => p.id === WHOLE_STORY);
  const arcs = path
    ? readerArcs(path, pathProgress(progress, path))
    : passportArcs(WHOLE_STORY, []);
  return (arcs ?? []).map((a) => ({
    title: a.title,
    steps: a.stops.length,
    stamped: a.stops.filter((x) => x.got).length,
    earned: arcDone(a),
  }));
}

export type BiblePanel = {
  arcs: ArcAward[];
  awards: BibleAward[];
  earned: number;
  total: number;
};

/** The panel's rows with their count. */
export const panelOf = (
  arcs: ArcAward[],
  awards: BibleAward[],
): BiblePanel => ({
  arcs,
  awards,
  earned: arcs.filter((a) => a.earned).length + bibleAwardsEarned(awards),
  total: arcs.length + BIBLE_AWARDS_TOTAL,
});

export const biblePanel = (
  j: Parameters<typeof journeyBibleAwards>[0] & { progress: ProgressState },
  paths: readonly PathInfo[],
) => panelOf(arcAwards(j.progress, paths), journeyBibleAwards(j));
