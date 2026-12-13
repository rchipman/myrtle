import type { Metadata } from "next";
import Link from "@/components/myrtle/link";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { AUDIT, BUILT } from "@/lib/content/mvp-status";
import {
  backlog,
  isInbox,
  isOpen,
  lastChanged,
  loadStatus,
  STATUS_FILE,
  type Item,
} from "@/lib/tfl/status";
import { PANEL_RAISED } from "@/lib/ui";
import { cn } from "@/lib/cn";
import {
  currentMilestone,
  ItemRow,
  MilestoneHeader,
  Rows,
  SectionTitle,
  StateBar,
  tally,
} from "@/app/tfl/status-ui";
import { BooksView, GoalsView } from "./counts";
import { Gantt } from "./gantt";

export const metadata: Metadata = {
  title: "Status",
  robots: { index: false },
};

/**
 * Myrtle's project dashboard (Rob, 2026-12-13): what Claude is on now, what
 * is done, the roadmap, and what Claude needs from Rob, all drawn from
 * status.yaml. Dev only, like all of /tfl.
 */
export const instant = false;

const TABS = [
  ["now", "Now"],
  ["done", "Done"],
  ["roadmap", "Roadmap"],
  ["needs", "Needs you"],
] as const;
type Tab = (typeof TABS)[number][0];
const VIEWS = [
  ["plan", "Milestones"],
  ["goals", "MVP goals, counted"],
  ["books", "Books and Atlas, counted"],
] as const;

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; view?: string; stream?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const q = await searchParams;
  await io();
  const tab: Tab = TABS.some(([id]) => id === q.tab) ? (q.tab as Tab) : "now";
  const s = loadStatus();
  const streams = Object.fromEntries(s.streams.map((x) => [x.id, x.name]));
  const updated = lastChanged(STATUS_FILE).at;
  const waiting = s.items.filter((i) => isOpen(i) && i.waitingOn === "rob");

  return (
    <div className="space-y-(--space-6) py-10">
      <header className="max-w-3xl space-y-2">
        <p className="text-sm text-ink-muted">
          <Link href="/tfl" prefetch={false} className="underline">
            /tfl
          </Link>{" "}
          · {s.project}
        </p>
        <h1 className="font-reading text-4xl font-medium">Status</h1>
        <p className="text-ink-muted">
          Everything here comes from <code>status.yaml</code>, which Claude
          keeps as work moves and every ask comes in. The counted views are
          under Roadmap;{" "}
          <Link
            href="/tfl/status/everything"
            prefetch={false}
            className="underline"
          >
            see everything built
          </Link>
          .
        </p>
      </header>

      <MilestoneHeader s={s} updated={updated} />

      <nav
        aria-label="Status sections"
        className="sticky top-0 z-20 flex flex-wrap gap-x-6 border-b border-rule bg-page"
      >
        {TABS.map(([id, label]) => (
          <Link
            key={id}
            href={id === "now" ? "/tfl/status" : `/tfl/status?tab=${id}`}
            prefetch={false}
            aria-current={tab === id ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 py-3 font-ui text-sm transition-colors",
              tab === id
                ? "border-ink font-semibold text-ink"
                : "border-transparent text-ink-muted hover:border-rule-strong hover:text-ink",
            )}
          >
            {label}
            {id === "needs" && waiting.length > 0 && (
              <span className="ml-1.5 rounded-full bg-ink px-1.5 text-xs text-on-ink tabular-nums">
                {waiting.length}
              </span>
            )}
          </Link>
        ))}
      </nav>

      {tab === "now" && <Now items={s.items} streams={streams} s={s} />}
      {tab === "done" && (
        <Done items={s.items} streams={streams} only={q.stream} />
      )}
      {tab === "roadmap" && <Roadmap s={s} streams={streams} view={q.view} />}
      {tab === "needs" && <Needs items={waiting} s={s} streams={streams} />}
    </div>
  );
}

type Streams = Record<string, string>;

