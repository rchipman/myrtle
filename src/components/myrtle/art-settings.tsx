"use client";

import { setAiArt, setHideNudity, useAiArt, useHideNudity } from "@/lib/prefs";
import { Switch } from "./reading-settings";

/**
 * The art settings, on the Settings page (Rob, 2026-12-15): whether the AI
 * sketches show (on or off since 2026-12-09, when the finished AI paintings
 * were retired), and whether artworks with nudity are swapped.
 */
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
