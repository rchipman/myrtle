import type { Metadata } from "next";
import type React from "react";
import Link from "@/components/myrtle/link";
import {
  AUDIT,
  atlasStatus,
  BUILT,
  COLUMNS,
  DESIGN_MOCKS,
  NEEDS_ROB,
  CLAUDE_TRACKING,
  type Ask,
  NEXT_LIVE,
  reviews,
  RECENT,
  bookMatrix,
  mvpGoals,
  type Goal,
  type Cell,
  type ColumnId,
} from "@/lib/content/mvp-status";
import { ERAS } from "@/lib/story";
import { PANEL_RAISED } from "@/lib/ui";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: "MVP status",
  robots: { index: false },
};

/**
 * Where the MVP stands (Rob, 2026-12-09): the goals in docs/plans/mvp.md
 * and a matrix of every book against each kind of work, all counted from the
 * content when the page renders. Not linked from the site.
 */
/** Where a matrix cell leads: the index, filtered to that book and kind. */
const CELL_LINK: Partial<
  Record<ColumnId, { type: string; has?: string } | "book">
> = {
  card: "book",
  ideas: { type: "idea" },
  ideaQuizzes: { type: "idea", has: "quiz" },
  chapterQuizzes: { type: "chapter", has: "quiz" },
  award: "book",
  reviewed: { type: "idea" },
  cues: { type: "chapter", has: "cues" },
  summaries: { type: "chapter", has: "scene summaries" },
  speech: { type: "chapter", has: "dialogue" },
  bsb: { type: "chapter", has: "narrated BSB" },
  kjv: { type: "chapter", has: "narrated KJV" },
  beds: { type: "chapter", has: "music" },
  bedsHeard: { type: "chapter", has: "sound heard" },
  cover: "book",
  overviewArt: "book",
  ideaArt: { type: "idea", has: "picture" },
  chapterArt: { type: "chapter", has: "picture" },
  map: "book",
  reception: "book",
  people: { type: "glossary" },
  sheets: { type: "glossary", has: "full sheet" },
  thenNow: { type: "term" },
};

/** Where a goal leads in the index. */
const GOAL_LINK: Record<string, string> = {
  decks: "type=book",
  "chapter-quizzes": "type=chapter&has=quiz",
  map: "type=glossary&has=on+map",
  glossary: "type=glossary",
  sheets: "has=full+sheet",
  paths: "type=path",
  "path-pictures": "type=path",
  beyond: "type=beyond",
  "deep-dives": "type=dive",
};

const find = (q: string) => `/status/everything?${q}`;

function cellHref(id: ColumnId, r: { osis: string; slug: string }) {
  const to = CELL_LINK[id];
  if (!to) return undefined;
  if (to === "book") return `/read/${r.slug}`;
  const p = new URLSearchParams({ type: to.type, book: r.osis });
  if (to.has) p.set("has", to.has);
  return find(p.toString());
}

/** Read from disk per request and hidden from readers, so it may block. */
export const instant = false;