function Now({
  s,
  items,
  streams,
}: {
  s: ReturnType<typeof loadStatus>;
  items: Item[];
  streams: Streams;
}) {
  const m = currentMilestone(s);
  const inbox = items.filter(isInbox);
  const doing = items.filter(
    (i) => i.state === "doing" || i.state === "blocked",
  );
  const next = m
    ? backlog(s, m.id).filter(
        (i) => i.state === "todo" && !i.waitingOn && i.owner !== "rob",
      )
    : [];
  return (
    <>
      {inbox.length > 0 && (
        <section className="max-w-4xl space-y-3">
          <SectionTitle note="Asks logged as they came in, not yet placed in a milestone.">
            Inbox ({inbox.length})
          </SectionTitle>
          <Rows>
            {inbox.map((i) => (
              <ItemRow key={i.id} i={i} streams={streams} />
            ))}
          </Rows>
        </section>
      )}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-3">
          <SectionTitle note="Claude's work in hand, blocked items included.">
            In progress ({doing.length})
          </SectionTitle>
          <Rows>
            {doing.map((i) => (
              <ItemRow key={i.id} i={i} streams={streams} />
            ))}
          </Rows>
        </section>
        <section className="space-y-3">
          <SectionTitle
            note={`The ${m?.name ?? "milestone"} backlog, in working order: Claude takes the first.`}
          >
            Up next
          </SectionTitle>
          <Rows>
            {next.map((i) => (
              <ItemRow key={i.id} i={i} streams={streams} show="none" />
            ))}
          </Rows>
        </section>
      </div>
      <section className="max-w-4xl space-y-3">
        <SectionTitle note="Every item in each workstream, open and done, sized by points.">
          Workstreams
        </SectionTitle>
        <ul className="space-y-3">
          {s.streams.map((st) => {
            const mine = items.filter((i) => i.stream === st.id);
            const { by, total } = tally(mine);
            return (
              <li
                key={st.id}
                className="grid grid-cols-[9rem_1fr_6rem] items-center gap-3 text-sm"
              >
                <Link
                  href={`/tfl/status?tab=done&stream=${st.id}`}
                  prefetch={false}
                  className="hover:underline"
                >
                  {st.name}
                </Link>
                <StateBar items={mine} label={st.name} />
                <span className="text-right text-xs text-ink-muted tabular-nums">
                  {by.done}/{total} pts
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}

function Done({
  items,
  streams,
  only,
}: {
  items: Item[];
  streams: Streams;
  only?: string;
}) {
  const done = items
    .filter((i) => i.state === "done" && (!only || i.stream === only))
    .sort((a, b) => String(b.done).localeCompare(String(a.done)));
  const chip = (id: string | undefined, label: string) => (
    <Link
      key={label}
      href={id ? `/tfl/status?tab=done&stream=${id}` : "/tfl/status?tab=done"}
      prefetch={false}
      aria-current={only === id ? "page" : undefined}
      className={cn(
        "rounded-full border px-3 py-1 text-xs",
        only === id
          ? "border-ink bg-ink text-on-ink"
          : "border-rule text-ink-muted hover:border-ink",
      )}
    >
      {label}
    </Link>
  );
  return (
    <>
      <section className="max-w-4xl space-y-3">
        <SectionTitle note="Newest first.">Done ({done.length})</SectionTitle>
        <div className="flex flex-wrap gap-2">
          {chip(undefined, "All")}
          {Object.entries(streams).map(([id, name]) => chip(id, name))}
        </div>
        <Rows>
          {done.map((i) => (
            <ItemRow key={i.id} i={i} streams={streams} />
          ))}
        </Rows>
      </section>
      <details className="max-w-4xl border-t border-rule pt-4">
        <summary className="cursor-pointer text-sm font-semibold tracking-wide text-ink-muted uppercase">
          Site audit and what is built
        </summary>
        <div className="mt-4 space-y-6 text-sm">
          <ol className="space-y-3">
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
          <ul className="list-disc space-y-1 pl-5">
            {BUILT.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      </details>
    </>
  );
}

function Roadmap({
  s,
  streams,
  view,
}: {
  s: ReturnType<typeof loadStatus>;
  streams: Streams;
  view?: string;
}) {
  const v = VIEWS.some(([id]) => id === view) ? view : "plan";
  return (
    <>
      <nav aria-label="Roadmap views" className="flex flex-wrap gap-2">
        {VIEWS.map(([id, label]) => (
          <Link
            key={id}
            href={
              id === "plan"
                ? "/tfl/status?tab=roadmap"
                : `/tfl/status?tab=roadmap&view=${id}`
            }
            // The counted views take minutes: never fetch them unasked.
            prefetch={false}
            aria-current={v === id ? "page" : undefined}
            className={cn(
              "rounded-full border px-3 py-1 text-xs",
              v === id
                ? "border-ink bg-ink text-on-ink"
                : "border-rule text-ink-muted hover:border-ink",
            )}
          >
            {label}
          </Link>
        ))}
      </nav>
      {v === "goals" && <GoalsView />}
      {v === "books" && <BooksView />}
      {v === "plan" && <Gantt s={s} />}
      {v === "plan" && (
        <ol className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {s.milestones.map((m) => {
            const mine = s.items.filter((i) => i.milestone === m.id);
            const open = backlog(s, m.id);
            return (
              <li key={m.id} className={cn(PANEL_RAISED, "space-y-3 p-4")}>
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-reading text-xl font-medium">{m.name}</h3>
                  <span className="text-xs text-ink-muted">
                    {m.done
                      ? `done ${m.done}`
                      : m.target
                        ? `due ${m.target}`
                        : "no date"}
                  </span>
                </div>
                <p className="text-sm text-ink-muted">{m.goal}</p>
                <StateBar items={mine} label={m.name} />
                <p className="text-xs text-ink-muted">
                  {mine.length - open.length} of {mine.length} items done
                </p>
                {open.length > 0 && (
                  <ol className="space-y-1.5 border-t border-rule pt-3 text-sm">
                    {open.map((i) => (
                      <li key={i.id} className="flex gap-2">
                        <span className="text-ink-muted">·</span>
                        <span>
                          {i.title}
                          <span className="block text-xs text-ink-muted">
                            {streams[i.stream]}
                            {i.waitingOn ? ` · waiting on ${i.waitingOn}` : ""}
                            {i.state === "doing" ? " · in progress" : ""}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </>
  );
}

function Needs({
  s,
  items,
  streams,
}: {
  s: ReturnType<typeof loadStatus>;
  items: Item[];
  streams: Streams;
}) {
  const groups = [
    ...s.milestones.map((m) => ({ id: m.id, name: m.name })),
    { id: undefined, name: "Not yet placed" },
  ]
    .map((g) => ({ ...g, items: items.filter((i) => i.milestone === g.id) }))
    .filter((g) => g.items.length);
  return (
    <section className="max-w-4xl space-y-6">
      <p className="text-sm text-ink-muted">
        What Claude needs from you, soonest milestone first. Mocks and ideas
        wait here until you approve them; then they move into the design system
        and their page goes.
      </p>
      {groups.map((g) => (
        <div key={g.name} className="space-y-3">
          <SectionTitle>
            {g.name} ({g.items.length})
          </SectionTitle>
          <Rows>
            {g.items.map((i) => (
              <ItemRow key={i.id} i={i} streams={streams} show="ask" />
            ))}
          </Rows>
        </div>
      ))}
    </section>
  );
}
