"use client";

import { useProgress } from "@/lib/progress/hooks";
import { READER_MODES, type ReaderMode } from "@/lib/progress/model";
import { readerMode } from "@/lib/progress/rules";
import { setMode } from "@/lib/progress/store";
import { ChoiceRow } from "./reading-settings";

/** Explorer or Scholar, on the Settings page (Rob, 2026-12-15: out of the badge menu). */
export function ModeSetting() {
  const progress = useProgress();
  const mode = progress ? readerMode(progress) : "explorer";
  return (
    <ChoiceRow<ReaderMode>
      label="Mode"
      hint={
        mode === "explorer"
          ? "Explorer: read and listen freely; questions are optional."
          : "Scholar: answer a chapter's questions to pass it."
      }
      value={mode}
      onChange={setMode}
      options={READER_MODES.map((m) => ({
        value: m,
        label: m === "explorer" ? "Explorer" : "Scholar",
      }))}
    />
  );
}