const TABS = [
  ["review", "To review"],
  ["goals", "Goals"],
  ["books", "Books and Atlas"],
  ["work", "Work done"],
] as const;
type Tab = (typeof TABS)[number][0];

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const asked = (await searchParams).tab;
  const tab: Tab = TABS.some(([id]) => id === asked)
    ? (asked as Tab)
    : "review";
  // Each tab counts only what it shows, so the review tab opens fast.
  const rows = tab === "goals" || tab === "books" ? bookMatrix() : [];
  const atlas = tab === "books" ? atlasStatus() : { layers: [], journeys: [] };
  const goals = tab === "goals" ? mvpGoals(rows) : [];
  const goalDone = (g: Goal) => (g.of ? g.n >= g.of : false);
  const openGoals = goals.filter((g) => !goalDone(g));
  const doneGoals = goals.filter(goalDone);
  const allReviews = tab === "review" ? reviews() : [];
  const openReviews = allReviews.filter((r) => !r.closed);
  const closedReviews = allReviews.filter((r) => r.closed);
  const groups = [...new Set(COLUMNS.map((c) => c.group))];

  return (
    <div className="space-y-(--space-6) py-10">
      <header className="max-w-3xl space-y-2">
        <h1 className="font-reading text-4xl font-medium">MVP status</h1>
        <p className="text-ink-muted">
          Counted from the content as it is now. The goals come from{" "}
          <code>docs/plans/mvp.md</code>; the book columns follow the hydration
          steps. Hidden from search and not linked anywhere. Every goal and cell
          links to examples;{" "}
          <Link href="/status/everything" className="underline">
            see everything built
          </Link>
          .
        </p>
      </header>

      <nav
        aria-label="Status sections"
        className="sticky top-0 z-20 flex flex-wrap gap-x-6 border-b border-rule bg-page"
      >
        {TABS.map(([id, label]) => (
          <Link
            key={id}
            href={id === "review" ? "/status" : `/status?tab=${id}`}
            // Goals and Books take minutes to count: never fetch them unasked.
            prefetch={false}
            aria-current={tab === id ? "page" : undefined}
            className={`-mb-px border-b-2 py-3 font-ui text-sm transition-colors ${
              tab === id
                ? "border-ink font-semibold text-ink"
                : "border-transparent text-ink-muted hover:border-rule-strong hover:text-ink"
            }`}
          >
            {label}
          </Link>
        ))}
      </nav>

      {tab === "review" && (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            <AskList
              title="Needs Rob"
              note="What Claude needs from you, and what each one holds up."
              items={NEEDS_ROB}
            />
            <AskList
              title="Claude is tracking"
              note="Claude's own queue, in order; the first is next."
              items={CLAUDE_TRACKING}
              numbered
            />
          </div>

          <section className="space-y-3">
            <h2 className="text-sm font-semibold tracking-wide text-ink-muted uppercase">
              To review
            </h2>
            <div className="overflow-x-auto rounded-lg border border-rule">
              <table className="w-full text-left text-sm">
                <thead className="bg-surface-sunken text-ink-muted">
                  <tr>
                    <th className="px-3 py-2 font-medium">Review</th>
                    <th className="px-3 py-2 font-medium">What to decide</th>
                    <th className="px-3 py-2 font-medium">Where it stands</th>
                    <th className="px-3 py-2 font-medium">Holding up</th>
                  </tr>
                </thead>
                <tbody>
                  {openReviews.map((r) => (
                    <tr
                      key={r.title}
                      className="border-t border-rule align-top"
                    >
                      <td className="px-3 py-2 font-medium">
                        {r.href.startsWith("http") ? (
                          <a href={r.href} className="underline">
                            {r.title}
                          </a>
                        ) : (
                          <Link href={r.href} className="underline">
                            {r.title}
                          </Link>
                        )}
                      </td>
                      <td className="px-3 py-2">{r.decide}</td>
                      <td className="px-3 py-2 text-ink-muted">{r.state}</td>
                      <td className="px-3 py-2 text-ink-muted">
                        {r.blocks ?? ""}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="max-w-3xl space-y-3">
            <h2 className="text-sm font-semibold tracking-wide text-ink-muted uppercase">
              Design mocks
            </h2>
            <ul className="divide-y divide-rule rounded-lg border border-rule text-sm">
              {DESIGN_MOCKS.filter((m) => m.status !== "approved").map((m) => (
                <li key={m.href} className="flex items-start gap-3 px-3 py-2">
                  <span
                    className={`mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                      m.status === "approved"
                        ? "bg-ink text-page"
                        : "border border-rule-strong text-ink-muted"
                    }`}
                  >
                    {m.status === "approved" ? "Approved" : "Draft"}
                  </span>
                  <span className="min-w-0 flex-1">
                    <Link href={m.href} className="font-medium underline">
                      {m.title}
                    </Link>
                    <span className="block text-ink-muted">{m.note}</span>
                  </span>
                  <span className="shrink-0 text-ink-muted tabular-nums">
                    {m.made}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="max-w-3xl space-y-3">
            <h2 className="text-sm font-semibold tracking-wide text-ink-muted uppercase">
              Next go-live
            </h2>
            <ul className="space-y-1 text-sm">
              {NEXT_LIVE.filter((x) => !x.shipped).map((x) => (
                <li key={x.item} className="flex justify-between gap-4">
                  <span>{x.item}</span>
                  <span className="shrink-0 text-ink-muted">{x.state}</span>
                </li>
              ))}
            </ul>
          </section>

          <Completed
            count={
              closedReviews.length +
              DESIGN_MOCKS.filter((m) => m.status === "approved").length +
              NEXT_LIVE.filter((x) => x.shipped).length
            }
          >
            <DoneList
              title="Reviews"
              items={closedReviews.map((r) => ({
                key: r.title,
                title: r.title,
                href: r.href,
                note: r.closed!,
              }))}
            />
            <DoneList
              title="Design mocks, approved"
              items={DESIGN_MOCKS.filter((m) => m.status === "approved").map(
                (m) => ({
                  key: m.href,
                  title: m.title,
                  href: m.href,
                  note: m.note,
                }),
              )}
            />
            <DoneList
              title="Went live"
              items={NEXT_LIVE.filter((x) => x.shipped).map((x) => ({
                key: x.item,
                title: x.item,
                note: x.shipped!,
              }))}
            />
          </Completed>
        </>
      )}

      {tab === "goals" && (
        <>
          <section className="space-y-3">
            <h2 className="text-sm font-semibold tracking-wide text-ink-muted uppercase">
              Goals
            </h2>
            <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {openGoals.map((g, i) => (
                <GoalCard key={g.id} g={g} i={i} />
              ))}
            </ol>
          </section>

          <Completed count={doneGoals.length}>
            <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {doneGoals.map((g, i) => (
                <GoalCard key={g.id} g={g} i={openGoals.length + i} />
              ))}
            </ol>
          </Completed>
        </>
      )}

      {tab === "books" && (
        <>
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
                        <Link
                          href={`/read/${r.slug}`}
                          className="hover:underline"
                        >
                          {r.name}
                        </Link>
                        <span className="ml-1 text-ink-muted">
                          {r.chapters}
                        </span>
                      </th>
                      {COLUMNS.map((c, i) => (
                        <CellView
                          key={c.id}
                          cell={r.cells[c.id]}
                          href={r.cells[c.id].n ? cellHref(c.id, r) : undefined}
                          edge={i === 0 || COLUMNS[i - 1].group !== c.group}
                        />
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-semibold tracking-wide text-ink-muted uppercase">
              <Link href="/atlas" className="hover:underline">
                Atlas
              </Link>
            </h2>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {atlas.layers.map((l) => (
                <li key={l.id} className={cn(PANEL_RAISED, "space-y-2 p-4")}>
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="font-medium">{l.title}</h3>
                    <span className="shrink-0 tabular-nums">
                      {l.total.toLocaleString()}
                    </span>
                  </div>
                  <p className="text-sm text-ink-muted">{l.what}</p>
                  <dl className="space-y-1 text-xs">
                    {l.measures.map((m) => (
                      <div key={m.label} className="flex items-center gap-2">
                        <dt className="w-32 shrink-0 text-ink-muted">
                          {m.label}
                        </dt>
                        <dd className="flex flex-1 items-center gap-2">
                          <Bar cell={m.cell} label={m.label} />
                          <span className="w-16 shrink-0 text-right tabular-nums">
                            {m.cell.n}
                            <span className="text-ink-muted">/{m.cell.of}</span>
                          </span>
                        </dd>
                      </div>
                    ))}
                  </dl>
                  {l.note && <p className="text-xs text-ink-muted">{l.note}</p>}
                </li>
              ))}
            </ul>
            <div className="overflow-x-auto rounded-lg border border-rule">
              <table className="w-full border-collapse text-xs">
                <caption className="p-2 text-left text-ink-muted">
                  Journeys, in story order: each opens on the Atlas.
                </caption>
                <thead className="bg-surface-raised text-left">
                  <tr>
                    <th className="p-2">Journey</th>
                    <th className="p-2">Era</th>
                    <th className="p-2">Who travels</th>
                    <th className="p-2 text-center">Stops located</th>
                    <th className="p-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {atlas.journeys.map((j) => (
                    <tr key={j.id} className="border-t border-rule">
                      <th scope="row" className="p-2 text-left font-medium">
                        <Link
                          href={`/atlas?journey=${j.id}`}
                          className="hover:underline"
                        >
                          {j.title}
                        </Link>
                      </th>
                      <td className="p-2 text-ink-muted">
                        {ERAS.find((e) => e.id === j.era)?.label ?? j.era}
                      </td>
                      <td className="p-2 text-ink-muted">
                        {j.people.join(", ")}
                      </td>
                      <CellView
                        cell={{ n: j.located, of: j.stops }}
                        edge={false}
                      />
                      <td className="p-2 text-ink-muted">{j.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {tab === "work" && (
        <>
          <section className="max-w-3xl space-y-3">
            <h2 className="text-sm font-semibold tracking-wide text-ink-muted uppercase">
              Recent work
            </h2>
            <p className="text-sm text-ink-muted">
              Newest first. Each line says whether it is live or only on dev;
              dev reaches the live site when it is merged to main.
            </p>
            <ol className="space-y-3 text-sm">
              {RECENT.map((a) => (
                <li key={a.title} className="space-y-1">
                  <p className="font-medium">
                    {a.title}{" "}
                    <span className="font-normal text-ink-muted">{a.date}</span>
                  </p>
                  <p className="text-ink-muted">{a.summary}</p>
                </li>
              ))}
            </ol>
          </section>

          <section className="max-w-3xl space-y-3">
            <h2 className="text-sm font-semibold tracking-wide text-ink-muted uppercase">
              Site audit
            </h2>
            <ol className="space-y-3 text-sm">
              {AUDIT.map((a) => (
                <li key={a.title} className="space-y-1">
                  <p className="font-medium">
                    {a.title}{" "}
                    <span className="font-normal text-ink-muted">{a.date}</span>
                  </p>
                  <p className="text-ink-muted">{a.summary}</p>
                </li>
              ))}
            </ol>
          </section>

          <section className="max-w-3xl">
            <List title="Built" items={BUILT} />
          </section>
        </>
      )}
    </div>
  );
}

function GoalCard({ g, i }: { g: Goal; i: number }) {
  const share = g.of ? Math.min(1, g.n / g.of) : undefined;
  return (
    <li className={cn(PANEL_RAISED, "space-y-2 p-4")}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-medium">
          <span className="text-ink-muted">{i + 1}. </span>
          {GOAL_LINK[g.id] ? (
            <Link href={find(GOAL_LINK[g.id])} className="hover:underline">
              {g.title}
            </Link>
          ) : (
            g.title
          )}
        </h3>
        <span className="shrink-0 tabular-nums">
          {g.n.toLocaleString()}
          {g.of !== undefined && (
            <span className="text-ink-muted"> / {g.of.toLocaleString()}</span>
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
      {g.detail && <p className="text-xs text-ink-muted">{g.detail}</p>}
    </li>
  );
}

function AskList({
  title,
  note,
  items,
  numbered,
}: {
  title: string;
  note: string;
  items: readonly Ask[];
  numbered?: boolean;
}) {
  const ListTag = numbered ? "ol" : "ul";
  return (
    <section className={cn(PANEL_RAISED, "space-y-3 p-4")}>
      <div>
        <h2 className="text-sm font-semibold tracking-wide text-ink-muted uppercase">
          {title} ({items.length})
        </h2>
        <p className="text-xs text-ink-muted">{note}</p>
      </div>
      <ListTag className="space-y-2 text-sm">
        {items.map((a, i) => (
          <li key={a.item} className="flex gap-2">
            {numbered && (
              <span className="shrink-0 text-ink-muted tabular-nums">
                {i + 1}.
              </span>
            )}
            <span>
              {a.href ? (
                <Link href={a.href} className="underline">
                  {a.item}
                </Link>
              ) : (
                a.item
              )}
              {a.why && (
                <span className="block text-xs text-ink-muted">{a.why}</span>
              )}
            </span>
          </li>
        ))}
      </ListTag>
    </section>
  );
}

/** Settled items, folded away at the bottom of a tab. */
function Completed({
  count,
  children,
}: {
  count: number;
  children: React.ReactNode;
}) {
  if (!count) return null;
  return (
    <details className="max-w-5xl border-t border-rule pt-4">
      <summary className="cursor-pointer text-sm font-semibold tracking-wide text-ink-muted uppercase">
        Completed ({count})
      </summary>
      <div className="mt-4 space-y-6">{children}</div>
    </details>
  );
}

function DoneList({
  title,
  items,
}: {
  title: string;
  items: { key: string; title: string; href?: string; note: string }[];
}) {
  if (!items.length) return null;
  return (
    <section className="max-w-3xl space-y-2">
      <h3 className="text-sm font-medium">{title}</h3>
      <ul className="divide-y divide-rule rounded-lg border border-rule text-sm">
        {items.map((x) => (
          <li key={x.key} className="px-3 py-2">
            {x.href ? (
              <Link href={x.href} className="font-medium underline">
                {x.title}
              </Link>
            ) : (
              <span className="font-medium">{x.title}</span>
            )}
            <span className="block text-ink-muted">{x.note}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Done, partway, or not started; a count with no target is shown as is. */
function tone(cell: Cell) {
  if (cell.n === 0) return "text-ink-muted";
  if (cell.of === undefined || cell.n >= cell.of) return "bg-ink text-on-ink";
  return "bg-gilt/40 text-ink";
}

function CellView({
  cell,
  edge,
  href,
}: {
  cell: Cell;
  edge: boolean;
  href?: string;
}) {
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
      {href ? (
        <Link
          href={href}
          className={`m-0.5 block rounded px-1.5 py-1 hover:ring-1 hover:ring-ink ${tone(cell)}`}
        >
          {text}
        </Link>
      ) : (
        <span className={`m-0.5 block rounded px-1.5 py-1 ${tone(cell)}`}>
          {text}
        </span>
      )}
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
      <span>
        Hover a column name for what it counts; click a cell for its examples.
      </span>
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

function Bar({ cell, label }: { cell: Cell; label: string }) {
  const share = cell.of ? Math.min(1, cell.n / cell.of) : 0;
  return (
    <div
      className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-sunken"
      role="img"
      aria-label={`${label}: ${Math.round(share * 100)}%`}
    >
      <div
        className={`h-full rounded-full ${share >= 1 ? "bg-ink" : "bg-gilt"}`}
        style={{ width: `${share * 100}%` }}
      />
    </div>
  );
}
