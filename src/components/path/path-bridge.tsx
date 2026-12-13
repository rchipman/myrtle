"use client";
/**
 * On an idea page, for an idea that is part of a Path session: a quiet note
 * offering to start the path at that session. Shown at most once per page
 * view, not to a path reader already on that session, not when the reader
 * came here from the session itself, and not once closed (for this tab).
 */
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { X } from "lucide-react";
import { usePath, usePathProgress } from "./path-context";
import { useReturn } from "@/lib/path-return";
import { sessionForIdea } from "@/lib/progress/path";
import { PANEL_INSET } from "@/lib/ui";
import { cn } from "@/lib/cn";

const KEY = "myrtle-bridge-closed";
const EVENT = "myrtle-bridge-change";

function closedSessions(): string {
  try {
    return sessionStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}
function close(session: string) {
  try {
    const now = closedSessions().split(" ").filter(Boolean);
    sessionStorage.setItem(KEY, [...now, session].join(" "));
  } catch {
    // can't remember: it stays closed for this view
  }
  window.dispatchEvent(new Event(EVENT));
}
function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

export function PathBridge({ idea }: { idea: string }) {
  const path = usePath();
  const p = usePathProgress();
  const back = useReturn();
  const closed = useSyncExternalStore(subscribe, closedSessions, () => null);
  const [gone, setGone] = useState(false);
  const found = path && sessionForIdea(path, idea);
  if (!path || !found || !p || closed === null || gone) return null;
  const { n, session } = found;
  if (closed.split(" ").includes(session.id)) return null;
  if (back?.session === session.id) return null;
  // a reader already walking the path, who is on this very step
  if (p.started && p.current?.id === session.id) return null;
  if (p.sessions[n - 1]?.complete) return null;

  return (
    <aside
      aria-label="The Path"
      className={cn(
        PANEL_INSET,
        "mt-(--space-5) flex max-w-3xl items-start gap-(--space-3) py-(--space-3) pr-(--space-2) pl-(--space-4)",
      )}
    >
      <p className="flex-1 py-1 type-ui-label leading-relaxed text-ink">
        This is part of Step {n} of {path.title}.{" "}
        <Link
          href={`/path/${session.id}`}
          className="underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
        >
          Start the path here?
        </Link>
      </p>
      <button
        type="button"
        onClick={() => {
          setGone(true);
          close(session.id);
        }}
        aria-label="Close"
        className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <X aria-hidden className="size-4" />
      </button>
    </aside>
  );
}
