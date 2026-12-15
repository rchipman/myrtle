"use client";

import { useSyncExternalStore } from "react";
import { Button } from "@/components/myrtle/button";
import {
  REVIEW_ACTIVE_KEY,
  REVIEW_CHANGE_EVENT,
  restoreOwnReading,
} from "@/lib/dev/review-state";
import { PANEL_FLOATING } from "@/lib/ui";

/**
 * On every page while a review state is applied (/tfl/state): which state
 * the page is showing, and the way back to the reader's own reading, put
 * back exactly as it was. Dev and review builds only (the root layout
 * renders it under the same test as the /tfl pages).
 */
function subscribe(on: () => void) {
  window.addEventListener("storage", on);
  window.addEventListener(REVIEW_CHANGE_EVENT, on);
  return () => {
    window.removeEventListener("storage", on);
    window.removeEventListener(REVIEW_CHANGE_EVENT, on);
  };
}
const read = () => localStorage.getItem(REVIEW_ACTIVE_KEY);

export function ReviewStateBar() {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  let names: string[] = [];
  try {
    names = raw ? (JSON.parse(raw).presets ?? []) : [];
  } catch {}
  if (!raw) return null;
  return (
    <ReviewStateBarView
      names={names}
      onBack={() => {
        restoreOwnReading(localStorage);
        window.dispatchEvent(new Event(REVIEW_CHANGE_EVENT));
        location.reload();
      }}
    />
  );
}

export function ReviewStateBarView({
  names,
  onBack,
  inline = false,
}: {
  names: string[];
  /** Left out in a specimen, where the button does nothing. */
  onBack?: () => void;
  /** A specimen in place, not fixed to the corner (the design system). */
  inline?: boolean;
}) {
  return (
    <div
      role="status"
      className={`${PANEL_FLOATING} ${inline ? "inline-flex" : "fixed bottom-3 left-3 z-50 flex"} max-w-[calc(100vw-1.5rem)] items-center gap-3 py-2 pr-2 pl-4 font-ui print:hidden`}
    >
      <span className="type-ui-label-s text-ink">
        Review state: <code>{names.join(", ") || "unnamed"}</code>
      </span>
      <Button size="sm" onClick={onBack}>
        Back to my own reading
      </Button>
    </div>
  );
}
