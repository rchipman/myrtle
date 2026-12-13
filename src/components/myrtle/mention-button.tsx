"use client";

import type { MarkKind } from "@/lib/marks";
import { MarkGlyph } from "./mark-glyph";
import { recordOpen } from "@/lib/progress/store";
import { createContext, use, type ReactNode } from "react";
import { panelIsColumn, useReaderPanel } from "@/components/bible/reader-shell";

/**
 * The panel entries of the names in a chapter, each once, by glossary key:
 * the chips look theirs up here instead of each carrying its own copy.
 */
const Entries = createContext<Record<string, ReactNode>>({});
export function MentionEntries({
  entries,
  children,
}: {
  entries: Record<string, ReactNode>;
  children: ReactNode;
}) {
  return <Entries value={entries}>{children}</Entries>;
}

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
  mark,
  children,
}: {
  popId: string;
  /** Its glossary key. */
  mention: string;
  /** What the panel shows for it (else its entry in MentionEntries). */
  entry?: ReactNode;
  /** The place's index id, when it can go on the chapter's map. */
  map?: string;
  /** Its glyph after the words (lib/marks.ts). */
  mark?: MarkKind;
  children: ReactNode;
}) {
  const panel = useReaderPanel();
  const entries = use(Entries);
  const node = entry ?? entries[mention];
  return (
    <button
      type="button"
      popoverTarget={popId}
      aria-haspopup="dialog"
      data-mention={mention}
      className="mention-chip"
      onClick={(e) => {
        recordOpen("glossary", mention);
        if (!panel || !panelIsColumn() || !node) return;
        // the panel takes it: no sheet
        e.preventDefault();
        panel.show({ key: mention, node, ...(map && { map }) });
      }}
    >
      {children}
      <MarkGlyph mark={mark} />
    </button>
  );
}
