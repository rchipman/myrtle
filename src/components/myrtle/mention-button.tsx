"use client";

import type { ReactNode } from "react";
import { panelIsColumn, useReaderPanel } from "@/components/bible/reader-shell";

/**
 * A name in the prose. In the Bible reader on a wide screen, pressing it
 * opens its entry in the side panel; anywhere else (an idea's page, a phone)
 * it opens its card as a sheet, through the popover it names.
 */
export function MentionButton({
  popId,
  mention,
  entry,
  map,
  children,
}: {
  popId: string;
  /** Its glossary key. */
  mention: string;
  /** What the panel shows for it. */
  entry: ReactNode;
  /** The place's index id, when it can go on the chapter's map. */
  map?: string;
  children: ReactNode;
}) {
  const panel = useReaderPanel();
  return (
    <button
      type="button"
      popoverTarget={popId}
      aria-haspopup="dialog"
      data-mention={mention}
      className="mention-chip"
      onClick={(e) => {
        if (!panel || !panelIsColumn()) return;
        // the panel takes it: no sheet
        e.preventDefault();
        panel.show({ key: mention, node: entry, ...(map && { map }) });
      }}
    >
      {children}
    </button>
  );
}
