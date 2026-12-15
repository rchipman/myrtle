"use client";

import type { ReactNode, Ref } from "react";
import { DEFAULT_PREFS, setAiArt, setHideNudity } from "@/lib/prefs";
import { useProgress } from "@/lib/progress/hooks";
import { READER_MODES, type ReaderMode } from "@/lib/progress/model";
import { readerMode } from "@/lib/progress/rules";
import { setMode } from "@/lib/progress/store";
import { ArtSettingsControls } from "./art-settings";
import {
  ChoiceRow,
  Preview,
  ReadingSettingsControls,
  SettingsSheet,
  resetAll,
} from "./reading-settings";

/**
 * Every setting in one sheet, from the My Journey menu's Settings row (Rob,
 * 2026-12-15: the badge holds what readers reach for often, the rest folds
 * away): reading, art, and Explorer or Scholar. Reset leaves the mode alone.
 */
export function AllSettingsSheet({
  ref,
  onBack,
}: {
  ref: Ref<HTMLDialogElement>;
  onBack?: () => void;
}) {
  return (
    <SettingsSheet
      ref={ref}
      onBack={onBack}
      title="Settings"
      onReset={() => {
        resetAll();
        setAiArt(DEFAULT_PREFS.aiArt);
        setHideNudity(DEFAULT_PREFS.hideNudity);
      }}
      top={<Preview />}
    >
      <Section title="Reading">
        <ReadingSettingsControls />
      </Section>
      <Section title="Art">
        <ArtSettingsControls />
      </Section>
      <Section title="Questions">
        <ModeRow />
      </Section>
    </SettingsSheet>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="pt-3 first:pt-2">
      <h3 className="type-kicker text-ink-muted">{title}</h3>
      {children}
    </section>
  );
}

function ModeRow() {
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
