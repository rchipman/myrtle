"use client";

import { useState } from "react";
import type { DiveInsert } from "@/lib/content/schema";
import { formatRef, isValidRef } from "@/lib/bible/reference";
import { PANEL_RAISED } from "@/lib/ui";
import { cn } from "@/lib/cn";
import { Portrait } from "@/components/myrtle/portrait";

type Dating = Extract<DiveInsert, { kind: "dating" }>;
type Tree = Extract<DiveInsert, { kind: "tree" }>;

const yearLabel = (y: number) => (y < 0 ? `${-y} BC` : `AD ${y}`);

/**
 * The dating piece: a date line with each reading's span drawn on it. Tap a
 * reading to see what it holds and who holds it; the span lights on the line.
 */
export function DiveDating({
  insert,
  sourceTitles,
}: {
  insert: Dating;
  /** source id to title, for the foot of each reading */
  sourceTitles: Record<string, string>;
}) {
  const [open, setOpen] = useState(0);
  const lo = Math.min(...insert.positions.map((p) => p.from));
  const hi = Math.max(...insert.positions.map((p) => p.to));
  const span = Math.max(hi - lo, 1);
  const pos = (y: number) => `${((y - lo) / span) * 100}%`;
  const cur = insert.positions[open];
  return (
    <div className={cn(PANEL_RAISED, "my-8 p-4 font-ui sm:p-5")}>
      <p className="type-kicker text-ink">{insert.title}</p>
      <div
        className="relative mt-5 h-10"
        role="img"
        aria-label={`Date line from ${yearLabel(lo)} to ${yearLabel(hi)}. ${insert.positions
          .map((p) => `${p.label}: ${yearLabel(p.from)} to ${yearLabel(p.to)}`)
          .join(". ")}`}
      >
        <div className="absolute inset-x-0 top-1/2 h-px bg-rule-strong" />
        {insert.positions.map((p, i) => (
          <span
            key={p.label}
            aria-hidden
            className={cn(
              "absolute top-1/2 h-3 -translate-y-1/2 rounded-full transition-colors motion-reduce:transition-none",
              i === open ? "bg-ink" : "bg-ink-muted/40",
            )}
            style={{
              left: pos(p.from),
              width: `max(${pos(p.to)} - ${pos(p.from)}, 0.75rem)`,
            }}
          />
        ))}
      </div>
      <div className="mt-1 flex justify-between text-xs text-ink-muted tabular-nums">
        <span>{yearLabel(lo)}</span>
        <span>{yearLabel(hi)}</span>
      </div>
      <div role="tablist" className="mt-4 flex flex-wrap gap-2">
        {insert.positions.map((p, i) => (
          <button
            key={p.label}
            type="button"
            role="tab"
            aria-selected={i === open}
            onClick={() => setOpen(i)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-sm",
              i === open
                ? "border-ink bg-ink text-page"
                : "border-rule-strong hover:bg-surface",
            )}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="mt-4">
        <p className="text-xs text-ink-muted tabular-nums">
          {yearLabel(cur.from)} to {yearLabel(cur.to)}
        </p>
        <p className="mt-1 text-base leading-relaxed">{cur.text}</p>
        <p className="mt-3 border-t border-rule pt-2 text-xs text-ink-muted">
          {cur.sources.map((id) => sourceTitles[id] ?? id).join(" · ")}
        </p>
      </div>
    </div>
  );
}

/**
 * A family tree that opens: tap a person for a line on them. Someone Myrtle
 * has a medallion for wears it at the start of their pill, and larger beside
 * their name once open (dive-tree-medallions, mock A); the rest keep a plain
 * pill of the same height, so the rows keep an even beat.
 */
export function DiveTree({
  insert,
  faces = {},
}: {
  insert: Tree;
  /** tree person id → portrait id (treeFaces in lib/content/dive-tree.ts) */
  faces?: Record<string, string>;
}) {
  const root =
    insert.people.find((p) => !p.parent && !p.spouse) ?? insert.people[0];
  const [openId, setOpenId] = useState<string>(root.id);
  const open = insert.people.find((p) => p.id === openId) ?? root;
  const kids = (id: string) => insert.people.filter((p) => p.parent === id);
  const spouses = (id: string) => insert.people.filter((p) => p.spouse === id);

  // plain functions, not components made in render: a component would
  // remount the whole tree on every press and drop the keyboard's focus
  const person = (p: Tree["people"][number]) => (
    <button
      type="button"
      onClick={() => setOpenId(p.id)}
      aria-pressed={openId === p.id}
      data-tree-person={p.id}
      className={cn(
        "inline-flex min-h-[2.375rem] items-center gap-2 rounded-md border px-2.5 py-1 text-left text-sm",
        faces[p.id] && "pl-1.5",
        openId === p.id
          ? "border-ink bg-ink text-page"
          : "border-rule-strong bg-surface hover:bg-surface-sunken",
      )}
    >
      {faces[p.id] && <Portrait id={faces[p.id]} size={28} accentRing alt="" />}
      {p.name}
    </button>
  );
  const node = (id: string) => {
    const p = insert.people.find((x) => x.id === id)!;
    const c = kids(id);
    const m = spouses(id);
    return (
      <li key={id} className="relative">
        {m.length === 0 ? (
          person(p)
        ) : (
          // a married couple on one line, joined by a short rule
          <span className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-1">
            {person(p)}
            {m.map((s) => (
              <span key={s.id} className="inline-flex items-center gap-1.5">
                <span aria-hidden className="h-px w-3 bg-rule-strong" />
                <span className="sr-only">married to</span>
                {person(s)}
              </span>
            ))}
          </span>
        )}
        {c.length > 0 && (
          <ul className="mt-2 ml-3 space-y-2 border-l border-rule-strong pl-4">
            {c.map((k) => node(k.id))}
          </ul>
        )}
      </li>
    );
  };

  return (
    <div className={cn(PANEL_RAISED, "my-8 p-4 font-ui sm:p-5")}>
      <p className="type-kicker text-ink">{insert.title}</p>
      <div className="mt-4 grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <ul>{node(root.id)}</ul>
        <div aria-live="polite" className="sm:border-l sm:border-rule sm:pl-5">
          <div className="flex items-center gap-4">
            {faces[open.id] && (
              <Portrait id={faces[open.id]} size={72} accentRing alt="" />
            )}
            <p className="font-read text-xl leading-tight font-medium">
              {open.name}
            </p>
          </div>
          <p className="mt-2 text-base leading-relaxed">{open.text}</p>
          {open.refs.length > 0 && (
            <p className="mt-2 text-xs text-ink-muted">
              {open.refs
                .map((r) => (isValidRef(r) ? formatRef(r) : r))
                .join(" · ")}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
