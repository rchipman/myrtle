"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/myrtle/button";

/** Approve, ask for changes, or decline a proposal; written to status.yaml. */
export function Decide({ id }: { id: string }) {
  const router = useRouter();
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(decision: "approved" | "changes" | "declined") {
    setBusy(true);
    setError(null);
    try {
      const r = await fetch("/tfl/requests/action", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: "decide", id, decision, reply }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? r.statusText);
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <textarea
        value={reply}
        onChange={(e) => setReply(e.target.value)}
        rows={2}
        aria-label={`Your reply on ${id}`}
        placeholder="Anything to add (needed for changes)"
        className="block w-full rounded-md border border-rule bg-page p-2 text-sm text-ink"
      />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={busy} onClick={() => send("approved")}>
          Approve
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={busy || !reply.trim()}
          onClick={() => send("changes")}
        >
          Ask for changes
        </Button>
        <Button
          variant="quiet"
          size="sm"
          disabled={busy}
          onClick={() => send("declined")}
        >
          Decline
        </Button>
      </div>
      {error && (
        <p className="text-sm text-ink" role="alert">
          Not saved: {error}
        </p>
      )}
    </div>
  );
}

const KEY = "myrtle-tfl-requests-visits";
/** A gap this long between views starts a new visit. */
const NEW_VISIT = 30 * 60_000;

/**
 * What changed since Rob's previous visit to this page. This browser keeps
 * when he last looked; a look more than half an hour after the one before
 * starts a new visit, and the earlier one becomes "since".
 */
export function SinceLastVisit({
  entries,
}: {
  entries: { at: string; kind: string; node: ReactNode }[];
}) {
  const [since, setSince] = useState<{ from: string; first: boolean }>();

  useEffect(() => {
    const now = new Date().toISOString();
    let v: { prev?: string; last?: string } = {};
    try {
      v = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    } catch {}
    if (!v.last || Date.parse(now) - Date.parse(v.last) > NEW_VISIT)
      v.prev = v.last;
    v.last = now;
    localStorage.setItem(KEY, JSON.stringify(v));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
    setSince(
      v.prev
        ? { from: v.prev, first: false }
        : // First visit from this browser: the last day.
          {
            from: new Date(Date.now() - 86_400_000).toISOString(),
            first: true,
          },
    );
  }, []);

  if (!since) return null;
  // Items carry a day (the local one they were logged on); commits a time.
  const d = new Date(since.from);
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const fresh = entries.filter((e) =>
    e.at.length === 10 ? e.at >= day : Date.parse(e.at) >= d.getTime(),
  );
  const label = !since.first
    ? `since ${d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}`
    : "in the last day (first visit from this browser)";

  const work = fresh.filter((e) => e.kind !== "commit");
  const commits = fresh.filter((e) => e.kind === "commit");
  const list = (xs: typeof entries) => (
    <ul className="divide-y divide-rule rounded-lg border border-rule bg-page text-sm">
      {xs.map((e, n) => (
        <li key={n}>{e.node}</li>
      ))}
    </ul>
  );

  return (
    <div className="space-y-3">
      <p className="text-xs text-ink-muted">
        {fresh.length
          ? `${work.length} item${work.length === 1 ? "" : "s"} done or decided, and ${commits.length} commit${commits.length === 1 ? "" : "s"}, ${label}.`
          : `Nothing new ${label}.`}
      </p>
      {work.length > 0 && list(work)}
      {commits.length > 0 && (
        <details className="space-y-2">
          <summary className="cursor-pointer text-sm text-ink-muted">
            The commits ({commits.length})
          </summary>
          {list(commits)}
        </details>
      )}
    </div>
  );
}
