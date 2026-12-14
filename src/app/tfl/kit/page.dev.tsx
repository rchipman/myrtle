import type { Metadata } from "next";
import Link from "@/components/myrtle/link";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { loadKit, runSummary } from "@/lib/tfl/kit";
import { loadStatus } from "@/lib/tfl/status";
import { RunResult } from "../kit-ui";
import { Rows, SectionTitle, StateChip } from "../status-ui";

export const metadata: Metadata = {
  title: "TFL kit runs",
  robots: { index: false },
};

/** Reads the logs on every visit: never prerendered. */
export const instant = false;

/**
 * /tfl/kit (Rob, 2026-12-14): each kit check, what it does, and every run
 * it has logged, newest first. Checks that share a pass share its log.
 */
export default async function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  await io();
  const kit = loadKit(loadStatus());

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-6 py-10">
      <header className="space-y-2">
        <p className="text-sm text-ink-muted">
          <Link href="/tfl" prefetch={false} className="underline">
            TFL
          </Link>{" "}
          · dev only
        </p>
        <h1 className="font-reading text-4xl font-medium">Kit runs</h1>
        <p className="max-w-3xl text-ink-muted">
          Each check, what it does, and every run it has logged. The list is{" "}
          <code>scripts/check/kit.json</code>; each run adds a line to its log.
        </p>
      </header>

      {kit.map((c) => (
        <section key={c.id} id={c.id} className="scroll-mt-6 space-y-3">
          <SectionTitle note={c.does}>{c.name}</SectionTitle>
          <p className="flex flex-wrap items-center gap-3 text-xs text-ink-muted">
            {c.status && <StateChip state={c.status.state} />}
            {c.command && <code>{c.command}</code>}
            {c.log && <code>{c.log}</code>}
          </p>
          {c.runs.length ? (
            <Rows>
              {c.runs
                .map((r, n) => ({ r, n }))
                .reverse()
                .map(({ r, n }) => (
                  <li
                    key={n}
                    className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-2"
                  >
                    <span className="min-w-0 text-xs">
                      {runSummary(r)}
                      {r.buildSeconds !== undefined &&
                        ` · build ${r.buildSeconds} s`}
                    </span>
                    <RunResult run={r} />
                  </li>
                ))}
            </Rows>
          ) : (
            <p className="text-xs text-ink-muted">No runs yet.</p>
          )}
        </section>
      ))}
    </div>
  );
}
