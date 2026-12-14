import type { Metadata } from "next";
import Link from "@/components/myrtle/link";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { cn } from "@/lib/cn";
import { PANEL_RAISED } from "@/lib/ui";
import {
  isInbox,
  isOpen,
  lastChanged,
  loadStatus,
  STATUS_FILE,
  tflPages,
} from "@/lib/tfl/status";
import { loadKit } from "@/lib/tfl/kit";
import { RunResult } from "./kit-ui";
import { Changed, itemFor, pageTitle } from "./directory";
import {
  MilestoneHeader,
  Rows,
  SectionTitle,
  StateBar,
  StateChip,
} from "./status-ui";

export const metadata: Metadata = { title: "TFL", robots: { index: false } };

/**
 * /tfl, the studio's side of the site (Rob, 2026-12-13): a project overview
 * and the directory of every page under /tfl, each with when it last changed.
 * Nothing under /tfl reaches the production build (page.dev.tsx).
 */
const SECTIONS = [
  [
    "Project",
    (h: string) =>
      h === "/tfl/status" ||
      h.startsWith("/tfl/status/") ||
      h === "/tfl/requests",
  ],
  ["Kit", (h: string) => h.startsWith("/tfl/kit")],
  ["Design system", (h: string) => h.startsWith("/tfl/design-system")],
  ["Mocks", (h: string) => h.startsWith("/tfl/mocks")],
  ["Ideas", (h: string) => h.startsWith("/tfl/ideas")],
] as const;

/** Reads the clock and git on every visit: never prerendered. */
export const instant = false;

export default async function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  await io();
  const s = loadStatus();
  const pages = tflPages().filter((p) => p.href !== "/tfl");
  const status = lastChanged(STATUS_FILE);
  const kit = loadKit(s);
  const open = s.items.filter(isOpen);
  const inbox = s.items.filter(isInbox);
  const rest = pages.filter((p) => !SECTIONS.some(([, test]) => test(p.href)));
  const groups = [
    ...SECTIONS.map(([name, test]) => ({
      name,
      pages: pages.filter((p) => test(p.href)),
    })),
    { name: "Other", pages: rest },
  ].filter((g) => g.pages.length);

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-6 py-10">
      <header className="space-y-2">
        <p className="text-sm text-ink-muted">Tiny Forest Labs · dev only</p>
        <h1 className="font-reading text-4xl font-medium">{s.project}</h1>
        <p className="max-w-3xl text-ink-muted">
          Where the project stands, and every working page under /tfl with when
          it last changed. The plan itself is in <code>status.yaml</code>;{" "}
          <Link href="/tfl/status" prefetch={false} className="underline">
            the status page
          </Link>{" "}
          reads it in full, and{" "}
          <Link href="/tfl/requests" prefetch={false} className="underline">
            requests
          </Link>{" "}
          holds what waits on your OK and what changed since you looked.
        </p>
      </header>

      <MilestoneHeader s={s} updated={status.at} />

      <section className="space-y-3">
        <SectionTitle note="Every milestone, sized by points.">
          Milestones
        </SectionTitle>
        <ul className={cn(PANEL_RAISED, "space-y-3 p-4")}>
          {s.milestones.map((m) => (
            <li
              key={m.id}
              className="grid grid-cols-[8rem_1fr_7rem] items-center gap-3 text-sm"
            >
              <Link
                href="/tfl/status?tab=roadmap"
                prefetch={false}
                className="hover:underline"
              >
                {m.name}
              </Link>
              <StateBar
                items={s.items.filter((i) => i.milestone === m.id)}
                label={m.name}
              />
              <span className="text-right text-xs text-ink-muted">
                {m.done ? `done ${m.done}` : (m.target ?? "")}
              </span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-ink-muted">
          {open.length} open items
          {inbox.length > 0 && `, ${inbox.length} in the inbox not yet placed`}.
        </p>
      </section>

      <section className="space-y-3">
        <SectionTitle
          note={
            <>
              The studio&rsquo;s checks, proven here first, then moved into the
              TFL kit. Every run is logged:{" "}
              <Link href="/tfl/kit" prefetch={false} className="underline">
                run logs
              </Link>
              .
            </>
          }
        >
          Kit ({kit.length})
        </SectionTitle>
        <Rows>
          {kit.map((c) => (
            <li key={c.id} className="space-y-1 px-4 py-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <span className="min-w-0">
                  <Link
                    href={`/tfl/kit#${c.id}`}
                    prefetch={false}
                    className="font-medium underline"
                  >
                    {c.name}
                  </Link>{" "}
                  {c.command && (
                    <code className="text-xs text-ink-muted">{c.command}</code>
                  )}
                </span>
                <span className="flex items-center gap-3">
                  {c.status && <StateChip state={c.status.state} />}
                  <RunResult run={c.last} />
                </span>
              </div>
              <p className="max-w-3xl text-xs text-ink-muted">{c.does}</p>
            </li>
          ))}
        </Rows>
      </section>

      {groups.map((g) => (
        <section key={g.name} className="space-y-3">
          <SectionTitle>
            {g.name} ({g.pages.length})
          </SectionTitle>
          <Rows>
            {g.pages.map((p) => {
              const item = itemFor(s, p.href);
              return (
                <li
                  key={p.href}
                  className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-2.5"
                >
                  <span className="min-w-0">
                    <Link
                      href={p.href}
                      prefetch={false}
                      className="font-medium underline"
                    >
                      {pageTitle(p.dir, p.href)}
                    </Link>{" "}
                    <code className="text-xs text-ink-muted">{p.href}</code>
                  </span>
                  <span className="flex items-center gap-3">
                    {item && <StateChip state={item.state} />}
                    <Changed at={p.at} uncommitted={p.uncommitted} />
                  </span>
                </li>
              );
            })}
          </Rows>
        </section>
      ))}
    </div>
  );
}
