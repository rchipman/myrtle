"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/myrtle/button";
import { PANEL_FLOATING } from "@/lib/ui";

/**
 * A note for Claude from any /tfl page (Rob, 2026-12-14). It posts to the
 * studio hub, always up on this machine, which writes it to status.yaml as
 * an inbox item, in his words, with the page as its ref; Claude picks it up
 * the next time it works. Dev only.
 */
const HUB = "http://studio.localhost:4400";

export function FeedbackBox() {
  const page = usePathname();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function send() {
    setBusy(true);
    setError(null);
    try {
      const r = await fetch(`${HUB}/action`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: "note", product: "myrtle", text, page }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? r.statusText);
      setSent(j.id);
      setText("");
    } catch (e) {
      const m = (e as Error).message;
      setError(m === "Failed to fetch" ? "the studio hub is not running" : m);
    } finally {
      setBusy(false);
    }
  }

  if (!open)
    return (
      <div className="fixed right-4 bottom-4 z-40 print:hidden">
        <Button size="sm" onClick={() => setOpen(true)}>
          Note for Claude
        </Button>
      </div>
    );

  return (
    <div
      className={`${PANEL_FLOATING} fixed right-4 bottom-4 z-40 w-80 max-w-[calc(100vw-2rem)] space-y-3 p-4 print:hidden`}
    >
      <label className="block space-y-1">
        <span className="type-ui-label-s text-ink">
          A note about <code>{page}</code>
        </span>
        <textarea
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setSent(null);
          }}
          rows={4}
          autoFocus
          className="block w-full rounded-md border border-rule bg-page p-2 text-sm text-ink"
          placeholder="What should change, or what you think…"
        />
      </label>
      {sent && (
        <p className="text-sm text-ink-muted" role="status">
          Logged as <code>{sent}</code>.{" "}
          <a href={`${HUB}/p/myrtle/status`} className="underline">
            Studio
          </a>
        </p>
      )}
      {error && (
        <p className="text-sm text-ink" role="alert">
          Not logged: {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="quiet" size="sm" onClick={() => setOpen(false)}>
          Close
        </Button>
        <Button size="sm" disabled={busy || !text.trim()} onClick={send}>
          {busy ? "Sending…" : "Send"}
        </Button>
      </div>
    </div>
  );
}
