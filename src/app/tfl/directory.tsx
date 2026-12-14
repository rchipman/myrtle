/**
 * The /tfl directories: every page under /tfl with when it last changed, and
 * the mocks and ideas joined with the status.yaml item that decides their fate.
 * Dev only, like everything under /tfl.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import Link from "@/components/myrtle/link";
import {
  isOpen,
  loadStatus,
  tflPages,
  type Item,
  type Status,
  TRIALS,
} from "@/lib/tfl/status";
import { ago, Rows, StateChip } from "./status-ui";

/** A page's own title, read from its metadata, else its folder name in words. */
export function pageTitle(dir: string, href: string) {
  const name = href.split("/").pop() ?? href;
  const fallback =
    name.charAt(0).toUpperCase() + name.slice(1).replace(/-/g, " ");
  try {
    const src = readFileSync(join(dir, "page.dev.tsx"), "utf8");
    const t = src.match(/title:\s*["']([^"']+)["']/)?.[1];
    return t?.replace(/\s*·\s*Design system$/, "") ?? fallback;
  } catch {
    return fallback;
  }
}

/** The item that tracks a mock or idea: an open one first, else the last closed. */
export function itemFor(s: Status, href: string): Item | undefined {
  const mine = s.items.filter(
    (i) => i.ref === href || i.ref?.startsWith(href + "#"),
  );
  return mine.find(isOpen) ?? mine.at(-1);
}

export function Changed({
  at,
  uncommitted,
}: {
  at: string;
  uncommitted: boolean;
}) {
  return (
    <span className="text-xs text-ink-muted tabular-nums" data-tip={at}>
      {ago(at)}
      {uncommitted && " · uncommitted"}
    </span>
  );
}

const KIND_NOTE: Record<(typeof TRIALS)[number], string> = {
  mocks:
    "Designs to look at before they are built. Each waits on an item for Rob; once approved, its pieces move into the design system and the mock goes.",
  ideas:
    "Working ideas and experiments. Each has an item saying what is undecided; settled ones move into the design system or the site, and the page goes.",
};

export function TrialDirectory({ kind }: { kind: (typeof TRIALS)[number] }) {
  const s = loadStatus();
  const pages = tflPages().filter((p) => p.href.startsWith(`/tfl/${kind}/`));
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-6 py-10">
      <header className="space-y-2">
        <p className="text-sm text-ink-muted">
          <Link href="/tfl" prefetch={false} className="underline">
            /tfl
          </Link>{" "}
          · {kind}
        </p>
        <h1 className="font-reading text-4xl font-medium capitalize">{kind}</h1>
        <p className="text-ink-muted">{KIND_NOTE[kind]}</p>
      </header>
      <Rows>
        {pages.map((p) => {
          const item = itemFor(s, p.href);
          return (
            <li key={p.href} className="space-y-1 px-4 py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <Link
                  href={p.href}
                  prefetch={false}
                  className="font-medium underline"
                >
                  {pageTitle(p.dir, p.href)}
                </Link>
                <span className="flex items-center gap-3">
                  {item && <StateChip state={item.state} />}
                  <Changed at={p.at} uncommitted={p.uncommitted} />
                </span>
              </div>
              {item ? (
                <p className="text-sm text-ink-muted">
                  {item.waitingOn === "rob" && item.ask
                    ? `Needs you: ${item.ask}`
                    : item.title}
                </p>
              ) : (
                <p className="text-sm text-cite">
                  No status item tracks this page.
                </p>
              )}
            </li>
          );
        })}
      </Rows>
    </div>
  );
}
