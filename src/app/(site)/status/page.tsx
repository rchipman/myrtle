import type { Metadata } from "next";
import Link from "next/link";
import {
  BUILT,
  COLUMNS,
  NEEDS_ROB,
  bookMatrix,
  mvpGoals,
  type Cell,
} from "@/lib/content/mvp-status";

export const metadata: Metadata = {
  title: "MVP status",
  robots: { index: false },
};

/**
 * Where the MVP stands (Rob, 2026-12-09): the goals in docs/plans/mvp.md
 * and a matrix of every book against each kind of work, all counted from the
 * content when the page renders. Not linked from the site.
 */
export default function Page() {
  const rows = bookMatrix();
  const goals = mvpGoals(rows);
  const groups = [...new Set(COLUMNS.map((c) => c.group))];

  return (
    <div className="space-y-(--space-6) py-10">
      <header className="max-w-3xl space-y-2">
        <h1 className="font-reading text-4xl font-medium">MVP status</h1>
        <p className="text-ink-muted">
          Counted from the content as it is now. The goals come from{" "}
          <code>docs/plans/mvp.md</code>; the book columns follow the hydration
          steps. Hidden from search and not linked anywhere.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold tracking-wide text-ink-muted uppercase">
          Goals
        </h2>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {goals.map((g, i) => {
            const share = g.of ? Math.min(1, g.n / g.of) : undefined;
            return (
              <li
                key={g.id}
                className="space-y-2 rounded-lg border border-rule bg-surface-raised p-4"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-medium">
                    <span className="text-ink-muted">{i + 1}. </span>
                    {g.title}
                  </h3>
                  <span className="shrink-0 tabular-nums">
                    {g.n.toLocaleString()}
                    {g.of !== undefined && (
                      <span className="text-ink-muted">
                        {" "}
                        / {g.of.toLocaleString()}
                      </span>
                    )}
                  </span>
                </div>
                {share !== undefined && (
                  <div
                    className="h-1.5 overflow-hidden rounded-full bg-surface-sunken"
                    role="img"
                    aria-label={`${Math.round(share * 100)}% done`}
                  >
                    <div
                      className={`h-full rounded-full ${share >= 1 ? "bg-ink" : "bg-gilt"}`}
                      style={{ width: `${share * 100}%` }}
                    />
                  </div>
                )}
                <p className="text-sm text-ink-muted">{g.done}</p>
                {g.detail && (
                  <p className="text-xs text-ink-muted">{g.detail}</p>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <section className="grid gap-(--space-5) sm:grid-cols-2">
        <List title="Built" items={BUILT} />
        <List title="Needs Rob" items={NEEDS_ROB} />
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold tracking-wide text-ink-muted uppercase">
          Books
        </h2>
        <Legend />
        <div className="overflow-x-auto rounded-lg border border-rule">
          <table className="w-max border-collapse text-xs">
            <thead className="bg-surface-raised">
              <tr>
                <th
                  rowSpan={2}
                  className="sticky left-0 z-10 bg-surface-raised p-2 text-left"
                >
                  Book
                </th>
                {groups.map((g) => (
                  <th
                    key={g}
                    colSpan={COLUMNS.filter((c) => c.group === g).length}
                    className="border-l border-rule p-2 text-left font-semibold tracking-wide text-ink-muted uppercase"
                  >
                    {g}
                  </th>
                ))}
              </tr>
              <tr>
                {COLUMNS.map((c, i) => (
                  <th
                    key={c.id}
                    title={c.hint}
                    className={`max-w-24 p-2 text-left align-bottom font-medium ${
                      i === 0 || COLUMNS[i - 1].group !== c.group
                        ? "border-l border-rule"
                        : ""
                    }`}
                  >
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.osis} className="border-t border-rule">
                  <th
                    scope="row"
                    className="sticky left-0 z-10 bg-page p-2 text-left font-medium whitespace-nowrap"
                  >
                    <Link href={`/read/${r.slug}`} className="hover:underline">
                      {r.name}
                    </Link>
                    <span className="ml-1 text-ink-muted">{r.chapters}</span>
                  </th>
                  {COLUMNS.map((c, i) => (
                    <CellView
                      key={c.id}
                      cell={r.cells[c.id]}
                      edge={i === 0 || COLUMNS[i - 1].group !== c.group}
                    />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/** Done, partway, or not started; a count with no target is shown as is. */
function tone(cell: Cell) {
  if (cell.n === 0) return "text-ink-muted";
  if (cell.of === undefined || cell.n >= cell.of) return "bg-ink text-on-ink";
  return "bg-gilt/40 text-ink";
}

function CellView({ cell, edge }: { cell: Cell; edge: boolean }) {
  const text =
    cell.of === 1
      ? cell.n
        ? "✓"
        : "·"
      : cell.of !== undefined
        ? `${cell.n}/${cell.of}`
        : cell.n
          ? String(cell.n)
          : "·";
  return (
    <td
      className={`p-0 text-center tabular-nums ${edge ? "border-l border-rule" : ""}`}
    >
      <span className={`m-0.5 block rounded px-1.5 py-1 ${tone(cell)}`}>
        {text}
      </span>
    </td>
  );
}

function Legend() {
  return (
    <p className="flex flex-wrap gap-3 text-xs text-ink-muted">
      <span>
        <span className="mr-1 inline-block rounded bg-ink px-1.5 text-on-ink">
          ✓
        </span>
        done
      </span>
      <span>
        <span className="mr-1 inline-block rounded bg-gilt/40 px-1.5 text-ink">
          3/8
        </span>
        partway
      </span>
      <span>
        <span className="mr-1 inline-block px-1.5">·</span>
        not started
      </span>
      <span>Hover a column name for what it counts.</span>
    </p>
  );
}

function List({ title, items }: { title: string; items: readonly string[] }) {
  return (
    <div className="space-y-2">
      <h2 className="text-sm font-semibold tracking-wide text-ink-muted uppercase">
        {title}
      </h2>
      <ul className="list-disc space-y-1 pl-5 text-sm">
        {items.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </div>
  );
}
