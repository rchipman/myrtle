"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { IndexItem } from "@/lib/content/status-index";

const PAGE = 200;

type Filters = { q: string; type: string; book: string; has: string };

/** The filters live in the address, so /status can link straight to a view. */
function readUrl(): Filters {
  const p = new URLSearchParams(window.location.search);
  return {
    q: p.get("q") ?? "",
    type: p.get("type") ?? "",
    book: p.get("book") ?? "",
    has: p.get("has") ?? "",
  };
}

export function StatusFinder({
  items,
  types,
  books,
}: {
  items: IndexItem[];
  types: { id: string; label: string }[];
  books: { osis: string; name: string }[];
}) {
  const [f, setF] = useState<Filters>({ q: "", type: "", book: "", has: "" });
  const [shown, setShown] = useState(PAGE);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only known in the browser
  useEffect(() => setF(readUrl()), []);

  const set = (patch: Partial<Filters>) => {
    const next = { ...f, ...patch };
    setF(next);
    setShown(PAGE);
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(next)) if (v) p.set(k, v);
    const qs = p.toString();
    window.history.replaceState(
      null,
      "",
      qs ? `?${qs}` : window.location.pathname,
    );
  };

  const hasWords = useMemo(
    () =>
      [
        ...new Set(
          items
            .filter((i) => !f.type || i.type === f.type)
            .flatMap((i) => i.has),
        ),
      ].sort(),
    [items, f.type],
  );

  const words = f.q.toLowerCase().split(/\s+/).filter(Boolean);
  const found = items.filter(
    (i) =>
      (!f.type || i.type === f.type) &&
      (!f.book || i.books?.includes(f.book)) &&
      (!f.has || i.has.includes(f.has)) &&
      words.every((w) =>
        `${i.title} ${i.sub ?? ""} ${i.has.join(" ")} ${i.draft ? "draft" : "approved"}`
          .toLowerCase()
          .includes(w),
      ),
  );
  const count = (t: string) =>
    items.filter(
      (i) =>
        i.type === t &&
        (!f.book || i.books?.includes(f.book)) &&
        (!f.has || i.has.includes(f.has)),
    ).length;

  const chip = (on: boolean) =>
    `rounded-full border px-3 py-1 text-sm ${
      on
        ? "border-ink bg-ink text-on-ink"
        : "border-rule bg-surface-raised hover:border-ink"
    }`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={f.q}
          onChange={(e) => set({ q: e.target.value })}
          placeholder="Search: Shechem, narrated, full sheet…"
          aria-label="Search everything built"
          className="w-full max-w-md rounded-lg border border-rule bg-surface-raised px-3 py-2"
        />
        <select
          value={f.book}
          onChange={(e) => set({ book: e.target.value })}
          aria-label="Book"
          className="rounded-lg border border-rule bg-surface-raised px-3 py-2"
        >
          <option value="">All books</option>
          {books.map((b) => (
            <option key={b.osis} value={b.osis}>
              {b.name}
            </option>
          ))}
        </select>
        <select
          value={f.has}
          onChange={(e) => set({ has: e.target.value })}
          aria-label="Has"
          className="rounded-lg border border-rule bg-surface-raised px-3 py-2"
        >
          <option value="">Has anything</option>
          {hasWords.map((h) => (
            <option key={h} value={h}>
              Has {h}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Type">
        <button
          type="button"
          className={chip(!f.type)}
          onClick={() => set({ type: "" })}
        >
          All
        </button>
        {types.map((t) => {
          const n = count(t.id);
          return (
            <button
              key={t.id}
              type="button"
              className={chip(f.type === t.id)}
              onClick={() => set({ type: f.type === t.id ? "" : t.id })}
              disabled={!n}
            >
              {t.label}{" "}
              <span className="tabular-nums opacity-70">
                {n.toLocaleString()}
              </span>
            </button>
          );
        })}
      </div>

      <p className="text-sm text-ink-muted">
        {found.length.toLocaleString()} found
      </p>

      <ul className="divide-y divide-rule rounded-lg border border-rule">
        {found.slice(0, shown).map((i) => (
          <li
            key={`${i.type}:${i.href}`}
            className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-3 py-2"
          >
            <Link href={i.href} className="font-medium hover:underline">
              {i.title}
            </Link>
            <span className="text-xs text-ink-muted">
              {types.find((t) => t.id === i.type)?.label}
              {i.sub ? ` · ${i.sub}` : ""}
            </span>
            <span className="flex flex-wrap gap-1">
              {i.has.map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => set({ has: h })}
                  className="rounded bg-surface-sunken px-1.5 text-xs hover:bg-gilt/40"
                >
                  {h}
                </button>
              ))}
              {!i.draft && (
                <span className="rounded bg-ink px-1.5 text-xs text-on-ink">
                  approved
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
      {found.length > shown && (
        <button
          type="button"
          onClick={() => setShown(shown + PAGE)}
          className={chip(false)}
        >
          Show {Math.min(PAGE, found.length - shown)} more
        </button>
      )}
    </div>
  );
}
