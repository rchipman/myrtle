"use client";
/**
 * Saving an echo (Rob, 2026-12-13: "allow the reader to save a connection
 * they like in their journal maybe and add their own connection note"): a
 * bookmark beside a link's badges, and once saved, the reader's own note
 * under the passage. Both live in the browser with the rest of progress and
 * show in the journal beside the saved verses.
 */
import { Bookmark } from "lucide-react";
import { useState } from "react";
import { useProgress } from "@/lib/progress/hooks";
import { echoId, type EchoRecord } from "@/lib/progress/model";
import { removeEcho, saveEcho } from "@/lib/progress/store";
import { cn } from "@/lib/cn";

export type EchoRef = Pick<EchoRecord, "book" | "other" | "link" | "chapter">;

function useSaved(r: EchoRef) {
  const p = useProgress();
  const id = echoId(r);
  const e = p?.echoes?.find((x) => echoId(x) === id);
  return e && !e.gone ? e : null;
}

/** The bookmark: save the echo to the journal, or let it go. */
export function SaveEchoButton(r: EchoRef) {
  const saved = useSaved(r);
  const [, to] = r.link.split(" > ");
  return (
    <button
      type="button"
      aria-pressed={!!saved}
      aria-label={
        saved
          ? `Saved: ${to}. Remove from your journal`
          : `Save ${to} to your journal`
      }
      data-tip={
        saved
          ? "Saved to your journal. Tap to remove"
          : "Save this echo to your journal"
      }
      onClick={() => (saved ? removeEcho(r) : saveEcho(r))}
      className={cn(
        "inline-flex size-8 items-center justify-center rounded-full transition-colors hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-focus",
        saved ? "text-gilt" : "text-ink-faint hover:text-ink",
      )}
    >
      <Bookmark aria-hidden size={16} fill={saved ? "currentColor" : "none"} />
    </button>
  );
}

/** Under a saved echo: the reader's own note on how the two connect. */
export function EchoNote(r: EchoRef) {
  const saved = useSaved(r);
  const [draft, setDraft] = useState<string | null>(null);
  if (!saved) return null;
  const value = draft ?? saved.note ?? "";
  const keep = () => {
    if (draft !== null && draft.trim() !== (saved.note ?? ""))
      saveEcho({ ...r, note: draft });
    setDraft(null);
  };
  return (
    <label className="mt-(--space-2) block">
      <span className="type-ui-label-s text-ink-muted">Your note</span>
      <textarea
        value={value}
        maxLength={4000}
        rows={value ? 3 : 2}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={keep}
        placeholder="How do they connect for you?"
        className="mt-1 w-full rounded-lg border border-rule bg-page p-2 font-read text-read--1 text-ink focus-visible:outline-2 focus-visible:outline-focus"
      />
    </label>
  );
}
