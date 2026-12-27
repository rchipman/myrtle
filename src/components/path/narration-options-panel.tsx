"use client";

import { Disclosure } from "@/components/myrtle/disclosure";
import { ReadingSettingsControls } from "@/components/myrtle/reading-settings";
import { useOptionsAsk } from "@/lib/narration-options";
import {
  useAsides,
  useCaptions,
  useFollowAlong,
  useHideNudity,
  usePictureTalk,
  useReadQuestions,
} from "@/lib/prefs";

/**
 * What the narration includes, on the first slide of a path's first stop
 * (narration-options, Rob, 2026-12-22). A reader who has never seen the
 * choices gets the switches open, and the narrator says them
 * (stop-narration.ts's options line); after that one quiet line says what is
 * on, and its fold opens the same switches. The Settings switches, not a
 * second set.
 */
export function NarrationOptionsPanel() {
  const ask = useOptionsAsk();
  const follow = useFollowAlong();
  const captions = useCaptions();
  const pictures = usePictureTalk();
  const asides = useAsides();
  const questions = useReadQuestions();
  const nudity = useHideNudity();

  const on = [
    follow && "follow along",
    captions && "captions",
    pictures && "pictures described",
    asides && "asides",
    questions && "questions",
  ].filter(Boolean) as string[];
  const summary = on.length
    ? `On: ${on.join(", ")}${nudity ? "; artworks with nudity hidden" : ""}`
    : "Only the reading is read aloud";

  return (
    <Disclosure
      flat
      key={ask ? "first" : "later"}
      defaultOpen={ask}
      className="mx-auto mb-(--space-4) max-w-2xl"
      title={ask ? "Choose what the narration includes" : summary}
      hint={ask ? undefined : "Change"}
    >
      <div data-narration-options className="pb-3">
        <ReadingSettingsControls part="narration" />
      </div>
    </Disclosure>
  );
}
