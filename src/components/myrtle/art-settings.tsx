"use client";

import type { Ref } from "react";
import {
  DEFAULT_PREFS,
  setAiArt,
  setHideNudity,
  useAiArt,
  useHideNudity,
} from "@/lib/prefs";
import { SettingsSheet, Switch } from "./reading-settings";

/**
 * The art settings drill-down from the My Journey menu (Rob, 2026-12-08):
 * whether the AI sketches show (on or off since 2026-12-09, when the
 * finished AI paintings were retired), and whether artworks with nudity are
 * swapped.
 * The same frame and controls as Reading settings.
 */
export function ArtSettingsSheet({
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
      title="Art settings"
      onReset={() => {
        setAiArt(DEFAULT_PREFS.aiArt);
        setHideNudity(DEFAULT_PREFS.hideNudity);
      }}
    >
      <ArtSettingsControls />
    </SettingsSheet>
  );
}

export function ArtSettingsControls() {
  const ai = useAiArt();
  const hide = useHideNudity();
  return (
    <div className="divide-y divide-rule/60">
      <Switch
        label="AI sketches"
        hint={
          ai === "on"
            ? "Unfinished, faceless sketches stand in where there is no painting or photo yet."
            : "Only openly licensed art: paintings, photos and manuscripts."
        }
        checked={ai === "on"}
        onChange={(on) => setAiArt(on ? "on" : "off")}
      />
      <Switch
        label="Hide artworks with nudity"
        hint="Shows another picture in place of paintings and statues with nudity."
        checked={hide}
        onChange={setHideNudity}
      />
    </div>
  );
}
