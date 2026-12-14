import type { Metadata } from "next";
import { execFileSync } from "node:child_process";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import Link from "@/components/myrtle/link";
import { isOpen, loadStatus, ROOT, type Item } from "@/lib/tfl/status";
import { ItemRow, RefLink, Rows, SectionTitle } from "../status-ui";
import { Decide, SinceLastVisit } from "./requests-ui";

export const metadata: Metadata = {
  title: "Requests · TFL",
  robots: { index: false },
};

/** Reads status.yaml and git on every visit: never prerendered. */
export const instant = false;

/**
 * /tfl/requests, the request loop (Rob, 2026-12-14): what waits on his OK,
 * with before and after; what changed since he last looked; and his open
 * asks. His notes from any /tfl page (the note box) and his answers here are
 * written to status.yaml for Claude.
 */
export default async function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  await io();
  const s = loadStatus();
  const streams = Object.fromEntries(s.streams.map((x) => [x.id, x.name]));
  const proposals = s.items.filter(
    (i) => i.state === "review" && i.waitingOn === "rob" && i.proposal,
  );
  const otherAsks = s.items.filter(
    (i) => i.waitingOn === "rob" && !i.proposal && isOpen(i),
  );
  const mine = s.items.filter((i) => i.quote && isOpen(i) && !i.waitingOn);

  // Everything with a date, for "since you were here".
  const entries: { at: string; kind: string; node: React.ReactNode }[] = [];
  for (const i of s.items) {
    if (i.decided)
      entries.push({
        at: i.decided,
        kind: "decided",
        node: <Done i={i} streams={streams} label={`You ${i.decision}`} />,
      });
    else if (i.done)
      entries.push({
        at: i.done,
        kind: "done",
        node: <Done i={i} streams={streams} label="Done" />,
      });
    if (i.proposal && i.state === "review")
      entries.push({
        at: i.asked ?? "",
        kind: "proposal",
        node: <Done i={i} streams={streams} label="Proposed" />,
      });
  }
  for (const c of commits())
    entries.push({
      at: c.at,
      kind: "commit",
      node: (
        <div className="space-y-0.5 px-4 py-3">
          <p className="text-xs text-ink-muted">
            Commit <code>{c.hash}</code> ·{" "}
            {new Date(c.at).toLocaleString("en-GB", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </p>
          <p className="text-sm">{c.subject}</p>
        </div>
      ),
    });
  entries.sort((a, b) => b.at.localeCompare(a.at));
  // A visit further back than a month shows the last month.
  const monthAgo = daysAgo(30);

  return (
    <div className="mx-auto max-w-5xl space-y-10 px-6 py-10">
      <header className="space-y-2">
        <p className="text-sm text-ink-muted">
          <Link href="/tfl" prefetch={false} className="underline">
            TFL
          </Link>{" "}
          · dev only
        </p>
        <h1 className="font-reading text-4xl font-medium">Requests</h1>
        <p className="max-w-3xl text-ink-muted">
          What waits on your OK, with before and after; what changed since you
          last looked; and your asks still open. Leave a note on any /tfl page
          with the button at the bottom right: it lands in{" "}
          <code>status.yaml</code> in your words, and Claude picks it up the
          next time it works. Every product at once:{" "}
          <a href="http://localhost:4400" className="underline">
            the studio hub
          </a>{" "}
          (<code>npm run hub</code> in ~/Projects/tfl/studio).
        </p>
      </header>

      <section className="space-y-3">
        <SectionTitle
          note={`${proposals.length} proposal${proposals.length === 1 ? "" : "s"} for you to approve, change or decline.`}
        >
          Needs your OK
        </SectionTitle>
        {proposals.length ? (
          <Rows>
            {proposals.map((i) => (
              <li key={i.id} className="space-y-3 px-4 py-4">
                <Head i={i} />
                <p className="text-sm">{i.proposal}</p>
                <Pictures i={i} />
                {i.ask && <p className="text-sm font-medium">{i.ask}</p>}
                <Decide id={i.id} />
              </li>
            ))}
          </Rows>
        ) : (
          <p className="text-sm text-ink-muted">Nothing waits on you here.</p>
        )}
      </section>

      <section className="space-y-3">
        <SectionTitle note="Done or decided since your last visit to this page, newest first, with the commits.">
          Since you were here
        </SectionTitle>
        <SinceLastVisit entries={entries.filter((e) => e.at >= monthAgo)} />
      </section>

      {otherAsks.length > 0 && (
        <section className="space-y-3">
          <SectionTitle note="Questions for you without a proposal to approve; answer in chat, or with a note.">
            Other questions for you
          </SectionTitle>
          <Rows>
            {otherAsks.map((i) => (
              <ItemRow key={i.id} i={i} streams={streams} show="ask" />
            ))}
          </Rows>
        </section>
      )}

      <section className="space-y-3">
        <SectionTitle note="Your notes and asks still open, in your words.">
          Your open asks
        </SectionTitle>
        <Rows>
          {mine.map((i) => (
            <ItemRow key={i.id} i={i} streams={streams} />
          ))}
        </Rows>
      </section>
    </div>
  );
}

function Head({ i }: { i: Item }) {
  return (
    <div className="space-y-0.5">
      <p className="font-medium">
        {i.ref?.startsWith("/") ? (
          <RefLink to={i.ref}>{i.title}</RefLink>
        ) : (
          i.title
        )}
      </p>
      <code className="text-xs text-ink-muted select-all">{i.id}</code>
      {i.quote && (
        <p className="text-sm text-ink-muted italic">
          You, {i.asked}: “{i.quote}”
        </p>
      )}
    </div>
  );
}

function Done({
  i,
  label,
}: {
  i: Item;
  streams: Record<string, string>;
  label: string;
}) {
  return (
    <div className="space-y-2 px-4 py-3">
      <p className="text-xs text-ink-muted">
        {label} · {i.decided ?? i.done ?? i.asked}
      </p>
      <Head i={i} />
      {i.reply && <p className="text-sm">Your reply: {i.reply}</p>}
      {(i.proposal || i.detail) && (
        <p className="text-sm text-ink-muted">{i.detail ?? i.proposal}</p>
      )}
      <Pictures i={i} />
    </div>
  );
}

/** Before and after side by side: pictures from docs/requests, or pages. */
function Pictures({ i }: { i: Item }) {
  if (!i.before && !i.after) return null;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {(["before", "after"] as const).map((k) => {
        const v = i[k];
        return (
          <figure key={k} className="space-y-1">
            <figcaption className="text-xs text-ink-muted uppercase">
              {k}
            </figcaption>
            {!v ? (
              <p className="text-sm text-ink-muted">None</p>
            ) : v.startsWith("/") || v.startsWith("http") ? (
              <RefLink to={v}>{v}</RefLink>
            ) : (
              <a href={`/tfl/requests/img/${v}`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- dev-only screenshot, served from docs/requests */}
                <img
                  src={`/tfl/requests/img/${v}`}
                  alt={`${i.title}, ${k}`}
                  className="w-full rounded-md border border-rule"
                />
              </a>
            )}
          </figure>
        );
      })}
    </div>
  );
}

/** The last 60 commits on this branch with their times. */
function commits() {
  try {
    return execFileSync("git", ["log", "-60", "--format=%h%x09%cI%x09%s"], {
      cwd: ROOT,
      encoding: "utf8",
    })
      .trim()
      .split("\n")
      .map((l) => {
        const [hash, at, subject] = l.split("\t");
        // Subjects run long here: the first sentence says it.
        const first = subject.split(/(?<=\.)\s/)[0];
        return { hash, at: new Date(at).toISOString(), subject: first };
      });
  } catch {
    return [];
  }
}

/** YYYY-MM-DD, n days back. */
function daysAgo(n: number) {
  return new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);
}
