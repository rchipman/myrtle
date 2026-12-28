"use client";

import type { MarkKind } from "@/lib/marks";
import { HeldGlyph, MarkGlyph } from "./mark-glyph";
import { recordOpen } from "@/lib/progress/store";
import { createContext, use, type ReactNode } from "react";
import { panelIsColumn, useReaderPanel } from "@/components/bible/reader-shell";
import type { MentionView } from "./mention-chip";
import { MentionEntry } from "./mention-entry";

/** What a name's panel entry is drawn from: its view, and its place map if any. */
export type MentionEntryData = { view: MentionView; placeMap?: ReactNode };

/**
 * The panel entries of the names in a chapter, each once, by glossary key:
 * the chips look theirs up here instead of each carrying its own copy. The
 * entry is drawn from its view when the panel opens it (seo-html-weight).
 */
const Entries = createContext<Record<string, MentionEntryData>>({});
export function MentionEntries({
  entries,
  children,
}: {
  entries: Record<string, MentionEntryData>;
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
  view,
  placeMap,
  map,
  mark,
  children,
}: {
  popId: string;
  /** Its glossary key. */
  mention: string;
  /** What the panel shows for it (else its entry in MentionEntries). */
  view?: MentionView;
  /** The place's still map, drawn on the server, for the panel entry. */
  placeMap?: ReactNode;
  /** The place's index id, when it can go on the chapter's map. */
  map?: string;
  /** Its glyph after the words (lib/marks.ts). */
  mark?: MarkKind;
  children: string;
}) {
  const panel = useReaderPanel();
  const entries = use(Entries);
  const data = view ? { view, placeMap } : entries[mention];
  return (
    <button
      type="button"
      popoverTarget={popId}
      aria-haspopup="dialog"
      data-mention={mention}
      className="mention-chip"
      onClick={(e) => {
        recordOpen("glossary", mention);
        if (!panel || !panelIsColumn() || !data) return;
        // the panel takes it: no sheet
        e.preventDefault();
        panel.show({
          key: mention,
          node: <MentionEntry view={data.view} map={data.placeMap} />,
          ...(map && { map }),
        });
      }}
    >
      <HeldGlyph text={children} glyph={<MarkGlyph mark={mark} />} />
    </button>
  );
}
