"use client";

import { useSyncExternalStore } from "react";
import {
  REVIEW_ACTIVE_KEY,
  REVIEW_CHANGE_EVENT,
  restoreOwnReading,
} from "@/lib/dev/review-storage";
import { presetTitle } from "@/lib/dev/review-names";

/**
 * On every page while a review state is applied (/tfl/state): which state
 * the page is showing, and the way back to the reader's own reading, put
 * back exactly as it was. Dev and review builds only (the root layout
 * renders it under the same test as the /tfl pages). A strip at the top of
 * the page, in the flow, so it covers nothing; its action is an underlined text
 * link, so the page's own filled button stays the one primary.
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
    const active = raw ? JSON.parse(raw) : {};
    names =
      active.titles ??
      (active.presets ?? []).map((name: string) => presetTitle({ name }));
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
}: {
  names: string[];
  /** Left out in a specimen, where the button does nothing. */
  onBack?: () => void;
}) {
  return (
    <div
      role="status"
      className="border-b border-rule bg-surface-sunken px-4 py-1 font-ui print:hidden md:px-12"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-(--space-3)">
        <span className="type-ui-label text-ink-muted md:type-ui-label-s">
          Review state:{" "}
          <span className="text-ink">{names.join(", ") || "unnamed"}</span>
        </span>
        {/* The tertiary text link (underlined, like "Keep my portrait"), so
            it reads as the bar's one action; 44px to tap at every width. */}
        <button
          type="button"
          className="inline-flex min-h-11 items-center font-ui type-ui-label text-ink underline underline-offset-4 hover:text-ink-muted focus-visible:outline-2 focus-visible:outline-focus md:type-ui-label-s"
          onClick={onBack}
        >
          Back to my own reading
        </button>
      </div>
    </div>
  );
}
