"use client";

import { useState } from "react";
import { JourneyStation } from "@/components/myrtle/journey-station";
import { STATIONS } from "./fixtures";

/** Locked → unlocked reveal, with a button to replay it. */
export function UnlockDemo() {
  const [unlocked, setUnlocked] = useState(false);
  return (
    <div>
      <ol className="flex flex-wrap items-start gap-2">
        {STATIONS.map((s, i) => (
          <li key={s.number} className="flex items-start">
            <JourneyStation
              {...s}
              locked={s.place === "Jerusalem" ? !unlocked : s.locked}
            />
            {i < STATIONS.length - 1 && (
              <span
                aria-hidden
                className="mt-[2.875rem] h-px w-4 border-t-2 border-dashed border-rule-strong"
              />
            )}
          </li>
        ))}
      </ol>
      <button
        type="button"
        onClick={() => setUnlocked((u) => !u)}
        className="mt-4 rounded-full border border-ink px-4 py-1.5 font-ui text-sm font-medium hover:bg-ink hover:text-on-ink"
      >
        {unlocked ? "Lock Jerusalem again" : "Unlock Jerusalem"}
      </button>
    </div>
  );
}
