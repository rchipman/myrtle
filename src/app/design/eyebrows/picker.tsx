"use client";

import { useState, useSyncExternalStore } from "react";
import { Check, Copy, Download, RotateCcw } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * The picks on /design/eyebrows: one option per kind, or "something else"
 * with a note, saved on this device and exported as JSON to hand back.
 */

export type PickKind = {
  id: string;
  title: string;
  options: Array<{ id: string; name: string }>;
  recommended: string;
};

type Choice = { pick?: string; request?: string };
type Picks = Record<string, Choice>;

export const OTHER = "other";
const KEY = "myrtle:design:eyebrow-picks";
const EMPTY: Picks = {};
const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cached: Picks = EMPTY;

function read(): Picks {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return cached;
  }
  if (raw === cachedRaw) return cached;
  cachedRaw = raw;
  try {
    cached = raw ? (JSON.parse(raw) as Picks) : EMPTY;
  } catch {
    cached = EMPTY;
  }
  return cached;
}

function write(next: Picks) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // storage blocked: keep the picks in memory for this visit
    cachedRaw = JSON.stringify(next);
    cached = next;
  }
  for (const l of listeners) l();
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => e.key === KEY && l();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

function usePicks() {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

function update(kind: string, change: Choice) {
  const all = read();
  write({ ...all, [kind]: { ...all[kind], ...change } });
}

/** The radio under one option's specimen. */
export function PickRadio({
  kind,
  option,
  label,
  recommended,
}: {
  kind: string;
  option: string;
  label: string;
  recommended: boolean;
}) {
  const picks = usePicks();
  const on = picks[kind]?.pick === option;
  return (
    <label
      className={cn(
        "mt-3 flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 font-ui text-sm transition-colors",
        on
          ? "border-ink bg-surface-sunken text-ink"
          : "border-rule text-ink-muted hover:border-rule-strong hover:text-ink",
      )}
    >
      <input
        type="radio"
        name={`pick-${kind}`}
        value={option}
        checked={on}
        onChange={() => update(kind, { pick: option })}
        className="accent-current"
      />
      <span className="flex-1">
        {on ? "Picked" : "Pick"} <span className="sr-only">{label}</span>
      </span>
      {recommended && (
        <span className="inline-flex items-center gap-1 rounded-full border border-rule-strong px-2 py-0.5 text-xs font-medium text-ink">
          <Check aria-hidden className="size-3" strokeWidth={3} />
          My pick
        </span>
      )}
    </label>
  );
}

/** "Something else" for one kind: a radio and a note to describe it. */
export function RequestBox({ kind }: { kind: string }) {
  const picks = usePicks();
  const choice = picks[kind] ?? {};
  const on = choice.pick === OTHER;
  return (
    <div className="mt-4 rounded-lg border border-rule p-4">
      <label className="flex cursor-pointer items-center gap-2 font-ui text-sm">
        <input
          type="radio"
          name={`pick-${kind}`}
          value={OTHER}
          checked={on}
          onChange={() => update(kind, { pick: OTHER })}
          className="accent-current"
        />
        Something else: describe it below
      </label>
      <label className="mt-3 block font-ui text-sm text-ink-muted">
        <span className="sr-only">
          Describe a new option, or add a note to your pick
        </span>
        <textarea
          rows={2}
          value={choice.request ?? ""}
          onChange={(e) => update(kind, { request: e.target.value })}
          placeholder="A new option to try, or a note on your pick (for example: like B, but at 14px)"
          className="block w-full resize-y rounded-md border border-rule bg-page px-3 py-2 font-ui text-sm text-ink placeholder:text-ink-faint focus:border-ink focus:outline-none"
        />
      </label>
    </div>
  );
}

/** A fixed bar: how many kinds are picked, and the JSON to hand back. */
export function ExportBar({ kinds }: { kinds: PickKind[] }) {
  const picks = usePicks();
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(false);
  const done = kinds.filter((k) => picks[k.id]?.pick).length;

  const json = () =>
    JSON.stringify(
      {
        page: "/design/eyebrows",
        exported: new Date().toISOString(),
        picks: Object.fromEntries(
          kinds.map((k) => {
            const c = picks[k.id] ?? {};
            const name =
              c.pick === OTHER
                ? "Something else"
                : k.options.find((o) => o.id === c.pick)?.name;
            return [
              k.id,
              {
                kind: k.title,
                pick: c.pick ?? null,
                pickName: name ?? null,
                recommended: k.recommended,
                request: c.request?.trim() || null,
              },
            ];
          }),
        ),
      },
      null,
      2,
    );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(json());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setOpen(true);
    }
  };

  const download = () => {
    const url = URL.createObjectURL(
      new Blob([json()], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "eyebrow-picks.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const button =
    "inline-flex items-center gap-1.5 rounded-full border border-rule-strong px-3 py-1.5 font-ui text-sm text-ink hover:bg-surface-sunken";

  return (
    <div className="fixed right-4 bottom-4 z-50 w-[min(26rem,calc(100vw-2rem))] rounded-xl border border-rule bg-surface-raised p-4 shadow-lift">
      <div className="flex items-center justify-between gap-3">
        <p className="font-ui text-sm">
          <span className="font-semibold tabular-nums">
            {done} of {kinds.length}
          </span>{" "}
          <span className="text-ink-muted">kinds picked</span>
        </p>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="font-ui text-sm text-ink-muted underline-offset-4 hover:text-ink hover:underline"
        >
          {open ? "Hide JSON" : "Show JSON"}
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={copy} className={button}>
          {copied ? (
            <Check aria-hidden className="size-4" />
          ) : (
            <Copy aria-hidden className="size-4" />
          )}
          {copied ? "Copied" : "Copy JSON"}
        </button>
        <button type="button" onClick={download} className={button}>
          <Download aria-hidden className="size-4" />
          Download
        </button>
        <button
          type="button"
          onClick={() => {
            if (window.confirm("Clear every pick and note on this page?"))
              write({});
          }}
          className={cn(button, "text-ink-muted")}
        >
          <RotateCcw aria-hidden className="size-4" />
          Clear
        </button>
      </div>
      {open && (
        <pre className="mt-3 max-h-64 overflow-auto rounded-md bg-surface-sunken p-3 font-mono text-xs">
          {json()}
        </pre>
      )}
    </div>
  );
}
